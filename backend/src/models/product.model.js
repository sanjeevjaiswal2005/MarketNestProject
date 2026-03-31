const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Product title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: ["tops", "bottoms", "dresses", "outerwear", "footwear", "accessories", "activewear", "other"],
        message: "Invalid category",
      },
    },
    images: {
      type: [String], // Array of Cloudinary URLs
      validate: {
        validator: (arr) => arr.length <= 5,
        message: "Maximum 5 images allowed per product",
      },
    },
    status: {
      type: String,
      enum: {
        values: ["draft", "published"],
        message: "Status must be draft or published",
      },
      default: "draft",
    },
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Brand reference is required"],
    },
    isDeleted: {
      type: Boolean,
      default: false, // Soft delete flag — records are never truly removed
    },
  },
  {
    timestamps: true,
  }
);

// Index for full-text search on title and description
productSchema.index({ title: "text", description: "text" });

// Compound index for brand + isDeleted queries (dashboard queries)
productSchema.index({ brand: 1, isDeleted: 1 });

// Index for category filtering on the marketplace
productSchema.index({ category: 1, status: 1, isDeleted: 1 });

const Product = mongoose.model("Product", productSchema);
module.exports = Product;
