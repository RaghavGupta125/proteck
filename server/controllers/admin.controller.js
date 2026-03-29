const Order = require('../models/Order');
const Product = require('../models/Product');
const Category = require('../models/Category');
const User = require('../models/User');
const PricingRule = require('../models/PricingRule');
const Notification = require('../models/Notification');
const SiteConfig = require('../models/SiteConfig');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { restoreStock } = require('../services/inventory.service');
const { sendOrderStatusUpdate } = require('../services/email.service');
const { sendOrderStatusSms } = require('../services/sms.service');
const { generateSlug } = require('../utils/helpers');

// ═══════ DASHBOARD ═══════

const getDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const [
      totalOrders,
      pendingOrders,
      totalRevenue,
      totalCustomers,
      recentOrders,
      lowStockProducts,
      unreadNotifications,
      monthlyRevenue,
      weeklyOrders,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: 'pending' }),
      Order.aggregate([
        { $match: { status: { $nin: ['cancelled'] } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      User.countDocuments({ role: 'customer' }),
      Order.find().sort('-createdAt').limit(5).populate('user', 'name email companyName'),
      Product.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] }, isActive: true })
        .select('name sku stock lowStockThreshold')
        .limit(10),
      Notification.countDocuments({ isRead: false }),
      Order.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo }, status: { $nin: ['cancelled'] } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    ]);

    // Monthly chart data (last 12 months)
    const monthlyChart = await Order.aggregate([
      { $match: { status: { $nin: ['cancelled'] }, createdAt: { $gte: new Date(now.getFullYear(), now.getMonth() - 11, 1) } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Orders by status
    const ordersByStatus = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Top products by revenue
    const topProducts = await Order.aggregate([
      { $unwind: '$items' },
      { $match: { status: { $nin: ['cancelled'] } } },
      {
        $group: {
          _id: '$items.productName',
          revenue: { $sum: '$items.lineTotal' },
          quantity: { $sum: '$items.quantity' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
    ]);

    // Customer type distribution
    const customerTypes = await User.aggregate([
      { $match: { role: 'customer' } },
      { $group: { _id: '$customerType', count: { $sum: 1 } } },
    ]);

    ApiResponse.success(res, 'Dashboard data', {
      stats: {
        totalOrders,
        pendingOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        monthlyRevenue: monthlyRevenue[0]?.total || 0,
        weeklyOrders,
        totalCustomers,
        lowStockCount: lowStockProducts.length,
        unreadNotifications,
      },
      recentOrders,
      lowStockProducts,
      charts: {
        monthlyChart,
        ordersByStatus,
        topProducts,
        customerTypes,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══════ ORDERS ═══════

const getAllOrders = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Order.countDocuments(filter);

    const orders = await Order.find(filter)
      .populate('user', 'name email phone companyName customerType')
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit));

    ApiResponse.paginated(res, 'All orders', orders, {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

const getOrderDetail = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email phone companyName customerType address')
      .populate('notes.author', 'name role');

    if (!order) throw ApiError.notFound('Order not found');

    ApiResponse.success(res, 'Order detail', { order });
  } catch (error) {
    next(error);
  }
};

const approveOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order) throw ApiError.notFound('Order not found');
    if (order.status !== 'pending') {
      throw ApiError.badRequest(`Cannot approve order with status '${order.status}'`);
    }

    order.status = 'approved';
    order.paymentStatus = 'verified';
    order.approvedBy = req.user._id;
    order.approvedAt = new Date();
    await order.save();

    // Notifications
    sendOrderStatusUpdate(order, order.user, 'approved').catch(console.error);
    sendOrderStatusSms(order.user.phone, order.orderNumber, 'approved').catch(console.error);

    ApiResponse.success(res, 'Order approved', { order });
  } catch (error) {
    next(error);
  }
};

const cancelOrder = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order) throw ApiError.notFound('Order not found');

    if (['delivered', 'cancelled'].includes(order.status)) {
      throw ApiError.badRequest(`Cannot cancel order with status '${order.status}'`);
    }

    // Restore stock
    await restoreStock(order.items);

    // Reverse user total purchases
    await User.findByIdAndUpdate(order.user._id, {
      $inc: { totalPurchases: -order.totalAmount },
    });

    order.status = 'cancelled';
    order.cancelledBy = req.user._id;
    order.cancelledAt = new Date();
    order.cancellationReason = reason || 'Cancelled by admin';
    await order.save();

    sendOrderStatusUpdate(order, order.user, 'cancelled').catch(console.error);
    sendOrderStatusSms(order.user.phone, order.orderNumber, 'cancelled').catch(console.error);

    ApiResponse.success(res, 'Order cancelled', { order });
  } catch (error) {
    next(error);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const { paymentStatus, paymentDetails } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) throw ApiError.notFound('Order not found');

    order.paymentStatus = paymentStatus;
    if (paymentDetails) order.paymentDetails = paymentDetails;
    await order.save();

    ApiResponse.success(res, 'Payment status updated', { order });
  } catch (error) {
    next(error);
  }
};

const addAdminNote = async (req, res, next) => {
  try {
    const { text, isInternal = true } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) throw ApiError.notFound('Order not found');

    order.notes.push({
      author: req.user._id,
      authorName: req.user.name,
      authorRole: 'admin',
      text,
      isInternal,
    });
    await order.save();

    ApiResponse.success(res, 'Note added', { order });
  } catch (error) {
    next(error);
  }
};

// ═══════ PRODUCTS ═══════

