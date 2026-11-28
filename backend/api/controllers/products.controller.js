import { Product } from "../model/product.schema.js";
import jwt from "jsonwebtoken";

const buildUploadedImages = (files, req) =>
  files?.map((file) => {
    const isRemoteUrl = /^https?:\/\//i.test(file.path || "");
    return {
      url: isRemoteUrl
        ? file.path
        : `${req.protocol}://${req.get("host")}/uploads/${file.filename}`,
      public_id: file.filename,
    };
  }) || [];

const parseBoolean = (val, fallback) => {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") return val.toLowerCase() === "true";
  return fallback;
};

// crud:
export const createProduct = async (req, res, next) => {
  try {
    const { title, description, price, quantity, category, inStock } = req.body;
    const parsedPrice = Number(price);
    const parsedQuantity = Number(quantity);

    if (
      !title ||
      !description ||
      price === undefined ||
      price === "" ||
      quantity === undefined ||
      quantity === "" ||
      !category
    ) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    if (Number.isNaN(parsedPrice) || parsedPrice < 0 || Number.isNaN(parsedQuantity) || parsedQuantity < 0) {
      return res.status(400).json({
        message: "Price and quantity must be valid non-negative numbers",
      });
    }

    const user = req.user;
    if (!user) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const images = buildUploadedImages(req.files, req);
    const product = await Product.create({
      title: title.trim(),
      description: description.trim(),
      price: parsedPrice,
      category,
      quantity: parsedQuantity,
      inStock: parseBoolean(inStock, parsedQuantity > 0),
      images,
      seller: user.id,
      college: user.college || undefined,
    });

    return res.status(201).json({
      message: "Product created successfully",
      data: product,
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

//  read:
export const getAllProducts = async (req, res, next) => {
  try {
    let filters = {
      inStock: true,
    };
    const token = req.cookies?.token;
    if (token) {
      const decoded = await jwt.verify(token, process.env.JWT_SECRET);
      filters.seller = { $ne: decoded.id };
      // Filter by the student's college
      if (decoded.college) {
        filters.college = decoded.college;
      }
    }
    const products = await Product.find(filters).populate("college", "collegeName");
    if (!products || products.length === 0) {
      return res.status(200).json({
        message: "No products Available for your college",
        data: [],
      });
    }
    return res.status(200).json({
      data: products,
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

//  read:
export const getMyListing = async (req, res, next) => {
  try {
    let filter = {
      seller: req.user.id,
    };
    const products = await Product.find(filter)
      .populate("college", "collegeName")
      .sort({
        createdAt: -1,
      });
    return res.status(200).json({
      data: products,
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message,
    });
  }
};
// update:
export const markAsSold = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findOneAndUpdate(
      { _id: id, seller: req.user.id },
      { inStock: false },
      { new: true }
    );
    if (!product) {
      return res.status(404).json({
        message: "Product not found or unauthorized",
      });
    }
    return res.status(200).json({
      message: "Product marked as sold successfully",
      data: product,
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, price, quantity, category, inStock } = req.body;
    const parsedPrice = price !== undefined && price !== "" ? Number(price) : undefined;
    const parsedQuantity =
      quantity !== undefined && quantity !== "" ? Number(quantity) : undefined;

    if (
      (parsedPrice !== undefined && (Number.isNaN(parsedPrice) || parsedPrice < 0)) ||
      (parsedQuantity !== undefined && (Number.isNaN(parsedQuantity) || parsedQuantity < 0))
    ) {
      return res.status(400).json({
        message: "Price and quantity must be valid non-negative numbers",
      });
    }

    let updateData = {
      ...(title !== undefined && { title: title.trim() }),
      ...(description !== undefined && { description: description.trim() }),
      ...(parsedPrice !== undefined && { price: parsedPrice }),
      ...(parsedQuantity !== undefined && { quantity: parsedQuantity }),
      ...(category !== undefined && { category }),
      ...(inStock !== undefined && { inStock: parseBoolean(inStock, true) }),
    };

    if (req.files && req.files.length > 0) {
      updateData.images = buildUploadedImages(req.files, req);
    }

    const product = await Product.findOneAndUpdate(
      { _id: id, seller: req.user.id },
      updateData,
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found or unauthorized",
      });
    }

    return res.status(200).json({
      message: "Product updated successfully",
      data: product,
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findOneAndDelete({
      _id: id,
      seller: req.user.id,
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found or unauthorized",
      });
    }

    return res.status(200).json({
      message: "Product deleted successfully",
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id)
      .populate("college", "collegeName")
      .populate("seller", "userName email");
    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }
    return res.status(200).json({
      data: product,
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

