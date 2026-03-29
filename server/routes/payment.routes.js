const router = require('express').Router();
const { auth } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { createRazorpayOrder, verifyRazorpayPayment } = require('../controllers/payment.controller');

router.post('/create-order', auth, authorize('customer'), createRazorpayOrder);
router.post('/verify', auth, authorize('customer'), verifyRazorpayPayment);

module.exports = router;
