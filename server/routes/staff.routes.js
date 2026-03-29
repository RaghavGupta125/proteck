const router = require('express').Router();
const { auth } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const {
  getApprovedOrders, getOrderDetail, updateDispatch, addStaffNote,
} = require('../controllers/staff.controller');

router.use(auth, authorize('staff'));

router.get('/orders', getApprovedOrders);
router.get('/orders/:id', getOrderDetail);
router.put('/orders/:id/dispatch', updateDispatch);
router.post('/orders/:id/notes', addStaffNote);

module.exports = router;
