const Razorpay = require('razorpay');
const crypto = require('crypto');
const Order = require('../models/Order');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');

let razorpayInstance = null;

/**
 * Initialize Razorpay instance
 */
const initRazorpay = () => {
  try {
    if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_ID !== 'rzp_test_your_key_here') {
      razorpayInstance = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      });
      console.log('✅ Razorpay initialized');
    } else {
      console.warn('⚠️ Razorpay not configured (using placeholder keys)');
    }
  } catch (error) {
    console.warn('⚠️ Razorpay initialization failed:', error.message);
  }
};

/**
 * POST /api/payment/create-order — Create Razorpay order
 */
const createRazorpayOrder = async (req, res, next) => {
  try {
    if (!razorpayInstance) {
      throw ApiError.badRequest('Payment gateway not configured. Please use UPI or bank transfer.');
    }

    const { orderId } = req.body;
    const order = await Order.findOne({ _id: orderId, user: req.user._id });

    if (!order) throw ApiError.notFound('Order not found');
    if (order.paymentStatus === 'verified') {
      throw ApiError.badRequest('Payment already verified for this order');
    }

    const razorpayOrder = await razorpayInstance.orders.create({
      amount: Math.round(order.totalAmount * 100), // amount in paise
      currency: 'INR',
      receipt: order.orderNumber,
      notes: {
        orderNumber: order.orderNumber,
        customerEmail: req.user.email,
      },
    });

    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    ApiResponse.success(res, 'Razorpay order created', {
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payment/verify — Verify Razorpay payment
 */
const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw ApiError.badRequest('Missing payment verification data');
    }

    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      throw ApiError.badRequest('Payment verification failed — invalid signature');
    }

    // Update order
    const order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
    if (!order) throw ApiError.notFound('Order not found');

    order.razorpayPaymentId = razorpay_payment_id;
    order.paymentStatus = 'verified';
    order.paymentMethod = 'razorpay';
    order.paymentDetails = `Razorpay: ${razorpay_payment_id}`;
    await order.save();

    ApiResponse.success(res, 'Payment verified successfully', { order });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  initRazorpay,
  createRazorpayOrder,
  verifyRazorpayPayment,
};
