const router = require('express').Router();
const { auth } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const {
  getCart, addToCart, updateCartItem, removeCartItem, clearCart,
} = require('../controllers/cart.controller');

router.use(auth, authorize('customer'));

router.get('/', getCart);
router.post('/items', addToCart);
router.put('/items/:itemId', updateCartItem);
router.delete('/items/:itemId', removeCartItem);
router.delete('/', clearCart);

module.exports = router;
