const Product = require('../models/Product');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');

/**
 * Check if all items have sufficient stock
 * Returns the validated items array or throws an error
 */
const validateStock = async (items) => {
  const errors = [];

  for (const item of items) {
    const product = await Product.findById(item.product || item.product._id);
    if (!product) {
      errors.push(`Product not found: ${item.productName || item.product}`);
      continue;
    }
    if (!product.isActive) {
      errors.push(`Product "${product.name}" is no longer available.`);
      continue;
    }
    if (product.stock < item.quantity) {
      errors.push(
        `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}. Please contact admin by phone.`
      );
    }
  }

  if (errors.length > 0) {
    throw ApiError.badRequest('Inventory check failed', errors);
  }

  return true;
};

/**
 * Atomically decrement stock for each item in an order
 * Uses $gte filter to prevent race conditions
 */
const decrementStock = async (items) => {
  for (const item of items) {
    const productId = item.product._id || item.product;
    const result = await Product.findOneAndUpdate(
      { _id: productId, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
      { new: true }
    );

    if (!result) {
      throw ApiError.badRequest(
        `Failed to reserve stock for "${item.productName}". Stock may have changed. Please try again.`
      );
    }

    // Check for low stock notification
    if (result.stock <= result.lowStockThreshold) {
      await Notification.create({
        type: 'low_stock',
        title: `Low Stock Alert: ${result.name}`,
        message: `Stock for "${result.name}" (SKU: ${result.sku}) is at ${result.stock} units.`,
        relatedProduct: result._id,
      });
    }
  }
};

/**
 * Restore stock when an order is cancelled
 */
const restoreStock = async (items) => {
  for (const item of items) {
    const productId = item.product._id || item.product;
    await Product.findByIdAndUpdate(productId, {
      $inc: { stock: item.quantity },
    });
  }
};

module.exports = { validateStock, decrementStock, restoreStock };
