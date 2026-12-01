const express = require("express");
const router = express.Router();
const controller = require("../controllers/bank-controllers");
const verifyToken = require("../middlewares/auth.middleware");

//1. Lấy tất cả thẻ ngân hàng của người dùng
router.get("/all-bank-cards", verifyToken, controller.getBankCards);

//2. Tạo thẻ ngân hàng  mới cho người dùng
router.post("/create-bank-card", verifyToken, controller.createBankCard);

//3 . Cập nhật thẻ ngân hàng của người dùng
router.put("/update-bank-card/:id", verifyToken, controller.updateBankCard);

//4. Xóa thẻ ngân hàng của người dùng
router.delete("/delete-bank-card/:id", verifyToken, controller.deleteBankCard);

//5. Lấy thẻ ngân hàng mặc định của người dùng
router.patch(
  "/:id/default-bank-card",
  verifyToken,
  controller.setDefaultBankCard,
);
module.exports = router;
