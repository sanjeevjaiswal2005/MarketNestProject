import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Upload, X, Image as ImageIcon, Eye, FileText } from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";

const CATEGORIES = ["tops", "bottoms", "dresses", "outerwear", "footwear", "accessories", "activewear", "other"];

const INITIAL_FORM = {
  title: "",
  description: "",
  price: "",
  category: "",
  status: "draft",
};

export default function ProductFormPage() {
  const { id } = useParams(); // If present, we're editing
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const fileInputRef = useRef();

  const [form, setForm] = useState(INITIAL_FORM);
  const [existingImages, setExistingImages] = useState([]); // URLs from existing product
  const [newFiles, setNewFiles] = useState([]); // File objects for upload preview
  const [previews, setPreviews] = useState([]); // DataURLs for preview
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditing);

  // Load existing product data when editing
  useEffect(() => {
    if (!isEditing) return;
    const fetchProduct = async () => {
      try {
        // Fetch from brand's own products endpoint for full data (incl. drafts)
        const res = await api.get(`/products/brand/my-products`);
        const product = res.data.data.products.find((p) => p._id === id);
        if (!product) {
          toast.error("Product not found");
          navigate("/dashboard");
          return;
        }
        setForm({
          title: product.title,
          description: product.description,
          price: product.price.toString(),
          category: product.category,
          status: product.status,
        });
        setExistingImages(product.images || []);
      } catch (err) {
        toast.error("Failed to load product");
        navigate("/dashboard");
      } finally {
        setFetching(false);
      }
    };
    fetchProduct();
  }, [id, isEditing, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    const totalImages = existingImages.length + newFiles.length + files.length;

    if (totalImages > 5) {
      toast.error("Maximum 5 images allowed per product");
      return;
    }

    const validFiles = files.filter((f) =>
      ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(f.type)
    );

    if (validFiles.length !== files.length) {
      toast.error("Only JPEG, PNG and WebP images are allowed");
    }

    setNewFiles((prev) => [...prev, ...validFiles]);

    // Generate preview URLs
    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviews((prev) => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeNewFile = (index) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.category) {
      toast.error("Please select a category");
      return;
    }

    setLoading(true);
    try {
      // Use FormData to support multipart file uploads
      const formData = new FormData();
      formData.append("title", form.title);
      formData.append("description", form.description);
      formData.append("price", form.price);
      formData.append("category", form.category);
      formData.append("status", form.status);

      newFiles.forEach((file) => {
        formData.append("images", file);
      });

      if (isEditing) {
        await api.put(`/products/${id}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success("Product updated successfully!");
      } else {
        await api.post("/products", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success("Product created successfully!");
      }

      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to save product";
      const errors = err.response?.data?.errors;
      if (errors?.length) {
        errors.forEach((e) => toast.error(e.msg || e.message));
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/3 mb-8" />
        <div className="card p-8 space-y-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i}>
              <div className="h-4 bg-gray-200 rounded w-1/4 mb-2" />
              <div className="h-10 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const totalImageCount = existingImages.length + newFiles.length;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand-600 font-medium mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {isEditing ? "Edit Product" : "Create Product"}
        </h1>
        <p className="text-gray-500 mt-0.5">
          {isEditing ? "Update your product details" : "Add a new product to your store"}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-6 space-y-5">
          <h2 className="text-base font-semibold text-gray-900 border-b border-gray-100 pb-3">
            Product Details
          </h2>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Product Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              placeholder="e.g. Premium Cotton T-Shirt"
              className="input-field"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              required
              rows={4}
              placeholder="Describe your product in detail..."
              className="input-field resize-none"
            />
            <p className="text-xs text-gray-400 mt-1">{form.description.length}/2000</p>
          </div>

          {/* Price + Category */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Price (USD) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
                <input
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  required
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  className="input-field pl-7"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                required
                className="input-field"
              >
                <option value="">Select category</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="capitalize">
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Status Toggle */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Publication Status
            </label>
            <div className="flex gap-3">
              {[
                { value: "draft", label: "Draft", desc: "Not visible to customers", Icon: FileText, color: "yellow" },
                { value: "published", label: "Published", desc: "Visible in marketplace", Icon: Eye, color: "green" },
              ].map(({ value, label, desc, Icon, color }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, status: value }))}
                  className={`flex-1 p-3 rounded-xl border-2 text-left transition-all ${
                    form.status === value
                      ? color === "yellow"
                        ? "border-yellow-400 bg-yellow-50"
                        : "border-green-400 bg-green-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-0.5">
                    <Icon className={`w-4 h-4 ${form.status === value ? (color === "yellow" ? "text-yellow-600" : "text-green-600") : "text-gray-400"}`} />
                    <span className={`text-sm font-semibold ${form.status === value ? (color === "yellow" ? "text-yellow-700" : "text-green-700") : "text-gray-700"}`}>
                      {label}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">{desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Images */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900">Product Images</h2>
            <span className="text-xs text-gray-400">{totalImageCount}/5 images</span>
          </div>

          {/* Existing images */}
          {existingImages.length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-medium text-gray-500 mb-2">Current Images</p>
              <div className="flex gap-3 flex-wrap">
                {existingImages.map((url, i) => (
                  <div key={i} className="relative group">
                    <img
                      src={url}
                      alt={`Image ${i + 1}`}
                      className="w-20 h-20 rounded-xl object-cover border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(i)}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New image previews */}
          {previews.length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-medium text-gray-500 mb-2">New Images</p>
              <div className="flex gap-3 flex-wrap">
                {previews.map((preview, i) => (
                  <div key={i} className="relative group">
                    <img
                      src={preview}
                      alt={`New ${i + 1}`}
                      className="w-20 h-20 rounded-xl object-cover border border-brand-200"
                    />
                    <button
                      type="button"
                      onClick={() => removeNewFile(i)}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload zone */}
          {totalImageCount < 5 && (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-brand-400 hover:bg-brand-50 transition-all group"
            >
              <Upload className="w-8 h-8 text-gray-300 group-hover:text-brand-400 mx-auto mb-2 transition-colors" />
              <p className="text-sm font-medium text-gray-500 group-hover:text-brand-600">
                Click to upload images
              </p>
              <p className="text-xs text-gray-400 mt-1">
                JPEG, PNG, WebP · Max 5MB each · {5 - totalImageCount} remaining
              </p>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {/* Submit */}
        <div className="flex gap-3">
          <Link to="/dashboard" className="btn-secondary flex-1 text-center text-sm py-3">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex-1 text-sm py-3"
          >
            {loading
              ? isEditing ? "Saving..." : "Creating..."
              : isEditing ? "Save Changes" : "Create Product"
            }
          </button>
        </div>
      </form>
    </div>
  );
}
