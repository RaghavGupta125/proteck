const mongoose = require('mongoose');

const configOptionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    options: [
      {
        label: { type: String, required: true },
        priceAddon: { type: Number, default: 0 },
        sku: { type: String },
      },
    ],
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    type: {
      type: String,
      enum: ['standard', 'configurable'],
      default: 'standard',
    },
    description: { type: String },
    shortDescription: { type: String, maxlength: 200 },
    images: [{ type: String }],

    // Pricing (GST-inclusive)
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: 0,
    },
    minPrice: {
      type: Number,
      required: [true, 'Minimum price is required'],
      min: 0,
    },

    // Specifications (key-value)
    specifications: {
      type: Map,
      of: String,
    },

    // Configurable product options
    isConfigurable: { type: Boolean, default: false },
    configOptions: [configOptionSchema],

    // Inventory
    stock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 5 },

    // Tax
    taxRate: { type: Number, default: 18, min: 0, max: 100 },

    // Status flags
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },

    // Search tags
    tags: [{ type: String }],
  },
  {
    timestamps: true,
  }
);

// Index for search
productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ slug: 1 });

module.exports = mongoose.model('Product', productSchema);
