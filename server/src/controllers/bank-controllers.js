const db = require("../config/db");

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const getUserId = (req) =>
  req.user?.userId ||
  req.user?.id ||
  req.user?.user_id ||
  req.user?.sub ||
  req.params?.userId ||
  req.body?.userId;

const isValidUUID = (id) => typeof id === "string" && UUID_REGEX.test(id);

const normalizeHolder = (name) =>
  String(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .trim()
    .toUpperCase();

// GET /api/bank-cards - Lấy danh sách thẻ/tài khoản của user
exports.getBankCards = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "Không tìm thấy người dùng!" });
    }

    const result = await db.query(
      `SELECT * FROM user_bank_cards
       WHERE user_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [userId],
    );

    return res.json({
      success: true,
      cards: result.rows,
    });
  } catch (error) {
    console.error("Lỗi lấy danh sách thẻ ngân hàng:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi hệ thống khi tải danh sách tài khoản ngân hàng!",
    });
  }
};

// POST /api/bank-cards - Thêm tài khoản/thẻ ngân hàng mới
exports.createBankCard = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "Không tìm thấy người dùng!" });
    }

    const {
      bank_name,
      account_number,
      account_holder,
      is_default = false,
    } = req.body;

    if (!bank_name || !account_number || !account_holder) {
      return res.status(400).json({
        success: false,
        message:
          "Vui lòng nhập đầy đủ tên ngân hàng/ví, số tài khoản và tên chủ thẻ!",
      });
    }

    const countRes = await db.query(
      "SELECT COUNT(*)::int AS total FROM user_bank_cards WHERE user_id = $1",
      [userId],
    );
    const shouldBeDefault = Boolean(is_default) || countRes.rows[0].total === 0;

    if (shouldBeDefault) {
      await db.query(
        "UPDATE user_bank_cards SET is_default = false WHERE user_id = $1 AND is_default = true",
        [userId],
      );
    }

    const insertRes = await db.query(
      `INSERT INTO user_bank_cards
         (user_id, bank_name, account_number, account_holder, is_default)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        userId,
        String(bank_name).trim().slice(0, 50),
        String(account_number).trim().slice(0, 30),
        normalizeHolder(account_holder).slice(0, 250),
        shouldBeDefault,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Thêm tài khoản ngân hàng thành công!",
      card: insertRes.rows[0],
    });
  } catch (error) {
    console.error("Lỗi thêm tài khoản ngân hàng:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi hệ thống khi thêm tài khoản ngân hàng!",
    });
  }
};

// PUT /api/bank-cards/:id - Cập nhật tài khoản/thẻ ngân hàng
exports.updateBankCard = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "Không tìm thấy người dùng!" });
    }

    if (!isValidUUID(id)) {
      return res
        .status(400)
        .json({ success: false, message: "ID tài khoản không hợp lệ!" });
    }

    const existingRes = await db.query(
      "SELECT * FROM user_bank_cards WHERE id = $1 AND user_id = $2",
      [id, userId],
    );
    if (existingRes.rowCount === 0) {
      return res
        .status(404)
        .json({
          success: false,
          message: "Không tìm thấy tài khoản ngân hàng!",
        });
    }

    const current = existingRes.rows[0];
    const {
      bank_name = current.bank_name,
      account_number = current.account_number,
      account_holder = current.account_holder,
      is_default = current.is_default,
    } = req.body;

    if (!bank_name || !account_number || !account_holder) {
      return res.status(400).json({
        success: false,
        message: "Tên ngân hàng, số tài khoản và chủ thẻ không được để trống!",
      });
    }

    const nextDefault = Boolean(is_default);
    if (nextDefault && !current.is_default) {
      await db.query(
        "UPDATE user_bank_cards SET is_default = false WHERE user_id = $1 AND is_default = true",
        [userId],
      );
    }

    const updateRes = await db.query(
      `UPDATE user_bank_cards
       SET bank_name = $1,
           account_number = $2,
           account_holder = $3,
           is_default = $4
       WHERE id = $5 AND user_id = $6
       RETURNING *`,
      [
        String(bank_name).trim().slice(0, 50),
        String(account_number).trim().slice(0, 30),
        normalizeHolder(account_holder).slice(0, 250),
        nextDefault,
        id,
        userId,
      ],
    );

    // Nếu bỏ chọn mặc định trên thẻ đang mặc định -> tự gán thẻ khác làm mặc định
    if (current.is_default && !nextDefault) {
      await db.query(
        `UPDATE user_bank_cards
         SET is_default = true
         WHERE id = (
           SELECT id FROM user_bank_cards
           WHERE user_id = $1 AND id <> $2
           ORDER BY created_at DESC
           LIMIT 1
         )`,
        [userId, id],
      );
    }

    return res.json({
      success: true,
      message: "Cập nhật tài khoản ngân hàng thành công!",
      card: updateRes.rows[0],
    });
  } catch (error) {
    console.error("Lỗi cập nhật tài khoản ngân hàng:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi hệ thống khi cập nhật tài khoản ngân hàng!",
    });
  }
};

// PATCH /api/bank-cards/:id/default - Đặt làm thẻ/tài khoản mặc định
exports.setDefaultBankCard = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "Không tìm thấy người dùng!" });
    }

    if (!isValidUUID(id)) {
      return res
        .status(400)
        .json({ success: false, message: "ID tài khoản không hợp lệ!" });
    }

    const found = await db.query(
      "SELECT id FROM user_bank_cards WHERE id = $1 AND user_id = $2",
      [id, userId],
    );
    if (found.rowCount === 0) {
      return res
        .status(404)
        .json({
          success: false,
          message: "Không tìm thấy tài khoản ngân hàng!",
        });
    }

    await db.query(
      "UPDATE user_bank_cards SET is_default = false WHERE user_id = $1 AND is_default = true",
      [userId],
    );

    const updated = await db.query(
      `UPDATE user_bank_cards
       SET is_default = true
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, userId],
    );

    return res.json({
      success: true,
      message: "Đã đặt làm tài khoản thanh toán mặc định!",
      card: updated.rows[0],
    });
  } catch (error) {
    console.error("Lỗi đặt tài khoản mặc định:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi hệ thống khi đặt tài khoản mặc định!",
    });
  }
};

// DELETE /api/bank-cards/:id - Xóa tài khoản ngân hàng
exports.deleteBankCard = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "Không tìm thấy người dùng!" });
    }

    if (!isValidUUID(id)) {
      return res
        .status(400)
        .json({ success: false, message: "ID tài khoản không hợp lệ!" });
    }

    const deletedRes = await db.query(
      "DELETE FROM user_bank_cards WHERE id = $1 AND user_id = $2 RETURNING *",
      [id, userId],
    );

    if (deletedRes.rowCount === 0) {
      return res
        .status(404)
        .json({
          success: false,
          message: "Không tìm thấy tài khoản ngân hàng!",
        });
    }

    if (deletedRes.rows[0].is_default) {
      await db.query(
        `UPDATE user_bank_cards
         SET is_default = true
         WHERE id = (
           SELECT id FROM user_bank_cards
           WHERE user_id = $1
           ORDER BY created_at DESC
           LIMIT 1
         )`,
        [userId],
      );
    }

    return res.json({
      success: true,
      message: "Xóa tài khoản ngân hàng thành công!",
    });
  } catch (error) {
    console.error("Lỗi xóa tài khoản ngân hàng:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi hệ thống khi xóa tài khoản ngân hàng!",
    });
  }
};
