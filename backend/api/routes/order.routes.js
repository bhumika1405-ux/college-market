import express from "express";
import { protect } from "../middlewares/auth.middleware.js";
import { cancelOrder, createOrder, getMyOrders } from "../controllers/order.controller.js";

const router = express.Router();

router.post("/create", protect, createOrder);
router.get("/my-orders", protect, getMyOrders);
router.delete("/cancel/:id", protect, cancelOrder);

export default router;
