const router = require('express').Router();
const { optionalAuth } = require('../middleware/auth');
const {
  getProducts,
  getFeaturedProducts,
  getProductBySlug,
  getCategories,
  calculateProductPrice,
} = require('../controllers/product.controller');

router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/categories', getCategories);
router.get('/:slug', optionalAuth, getProductBySlug);
router.post('/:slug/price', optionalAuth, calculateProductPrice);

module.exports = router;
