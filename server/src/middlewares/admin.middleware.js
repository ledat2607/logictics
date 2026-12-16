const db = require("../config/db");

const getUserId = (req) =>
  req.user?.userId || req.user?.id || req.user?.user_id || req.user?.sub;

function requireRoles(...allowedRoles) {
  return async (req, res, next) => {
    try {
      
      const userId = getUserId(req);
      if (!userId) {
        return res
          .status(401)
          .json({ success: false, message: "Chưa xác thực phiên đăng nhập!" });
      }

      let role = req.user?.role;

      if (!role) {
        const result = await db.query(
          "SELECT role FROM users WHERE id = $1 LIMIT 1",
          [userId],
        );
        if (result.rowCount === 0) {
          return res
            .status(401)
            .json({ success: false, message: "Tài khoản không tồn tại!" });
        }
        role = result.rows[0].role;
      }

      const normalizedRole = String(role).toLowerCase();
      if (!allowedRoles.includes(normalizedRole)) {
        return res.status(403).json({
          success: false,
          message: "Tài khoản của bạn không có quyền thực hiện thao tác này!",
        });
      }

      req.userRole = normalizedRole;
      return next();
    } catch (error) {
      console.error("Lỗi kiểm tra phân quyền:", error);
      return res
        .status(500)
        .json({ success: false, message: "Lỗi hệ thống khi kiểm tra quyền!" });
    }
  };
}

module.exports = {
  requireRoles,
  requireAdmin: requireRoles("admin"),
  requireStaffOrAdmin: requireRoles("admin", "warehouse_staff"),
};
