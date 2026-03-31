const express = require("express");
const { body } = require("express-validator");
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getMyProducts,
} = require("../controllers/product.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");
const { upload } = require("../services/cloudinary.service");

const router = express.Router();

// Validation rules for create/update
const productValidation = [
  body("title")
    .trim()
    .notEmpty().withMessage("Title is required")
    .isLength({ min: 3, max: 100 }).withMessage("Title must be between 3 and 100 characters"),
  body("description")
    .trim()
    .notEmpty().withMessage("Description is required")
    .isLength({ max: 2000 }).withMessage("Description cannot exceed 2000 characters"),
  body("price")
    .isFloat({ min: 0 }).withMessage("Price must be a non-negative number"),
  body("category")
    .isIn(["tops", "bottoms", "dresses", "outerwear", "footwear", "accessories", "activewear", "other"])
    .withMessage("Invalid category"),
  body("status")
    .optional()
    .isIn(["draft", "published"]).withMessage("Status must be draft or published"),
];

// ── Public Routes ──────────────────────────────────────────────────────────────
// GET /api/products — marketplace listing with search, filter, pagination
router.get("/", getProducts);

// GET /api/products/:id — single product detail page
router.get("/:id", getProductById);

// ── Brand-only Routes ──────────────────────────────────────────────────────────
// GET /api/products/brand/my-products — brand's own product list
router.get(
  "/brand/my-products",
  authenticate,
  authorize("brand"),
  getMyProducts
);

// POST /api/products — create product with images
router.post(
  "/",
  authenticate,
  authorize("brand"),
  upload.array("images", 5), // Handle up to 5 images
  productValidation,
  createProduct
);

// PUT /api/products/:id — update product (brand own only)
router.put(
  "/:id",
  authenticate,
  authorize("brand"),
  upload.array("images", 5),
  productValidation,
  updateProduct
);

// DELETE /api/products/:id — soft delete (brand own only)
router.delete("/:id", authenticate, authorize("brand"), deleteProduct);

module.exports = router;
