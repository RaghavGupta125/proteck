const PricingRule = require('../models/PricingRule');
const { CUSTOMER_DISCOUNT } = require('../utils/helpers');

/**
 * Calculate the final price for a product given customer type, quantity, and selected options
 * All prices are GST-inclusive — no breakdown
 */
const calculatePrice = async (product, quantity, customerType, selectedOptions = []) => {
  // 1. Start with base price
  let unitPrice = product.basePrice;

  // 2. Add configurable option addons
  if (selectedOptions && selectedOptions.length > 0) {
    for (const option of selectedOptions) {
      unitPrice += option.priceAddon || 0;
    }
  }

  // 3. Apply customer type discount
  const customerDiscount = CUSTOMER_DISCOUNT[customerType] || 0;
  if (customerDiscount > 0) {
    unitPrice = unitPrice * (1 - customerDiscount / 100);
  }

  // 4. Find applicable pricing rules
  const now = new Date();
  const rules = await PricingRule.find({
    isActive: true,
    $or: [
      { product: product._id },
      { category: product.category },
      { product: null, category: null }, // global rules
    ],
    $and: [
      { $or: [{ customerType: customerType }, { customerType: null }] },
      { $or: [{ validFrom: null }, { validFrom: { $lte: now } }] },
      { $or: [{ validUntil: null }, { validUntil: { $gte: now } }] },
      { minQuantity: { $lte: quantity } },
      { $or: [{ maxQuantity: null }, { maxQuantity: { $gte: quantity } }] },
    ],
  }).sort({ priority: -1 });

  // 5. Apply the highest priority matching rule
  if (rules.length > 0) {
    const rule = rules[0];
    if (rule.discountPercent) {
      unitPrice = unitPrice * (1 - rule.discountPercent / 100);
    } else if (rule.discountFlat) {
      unitPrice = unitPrice - rule.discountFlat;
    }
  }

  // 6. Enforce minimum price floor
  if (unitPrice < product.minPrice) {
    unitPrice = product.minPrice;
  }

  // Round to 2 decimal places
  unitPrice = Math.round(unitPrice * 100) / 100;
  const lineTotal = Math.round(unitPrice * quantity * 100) / 100;

  return { unitPrice, lineTotal };
};

/**
 * Calculate total discount amount
 */
const calculateDiscount = (originalTotal, discountedTotal) => {
  return Math.round((originalTotal - discountedTotal) * 100) / 100;
};

module.exports = { calculatePrice, calculateDiscount };
