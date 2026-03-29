const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { calculatePrice } = require('../services/pricing.service');

/**
 * Recalculate all cart totals
 */
const recalculateCart = async (cart, customerType) => {
  let totalAmount = 0;

  for (const item of cart.items) {
    const product = await Product.findById(item.product);
    if (!product || !product.isActive) continue;

    const { unitPrice, lineTotal } = await calculatePrice(
      product,
      item.quantity,
      customerType,
      item.selectedOptions
    );

    item.unitPrice = unitPrice;
    item.lineTotal = lineTotal;
    totalAmount += lineTotal;
  }

  cart.totalAmount = Math.round(totalAmount * 100) / 100;
  return cart;
};

/**
 * GET /api/cart
 */
const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $setOnInsert: { items: [], totalAmount: 0 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).populate('items.product', 'name slug images stock sku basePrice minPrice isActive');

    // Recalculate prices
    cart = await recalculateCart(cart, req.user.customerType);
    await cart.save();

    // Re-populate after save
    cart = await Cart.findById(cart._id).populate(
      'items.product',
      'name slug images stock sku basePrice minPrice isActive'
    );

    ApiResponse.success(res, 'Cart retrieved', { cart });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/cart/items
 */
const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1, selectedOptions = [] } = req.body;

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      throw ApiError.notFound('Product not found or inactive.');
    }

    // Stock warning (not blocking on cart add, only at checkout)
    if (product.stock < quantity) {
      // Still allow adding, but warn
    }

    let cart = await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $setOnInsert: { items: [], totalAmount: 0 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Check if product already in cart (same product + same options)
    const existingIndex = cart.items.findIndex(
      (item) =>
        item.product.toString() === productId &&
        JSON.stringify(item.selectedOptions) === JSON.stringify(selectedOptions)
    );

    if (existingIndex > -1) {
      cart.items[existingIndex].quantity += quantity;
    } else {
      const { unitPrice, lineTotal } = await calculatePrice(
        product,
        quantity,
        req.user.customerType,
        selectedOptions
      );

      cart.items.push({
        product: productId,
        quantity,
        selectedOptions,
        unitPrice,
        lineTotal,
      });
    }

    cart = await recalculateCart(cart, req.user.customerType);
    await cart.save();

    cart = await Cart.findById(cart._id).populate(
      'items.product',
      'name slug images stock sku basePrice minPrice isActive'
    );

    ApiResponse.success(res, 'Item added to cart', { cart });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/cart/items/:itemId
 */
const updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      throw ApiError.badRequest('Quantity must be at least 1');
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      throw ApiError.notFound('Cart not found');
    }

    const item = cart.items.id(req.params.itemId);
    if (!item) {
      throw ApiError.notFound('Cart item not found');
    }

    item.quantity = quantity;
    cart = await recalculateCart(cart, req.user.customerType);
    await cart.save();

    cart = await Cart.findById(cart._id).populate(
      'items.product',
      'name slug images stock sku basePrice minPrice isActive'
    );

    ApiResponse.success(res, 'Cart item updated', { cart });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/cart/items/:itemId
 */
const removeCartItem = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      throw ApiError.notFound('Cart not found');
    }

    cart.items = cart.items.filter(
      (item) => item._id.toString() !== req.params.itemId
    );

    cart = await recalculateCart(cart, req.user.customerType);
    await cart.save();

    cart = await Cart.findById(cart._id).populate(
      'items.product',
      'name slug images stock sku basePrice minPrice isActive'
    );

    ApiResponse.success(res, 'Item removed from cart', { cart });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/cart
 */
const clearCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = [];
      cart.totalAmount = 0;
      await cart.save();
    }

    ApiResponse.success(res, 'Cart cleared', { cart });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
