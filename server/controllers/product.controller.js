const Product = require('../models/Product');
const Category = require('../models/Category');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { calculatePrice } = require('../services/pricing.service');

/**
 * GET /api/products — Public product listing
 */
const getProducts = async (req, res, next) => {
  try {
    const {
      category,
      search,
      minPrice,
      maxPrice,
      type,
      featured,
      sort = '-createdAt',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = { isActive: true };

    if (category) {
      const cat = await Category.findOne({ slug: category });
      if (cat) filter.category = cat._id;
    }

    if (search) {
      filter.$text = { $search: search };
    }

    if (minPrice || maxPrice) {
      filter.basePrice = {};
      if (minPrice) filter.basePrice.$gte = Number(minPrice);
      if (maxPrice) filter.basePrice.$lte = Number(maxPrice);
    }

    if (type) filter.type = type;
    if (featured === 'true') filter.isFeatured = true;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Product.countDocuments(filter);

    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    ApiResponse.paginated(res, 'Products retrieved', products, {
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
 * GET /api/products/featured — Featured products
 */
const getFeaturedProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isActive: true, isFeatured: true })
      .populate('category', 'name slug')
      .limit(8);

    ApiResponse.success(res, 'Featured products', products);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/products/:slug — Product detail
 */
const getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      slug: req.params.slug,
      isActive: true,
    }).populate('category', 'name slug');

    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    // Calculate price for authenticated user
    let priceInfo = null;
    if (req.user) {
      priceInfo = await calculatePrice(
        product,
        1,
        req.user.customerType,
        []
      );
    }

    ApiResponse.success(res, 'Product detail', {
      product,
      priceInfo,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/categories — List all categories
 */
const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort('sortOrder');
    ApiResponse.success(res, 'Categories retrieved', categories);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/products/:slug/price — Calculate price for a product
 */
const calculateProductPrice = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true });
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    const { quantity = 1, selectedOptions = [] } = req.body;
    const customerType = req.user ? req.user.customerType : 1;

    const priceInfo = await calculatePrice(product, quantity, customerType, selectedOptions);

    ApiResponse.success(res, 'Price calculated', {
      unitPrice: priceInfo.unitPrice,
      lineTotal: priceInfo.lineTotal,
      quantity,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getFeaturedProducts,
  getProductBySlug,
  getCategories,
  calculateProductPrice,
};
