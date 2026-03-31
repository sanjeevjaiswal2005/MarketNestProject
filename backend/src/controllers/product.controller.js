const { validationResult } = require("express-validator");
const Product = require("../models/product.model");
const { successResponse, errorResponse } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");

/**
 * POST /api/products
 * Brand only: Create a new product. Images are uploaded via Cloudinary middleware.
 */
const createProduct = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 400, "Validation failed", errors.array());
  }

  const { title, description, price, category, status } = req.body;

  // Extract Cloudinary URLs from multer-processed files
  const images = req.files ? req.files.map((file) => file.path) : [];

  const product = await Product.create({
    title,
    description,
    price: parseFloat(price),
    category,
    images,
    status: status || "draft",
    brand: req.user._id, // Always set to the authenticated brand
  });

  return successResponse(res, 201, "Product created successfully", { product });
});

/**
 * GET /api/products
 * Public: Browse published, non-deleted products.
 * Supports: search (text), category filter, server-side pagination.
 */
const getProducts = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    category = "",
  } = req.query;

  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(50, Math.max(1, parseInt(limit))); // Cap at 50 per page
  const skip = (pageNum - 1) * limitNum;

  // Build the query — only show published, non-deleted products
  const query = {
    status: "published",
    isDeleted: false,
  };

  if (search.trim()) {
    query.$text = { $search: search.trim() };
  }

  if (category.trim()) {
    query.category = category.trim();
  }

  // Run count and data queries in parallel for performance
  const [products, total] = await Promise.all([
    Product.find(query)
      .populate("brand", "name") // Only expose brand name
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(query),
  ]);

  const totalPages = Math.ceil(total / limitNum);

  return successResponse(res, 200, "Products fetched successfully", {
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages,
      hasNextPage: pageNum < totalPages,
      hasPrevPage: pageNum > 1,
    },
  });
});

/**
 * GET /api/products/:id
 * Public: Fetch a single published product by ID.
 */
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    status: "published",
    isDeleted: false,
  }).populate("brand", "name");

  if (!product) {
    return errorResponse(res, 404, "Product not found");
  }

  return successResponse(res, 200, "Product fetched successfully", { product });
});

/**
 * PUT /api/products/:id
 * Brand only: Update own product. Enforces ownership.
 */
const updateProduct = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 400, "Validation failed", errors.array());
  }

  // Find the product, ensuring it belongs to this brand
  const product = await Product.findOne({
    _id: req.params.id,
    brand: req.user._id, // Ownership enforcement
    isDeleted: false,
  });

  if (!product) {
    return errorResponse(res, 404, "Product not found or you don't have permission to edit it");
  }

  const { title, description, price, category, status } = req.body;

  // Update fields if provided
  if (title) product.title = title;
  if (description) product.description = description;
  if (price !== undefined) product.price = parseFloat(price);
  if (category) product.category = category;
  if (status) product.status = status;

  // If new images uploaded, append them (or replace — decided to append, brand can manage via delete)
  if (req.files && req.files.length > 0) {
    const newImages = req.files.map((file) => file.path);
    product.images = [...product.images, ...newImages].slice(0, 5); // Max 5 total
  }

  await product.save();

  return successResponse(res, 200, "Product updated successfully", { product });
});

/**
 * DELETE /api/products/:id
 * Brand only: Soft-delete own product (sets isDeleted=true).
 * Data is preserved in the database for audit purposes.
 */
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    brand: req.user._id, // Ownership enforcement
    isDeleted: false,
  });

  if (!product) {
    return errorResponse(res, 404, "Product not found or you don't have permission to delete it");
  }

  product.isDeleted = true;
  await product.save();

  return successResponse(res, 200, "Product deleted successfully");
});

/**
 * GET /api/products/brand/my-products
 * Brand only: Get all own products (including drafts and archived).
 */
const getMyProducts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(50, parseInt(limit));
  const skip = (pageNum - 1) * limitNum;

  const query = { brand: req.user._id, isDeleted: false };

  const [products, total] = await Promise.all([
    Product.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(query),
  ]);

  return successResponse(res, 200, "Your products fetched successfully", {
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getMyProducts,
};
