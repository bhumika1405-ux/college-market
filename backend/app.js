import path from "path";
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import authRouter from "./api/routes/auth.routes.js";
import collegeRouter from "./api/routes/college.routes.js";
import productRouter from "./api/routes/product.route.js";
import wishlistRouter from "./api/routes/wishlist.routes.js";
import chatRouter from "./api/routes/chat.routes.js";
import orderRouter from "./api/routes/order.routes.js";
import cookieParser from "cookie-parser";

//  config:
dotenv.config(); //it will return process object

const app = express();
app.set("trust proxy", 1);
//  middlewares:
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
app.use("/uploads", express.static(path.resolve("uploads")));

//  routes:
app.use("/api/auth", authRouter);
app.use("/api/college", collegeRouter);
app.use("/api/products", productRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/chat", chatRouter);
app.use("/api/orders", orderRouter);

// Error handler so multer/upload/validation errors return clean JSON
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || (err.name === "MulterError" ? 400 : 500);
  res.status(statusCode).json({
    message: err.message || "Internal server error",
  });
});

export default app;
