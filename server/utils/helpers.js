/**
 * Generate URL-friendly slug from a string
 */
const generateSlug = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
};

/**
 * Generate unique order number: WT-YYYYMMDD-XXX
 */
const generateOrderNumber = async (Order) => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `WT-${dateStr}`;

  const lastOrder = await Order.findOne({
    orderNumber: { $regex: `^${prefix}` },
  }).sort({ orderNumber: -1 });

  let seq = 1;
  if (lastOrder) {
    const lastSeq = parseInt(lastOrder.orderNumber.split('-')[2], 10);
    seq = lastSeq + 1;
  }

  return `${prefix}-${String(seq).padStart(3, '0')}`;
};

/**
 * Format number as Indian currency
 */
const formatINR = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

/**
 * Customer type discount map
 */
const CUSTOMER_DISCOUNT = {
  1: 0,     // Type 1: 0%
  2: 2,     // Type 2: 2%
  3: 5,     // Type 3: 5%
};

module.exports = {
  generateSlug,
  generateOrderNumber,
  formatINR,
  CUSTOMER_DISCOUNT,
};
