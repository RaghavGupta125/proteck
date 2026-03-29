const Notification = require('../models/Notification');

/**
 * Create a notification/ticket for admin
 */
const createNotification = async ({
  type,
  title,
  message,
  relatedUser,
  relatedOrder,
  relatedProduct,
}) => {
  return Notification.create({
    type,
    title,
    message,
    relatedUser,
    relatedOrder,
    relatedProduct,
  });
};

/**
 * Create a new order notification
 */
const notifyNewOrder = async (order, user) => {
  return createNotification({
    type: 'new_order',
    title: `New Order: ${order.orderNumber}`,
    message: `New order from ${user.name} (${user.companyName || user.email}) — ₹${order.totalAmount.toLocaleString('en-IN')}`,
    relatedUser: user._id,
    relatedOrder: order._id,
  });
};

/**
 * Create a customer upgrade suggestion notification
 */
const notifyCustomerUpgrade = async (user, currentType, suggestedType, totalPurchases) => {
  return createNotification({
    type: 'customer_upgrade',
    title: `Upgrade Suggestion: ${user.name}`,
    message: `${user.name} (${user.companyName || user.email}) has purchased ₹${totalPurchases.toLocaleString('en-IN')} in the last 365 days. Consider upgrading from Type ${currentType} to Type ${suggestedType}.`,
    relatedUser: user._id,
  });
};

module.exports = {
  createNotification,
  notifyNewOrder,
  notifyCustomerUpgrade,
};
