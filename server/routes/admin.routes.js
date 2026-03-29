const router = require('express').Router();
const { auth } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const admin = require('../controllers/admin.controller');

router.use(auth, authorize('admin'));

// Dashboard
router.get('/dashboard', admin.getDashboard);

// Orders
router.get('/orders', admin.getAllOrders);
router.get('/orders/:id', admin.getOrderDetail);
router.put('/orders/:id/approve', admin.approveOrder);
router.put('/orders/:id/cancel', admin.cancelOrder);
router.put('/orders/:id/payment', admin.verifyPayment);
router.post('/orders/:id/notes', admin.addAdminNote);

// Products
router.post('/products', admin.createProduct);
router.put('/products/:id', admin.updateProduct);
router.delete('/products/:id', admin.deleteProduct);

// Categories
router.post('/categories', admin.createCategory);
router.put('/categories/:id', admin.updateCategory);

// Inventory
router.get('/inventory', admin.getInventory);
router.put('/inventory/:productId', admin.updateInventory);

// Customers
router.get('/customers', admin.getCustomers);
router.put('/customers/:id/type', admin.updateCustomerType);

// Pricing Rules
router.get('/pricing-rules', admin.getPricingRules);
router.post('/pricing-rules', admin.createPricingRule);
router.put('/pricing-rules/:id', admin.updatePricingRule);
router.delete('/pricing-rules/:id', admin.deletePricingRule);

// Notifications
router.get('/notifications', admin.getNotifications);
router.put('/notifications/:id/read', admin.markNotificationRead);

// Site Config
router.get('/config', admin.getSiteConfig);
router.put('/config', admin.updateSiteConfig);

module.exports = router;
