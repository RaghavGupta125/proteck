const Order = require('../models/Order');

/**
 * Generate unique order number: WT-YYYYMMDD-XXX
 */
const generateOrderNumber = async () => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `WT-${dateStr}`;

  const lastOrder = await Order.findOne({
    orderNumber: { $regex: `^${prefix}` },
  }).sort({ orderNumber: -1 });

  let seq = 1;
  if (lastOrder) {
    const parts = lastOrder.orderNumber.split('-');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    seq = lastSeq + 1;
  }

  return `${prefix}-${String(seq).padStart(3, '0')}`;
};

module.exports = { generateOrderNumber };
