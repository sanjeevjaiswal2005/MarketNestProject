const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const { cloudinary } = require("../config/cloudinary");

/**
 * Cloudinary Storage configuration for multer.
 * Images are uploaded directly to Cloudinary from the server (no disk writes).
 * Stored under the 'marketnest/products' folder for organized management.
 */
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "marketnest/products",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [
      {
        width: 800,
        height: 800,
        crop: "limit", // Resize but never upscale
        quality: "auto:good",
        fetch_format: "auto", // Auto-convert to WebP for modern browsers
      },
    ],
  },
});

/**
 * Multer middleware for handling multi-image uploads.
 * Max 5 images per request, 5MB per file.
 */
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG and WebP images are allowed"), false);
    }
  },
});

/**
 * Delete an image from Cloudinary by its public_id.
 * Called when a product image is removed or the product is hard-deleted.
 */
const deleteFromCloudinary = async (publicId) => {
  return cloudinary.uploader.destroy(publicId);
};

module.exports = { upload, deleteFromCloudinary };
