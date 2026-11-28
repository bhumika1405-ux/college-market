import { Order } from "../model/order.schema.js";
import { Product } from "../model/product.schema.js";

export const createOrder = async (req, res) => {
  try {
    const { productId, buyerId, sellerId, quantity, orderStatus } = req.body;
    const parsedQty = Number(quantity);

    if (!productId || !buyerId || !sellerId || !parsedQty || parsedQty < 1) {
      return res.status(400).json({
        message: "Product, buyer, seller, and valid quantity are required",
      });
    }

    if (buyerId.toString() === sellerId.toString()) {
      return res.status(400).json({ message: "You cannot buy your own listing" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (!product.inStock || product.quantity < parsedQty) {
      return res.status(400).json({ message: "This product is already sold out" });
    }

    // Block duplicate orders for the same product by the same buyer
    const existingOrder = await Order.findOne({ productId, buyerId });
    if (existingOrder) {
      return res.status(400).json({ message: "Order already placed for this product" });
    }

    // Atomically decrement quantity only if still in stock with sufficient quantity
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: productId, inStock: true, quantity: { $gte: parsedQty } },
      { $inc: { quantity: -parsedQty } },
      { new: true }
    );

    if (!updatedProduct) {
      return res.status(400).json({ message: "This product is already sold out" });
    }

    if (updatedProduct.quantity <= 0) {
      updatedProduct.inStock = false;
      await updatedProduct.save();
    }

    const order = await Order.create({
      productId,
      buyerId,
      sellerId,
      quantity: parsedQty,
      orderStatus:
        orderStatus || "Pending — Chat with owner to pay & schedule campus meetup",
    });

    res.status(201).json({
      message: "Order generated successfully",
      data: order,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


export const getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    // Get orders where the user is either buyer or seller
    const orders = await Order.find({
      $or: [{ buyerId: userId }, { sellerId: userId }],
    })
      .populate("productId")
      .populate("buyerId", "userName email")
      .populate("sellerId", "userName email")
      .sort({ createdAt: -1 });

    res.status(200).json({ data: orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.buyerId.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Not authorized to cancel this order" });
    }

    if (order.productId) {
      await Product.findByIdAndUpdate(order.productId, {
        $inc: { quantity: order.quantity || 1 },
        $set: { inStock: true },
      });
    }

    await Order.findByIdAndDelete(id);

    res.status(200).json({ message: "Order cancelled successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
