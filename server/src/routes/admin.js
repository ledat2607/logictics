const express = require("express");
const router = express.Router();
const db = require("../config/db");
const verifyAuth = require("../middlewares/auth.middleware"); // sửa đúng đường dẫn file auth của cậu
const { requireAdmin } = require("../middlewares/admin.middleware");
const { getAllOrders } = require("../controllers/order-controllers");

router.use(verifyAuth, requireAdmin);
//1. Lấy thông tin người dùng hiện tại (admin)
router.get("/me", async (req, res) => {
  try {
    console.log("admin /me req.user:", req.user);

    const userId =
      req.user?.userId || req.user?.id || req.user?.user_id || req.user?.sub;

    const result = await db.query(
      "SELECT id, full_name, email, role, avatar_url FROM users WHERE id = $1 LIMIT 1",
      [userId],
    );

    if (result.rowCount === 0 || result.rows[0].role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền truy cập khu vực quản trị!",
      });
    }

    return res.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Lỗi xác minh quyền admin:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi hệ thống khi xác minh quyền quản trị!",
    });
  }
});


//2. Lấy danh sách tất cả đơn hàng
router.get("/orders", getAllOrders);

module.exports = router;
