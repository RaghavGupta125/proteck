const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { calculatePrice } = require('../services/pricing.service');
const { validateStock, decrementStock } = require('../services/inventory.service');
const { generateOrderNumber } = require('../services/order.service');
const { notifyNewOrder } = require('../services/notification.service');
const { sendOrderConfirmation } = require('../services/email.service');
const { sendOrderPlacedSms } = require('../services/sms.service');

/**
 * POST /api/orders — Place order from cart
 */
const placeOrder = async (req, res, next) => {
  try {
    const { paymentMethod = 'bank_transfer', shippingAddress } = req.body;
    const user = req.user;

    // Get cart
    const cart = await Cart.findOne({ user: user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      throw ApiError.badRequest('Cart is empty.');
    }

    // Build order items with fresh prices
    const orderItems = [];
    let subtotal = 0;
    let totalTax = 0;

    for (const cartItem of cart.items) {
      const product = cartItem.product;
      if (!product || !product.isActive) {
        throw ApiError.badRequest(`Product "${cartItem.product?.name || 'Unknown'}" is no longer available.`);
      }

      const { unitPrice, lineTotal } = await calculatePrice(
        product,
        cartItem.quantity,
        user.customerType,
        cartItem.selectedOptions
      );

      const itemTaxRate = product.taxRate !== undefined ? product.taxRate : 18;
      const taxAmount = Math.round(lineTotal * (itemTaxRate / 100) * 100) / 100;

      orderItems.push({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        quantity: cartItem.quantity,
        unitPrice,
        lineTotal,
        taxRate: itemTaxRate,
        taxAmount: taxAmount,
        selectedOptions: cartItem.selectedOptions,
      });

      subtotal += lineTotal;
      totalTax += taxAmount;
    }

    // Validate inventory — STRICT BLOCKING
    await validateStock(orderItems);

    // Calculate discount (difference from base pricing)
    let originalTotal = 0;
    for (const cartItem of cart.items) {
      originalTotal += cartItem.product.basePrice * cartItem.quantity;
    }
    const discount = Math.max(0, Math.round((originalTotal - subtotal) * 100) / 100);
    
    // Ensure final cumulative numbers
    subtotal = Math.round(subtotal * 100) / 100;
    totalTax = Math.round(totalTax * 100) / 100;
    const finalTotalAmount = Math.round((subtotal + totalTax) * 100) / 100;

    // Generate order number
    const orderNumber = await generateOrderNumber();

    // Use shipping address from request or user profile
    const finalAddress = shippingAddress || user.address || {};

    // Create order
    const order = await Order.create({
      orderNumber,
      user: user._id,
      items: orderItems,
      subtotal,
      discount,
      totalTax,
      totalAmount: finalTotalAmount,
      shippingAddress: finalAddress,
      paymentMethod,
      status: 'pending',
      paymentStatus: 'pending',
    });

    // Decrement stock atomically
    await decrementStock(orderItems);

    // Clear cart
    cart.items = [];
    cart.totalAmount = 0;
    await cart.save();

    // Update user's total purchases
    await User.findByIdAndUpdate(user._id, {
      $inc: { totalPurchases: order.totalAmount },
    });

    // Send notifications (non-blocking)
    notifyNewOrder(order, user).catch(console.error);
    sendOrderConfirmation(order, user).catch(console.error);
    sendOrderPlacedSms(user.phone, order.orderNumber, order.totalAmount).catch(console.error);

    ApiResponse.created(res, 'Order placed successfully', { order });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders — List customer's own orders
 */
const getMyOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Order.countDocuments(filter);

    const orders = await Order.find(filter)
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit));

    ApiResponse.paginated(res, 'Orders retrieved', orders, {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders/:id — Get own order detail
 */
const getOrderDetail = async (req, res, next) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).populate('notes.author', 'name role');

    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    // Filter out internal notes for customers
    const filteredOrder = order.toObject();
    filteredOrder.notes = filteredOrder.notes.filter((note) => !note.isInternal);

    ApiResponse.success(res, 'Order detail', { order: filteredOrder });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/orders/:id/notes — Add customer note to order
 */
const addOrderNote = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      throw ApiError.badRequest('Note text is required');
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    order.notes.push({
      author: req.user._id,
      authorName: req.user.name,
      authorRole: 'customer',
      text: text.trim(),
      isInternal: false,
    });

    await order.save();
    ApiResponse.success(res, 'Note added', { order });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  placeOrder,
  getMyOrders,
  getOrderDetail,
  addOrderNote,
};
