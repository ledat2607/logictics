require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./config/db");
const cookieParser = require("cookie-parser");
// Routes
const orderRoutes = require("./routes/order");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");
const addressRoutes = require("./routes/address");
const bankCardRoutes = require("./routes/bank");
const adminRoutes = require("./routes/admin");

const PORT = process.env.PORT || 5000;
const app = express();

// 1. Cấu hình CORS mở rộng & linh hoạt hơn
const allowedOrigins = [
  "http://localhost:3000",
  "https://logistics-eight.vercel.app",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (
        !origin ||
        allowedOrigins.indexOf(origin) !== -1 ||
        origin.endsWith(".vercel.app")
      ) {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    credentials: true,
  }),
);

// 2. Middleware đọc JSON
app.use(express.json());
app.use(cookieParser());

// 3. Test kết nối DB
db.query("SELECT NOW()", (err, res) => {
  if (err) {
    console.error("❌ Error connecting to PostgreSQL Database:", err);
  } else {
    console.log("⚡ PostgreSQL Database connection successful:", res.rows[0]);
  }
});

// 4. Route Health Check
app.get("/", (req, res) => {
  res.send({ status: "OK", message: "Logistics API Service is running" });
});

// 5. ĐÍNH KÈM ROUTES VÀO APP (Rất quan trọng!)
app.use("/api/orders", orderRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/banks", bankCardRoutes);
app.use("/api/admin", adminRoutes);

app.listen(PORT, () => {
  console.log(`Server đang chạy tại http://localhost:${PORT}`);
});