const createProduct = async (req, res, next) => {
  try {
    const slug = generateSlug(req.body.name);
    const existing = await Product.findOne({ slug });
    if (existing) throw ApiError.conflict('Product with this name already exists');

    const product = await Product.create({ ...req.body, slug });
    ApiResponse.created(res, 'Product created', { product });
  } catch (error) {
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    if (req.body.name) {
      req.body.slug = generateSlug(req.body.name);
    }
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) throw ApiError.notFound('Product not found');
    ApiResponse.success(res, 'Product updated', { product });
  } catch (error) {
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!product) throw ApiError.notFound('Product not found');
    ApiResponse.success(res, 'Product deactivated', { product });
  } catch (error) {
    next(error);
  }
};

// ═══════ CATEGORIES ═══════

const createCategory = async (req, res, next) => {
  try {
    const slug = generateSlug(req.body.name);
    const category = await Category.create({ ...req.body, slug });
    ApiResponse.created(res, 'Category created', { category });
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    if (req.body.name) req.body.slug = generateSlug(req.body.name);
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!category) throw ApiError.notFound('Category not found');
    ApiResponse.success(res, 'Category updated', { category });
  } catch (error) {
    next(error);
  }
};

// ═══════ INVENTORY ═══════

const updateInventory = async (req, res, next) => {
  try {
    const { stock, lowStockThreshold } = req.body;
    const update = {};
    if (stock !== undefined) update.stock = stock;
    if (lowStockThreshold !== undefined) update.lowStockThreshold = lowStockThreshold;

    const product = await Product.findByIdAndUpdate(req.params.productId, update, { new: true });
    if (!product) throw ApiError.notFound('Product not found');
    ApiResponse.success(res, 'Inventory updated', { product });
  } catch (error) {
    next(error);
  }
};

const getInventory = async (req, res, next) => {
  try {
    const { lowStock, search, page = 1, limit = 20 } = req.query;
    const filter = { isActive: true };

    if (lowStock === 'true') {
      filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .select('name sku stock lowStockThreshold basePrice taxRate category')
      .populate('category', 'name')
      .sort('name')
      .skip(skip)
      .limit(Number(limit));

    ApiResponse.paginated(res, 'Inventory', products, {
      page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

// ═══════ CUSTOMERS ═══════

const getCustomers = async (req, res, next) => {
  try {
    const { search, customerType, page = 1, limit = 20 } = req.query;
    const filter = { role: 'customer' };

    if (customerType) filter.customerType = Number(customerType);
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { companyName: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await User.countDocuments(filter);
    const customers = await User.find(filter)
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit));

    ApiResponse.paginated(res, 'Customers', customers, {
      page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

const updateCustomerType = async (req, res, next) => {
  try {
    const { customerType } = req.body;
    if (![1, 2, 3].includes(customerType)) {
      throw ApiError.badRequest('Customer type must be 1, 2, or 3');
    }

    const customer = await User.findByIdAndUpdate(
      req.params.id,
      { customerType },
      { new: true }
    );
    if (!customer) throw ApiError.notFound('Customer not found');
    ApiResponse.success(res, 'Customer type updated', { customer });
  } catch (error) {
    next(error);
  }
};

// ═══════ PRICING RULES ═══════

const getPricingRules = async (req, res, next) => {
  try {
    const rules = await PricingRule.find()
      .populate('product', 'name sku')
      .populate('category', 'name')
      .sort('-priority');
    ApiResponse.success(res, 'Pricing rules', rules);
  } catch (error) {
    next(error);
  }
};

const createPricingRule = async (req, res, next) => {
  try {
    const rule = await PricingRule.create(req.body);
    ApiResponse.created(res, 'Pricing rule created', { rule });
  } catch (error) {
    next(error);
  }
};

const updatePricingRule = async (req, res, next) => {
  try {
    const rule = await PricingRule.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true,
    });
    if (!rule) throw ApiError.notFound('Pricing rule not found');
    ApiResponse.success(res, 'Pricing rule updated', { rule });
  } catch (error) {
    next(error);
  }
};

const deletePricingRule = async (req, res, next) => {
  try {
    const rule = await PricingRule.findByIdAndDelete(req.params.id);
    if (!rule) throw ApiError.notFound('Pricing rule not found');
    ApiResponse.success(res, 'Pricing rule deleted');
  } catch (error) {
    next(error);
  }
};

// ═══════ NOTIFICATIONS ═══════

const getNotifications = async (req, res, next) => {
  try {
    const { unreadOnly, type, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (unreadOnly === 'true') filter.isRead = false;
    if (type) filter.type = type;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Notification.countDocuments(filter);

    const notifications = await Notification.find(filter)
      .populate('relatedUser', 'name email')
      .populate('relatedOrder', 'orderNumber status')
      .populate('relatedProduct', 'name sku')
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit));

    ApiResponse.paginated(res, 'Notifications', notifications, {
      page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    if (!notification) throw ApiError.notFound('Notification not found');
    ApiResponse.success(res, 'Notification marked as read', { notification });
  } catch (error) {
    next(error);
  }
};

// ═══════ SITE CONFIG ═══════

const getSiteConfig = async (req, res, next) => {
  try {
    const config = await SiteConfig.getConfig();
    ApiResponse.success(res, 'Site config', { config });
  } catch (error) {
    next(error);
  }
};

const updateSiteConfig = async (req, res, next) => {
  try {
    let config = await SiteConfig.getConfig();
    Object.assign(config, req.body);
    await config.save();
    ApiResponse.success(res, 'Site config updated', { config });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
  getAllOrders, getOrderDetail, approveOrder, cancelOrder, verifyPayment, addAdminNote,
  createProduct, updateProduct, deleteProduct,
  createCategory, updateCategory,
  updateInventory, getInventory,
  getCustomers, updateCustomerType,
  getPricingRules, createPricingRule, updatePricingRule, deletePricingRule,
  getNotifications, markNotificationRead,
  getSiteConfig, updateSiteConfig,
};
