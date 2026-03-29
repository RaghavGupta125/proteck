const Order = require('../models/Order');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { sendOrderStatusUpdate } = require('../services/email.service');
const { sendOrderStatusSms } = require('../services/sms.service');

/**
 * GET /api/staff/orders — Only approved+ orders
 */
const getApprovedOrders = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const filter = {
      status: { $in: ['approved', 'processing', 'dispatched', 'delivered'] },
    };

    if (status && status !== 'pending' && status !== 'cancelled') {
      filter.status = status;
    }
    if (search) {
      filter.orderNumber = { $regex: search, $options: 'i' };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Order.countDocuments(filter);

    const orders = await Order.find(filter)
      .populate('user', 'name email phone companyName')
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit));

    ApiResponse.paginated(res, 'Approved orders', orders, {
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
 * GET /api/staff/orders/:id
 */
const getOrderDetail = async (req, res, next) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      status: { $in: ['approved', 'processing', 'dispatched', 'delivered'] },
    })
      .populate('user', 'name email phone companyName address')
      .populate('notes.author', 'name role');

    if (!order) throw ApiError.notFound('Order not found or not yet approved');

    ApiResponse.success(res, 'Order detail', { order });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/staff/orders/:id/dispatch
 */
const updateDispatch = async (req, res, next) => {
  try {
    const { status, carrier, trackingNumber, notes: dispatchNotes } = req.body;
    const order = await Order.findOne({
      _id: req.params.id,
      status: { $in: ['approved', 'processing', 'dispatched'] },
    }).populate('user', 'name email phone');

    if (!order) throw ApiError.notFound('Order not found or not ready for dispatch');

    const validTransitions = {
      approved: ['processing'],
      processing: ['dispatched'],
      dispatched: ['delivered'],
    };

    if (!validTransitions[order.status]?.includes(status)) {
      throw ApiError.badRequest(
        `Cannot transition from '${order.status}' to '${status}'`
      );
    }

    order.status = status;

    if (!order.dispatchDetails) {
      order.dispatchDetails = {};
    }

    if (carrier) order.dispatchDetails.carrier = carrier;
    if (trackingNumber) order.dispatchDetails.trackingNumber = trackingNumber;
    if (dispatchNotes) order.dispatchDetails.notes = dispatchNotes;

    if (status === 'dispatched') {
      order.dispatchDetails.dispatchedAt = new Date();
    }
    if (status === 'delivered') {
      order.dispatchDetails.deliveredAt = new Date();
    }

    await order.save();

    // Send notification
    sendOrderStatusUpdate(order, order.user, status).catch(console.error);
    sendOrderStatusSms(order.user.phone, order.orderNumber, status).catch(console.error);

    ApiResponse.success(res, `Order status updated to ${status}`, { order });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/staff/orders/:id/notes
 */
const addStaffNote = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      throw ApiError.badRequest('Note text is required');
    }

    const order = await Order.findOne({
      _id: req.params.id,
      status: { $in: ['approved', 'processing', 'dispatched', 'delivered'] },
    });

    if (!order) throw ApiError.notFound('Order not found');

    order.notes.push({
      author: req.user._id,
      authorName: req.user.name,
      authorRole: 'staff',
      text: text.trim(),
      isInternal: true,
    });

    await order.save();
    ApiResponse.success(res, 'Note added', { order });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getApprovedOrders,
  getOrderDetail,
  updateDispatch,
  addStaffNote,
};
