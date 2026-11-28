import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Auth",
      required: true,
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Auth",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      default: 1,
    },
    orderStatus: {
      type: String,
      enum: [
        "done",
        "Pending (Cash/UPI on Campus Meetup)",
        "Pending — Chat with owner to pay & schedule campus meetup",
      ],
      default: "Pending — Chat with owner to pay & schedule campus meetup",
    },
  },
  {
    timestamps: true,
  }
);

export const Order = mongoose.model("Order", orderSchema);
