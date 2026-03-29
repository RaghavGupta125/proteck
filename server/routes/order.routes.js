const router = require('express').Router();
const { auth } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const {
  placeOrder, getMyOrders, getOrderDetail, addOrderNote,
} = require('../controllers/order.controller');

router.use(auth, authorize('customer'));

router.post('/', placeOrder);
router.get('/', getMyOrders);
router.get('/:id', getOrderDetail);
router.post('/:id/notes', addOrderNote);

module.exports = router;
