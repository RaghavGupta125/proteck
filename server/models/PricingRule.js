const mongoose = require('mongoose');

const pricingRuleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Pricing rule name is required'],
      trim: true,
    },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    customerType: { type: Number, enum: [1, 2, 3] },
    minQuantity: { type: Number, default: 1 },
    maxQuantity: { type: Number },
    discountPercent: { type: Number, min: 0, max: 100 },
    discountFlat: { type: Number, min: 0 },
    priority: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    validFrom: { type: Date },
    validUntil: { type: Date },
  },
  {
    timestamps: true,
  }
);

pricingRuleSchema.index({ product: 1, category: 1, customerType: 1 });

module.exports = mongoose.model('PricingRule', pricingRuleSchema);
