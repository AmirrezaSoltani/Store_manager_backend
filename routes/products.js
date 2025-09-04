const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const logger = require('../utils/logger');

const Product = require('../models/Product');
const ProductVariant = require('../models/ProductVariant');

// دریافت تمام محصولات
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, category_id, brand_id } = req.query;
    
    let query = {};
    
    if (search) {
      query.$text = { $search: search };
    }
    
    if (category_id) {
      query.category_id = category_id;
    }
    
    if (brand_id) {
      query.brand_id = brand_id;
    }

    const products = await Product.find(query)
      .populate('brand_id', 'name')
      .populate('category_id', 'name')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Product.countDocuments(query);

    res.json({
      success: true,
      data: products,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(total / limit),
        total_items: total,
        items_per_page: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('خطا در دریافت محصولات:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت محصولات',
      error: error.message
    });
  }
});

// دریافت محصول بر اساس ID
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('brand_id')
      .populate('category_id');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'محصول یافت نشد'
      });
    }

    // دریافت واریانت‌های محصول
    const variants = await ProductVariant.find({ product_id: product._id });

    res.json({
      success: true,
      data: {
        product,
        variants
      }
    });

  } catch (error) {
    console.error('خطا در دریافت محصول:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت محصول',
      error: error.message
    });
  }
});

// ایجاد محصول جدید
router.post('/', [
  body('name').isString().notEmpty().withMessage('نام محصول الزامی است'),
  body('brand_id').isMongoId().withMessage('شناسه برند معتبر نیست'),
  body('category_id').isMongoId().withMessage('شناسه دسته‌بندی معتبر نیست'),
  body('description').optional().isString(),
  body('model_code').optional().isString(),
  body('gender').optional().isIn(['men', 'women', 'unisex', 'boys', 'girls', 'baby']),
  body('season').optional().isIn(['SS', 'FW', 'AllSeason']),
  body('collection').optional().isString(),
  body('materials').optional().isArray(),
  body('care').optional().isArray(),
  body('tags').optional().isArray(),
  body('variant').isObject().withMessage('اطلاعات واریانت الزامی است'),
  body('variant.sku').isString().notEmpty().withMessage('SKU الزامی است'),
  body('variant.barcode').isString().notEmpty().withMessage('بارکد الزامی است'),
  body('variant.attributes').isObject().withMessage('ویژگی‌های واریانت الزامی است'),
  body('variant.attributes.color').isString().notEmpty().withMessage('رنگ الزامی است'),
  body('variant.attributes.size').isString().notEmpty().withMessage('سایز الزامی است')
], async (req, res) => {
  const startTime = Date.now();
  
  logger.info(`Product creation requested`, { 
    productName: req.body.name,
    barcode: req.body.variant?.barcode,
    ip: req.ip
  });
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      logger.warn(`Product creation validation failed`, { 
        errors: errors.array(),
        productName: req.body.name 
      });
      
      return res.status(400).json({
        success: false,
        message: 'داده‌های ورودی نامعتبر',
        errors: errors.array()
      });
    }

    const { variant, ...productData } = req.body;

    logger.debug(`Creating product`, { 
      productName: productData.name,
      brandId: productData.brand_id,
      categoryId: productData.category_id
    });

    // ایجاد محصول
    const product = new Product(productData);
    await product.save();

    logger.debug(`Product created`, { 
      productId: product._id,
      productName: product.name
    });

    // ایجاد واریانت
    const productVariant = new ProductVariant({
      ...variant,
      product_id: product._id
    });
    await productVariant.save();

    logger.debug(`Product variant created`, { 
      variantId: productVariant._id,
      sku: productVariant.sku,
      barcode: productVariant.barcode
    });

    // دریافت محصول کامل با واریانت
    const fullProduct = await Product.findById(product._id)
      .populate('brand_id')
      .populate('category_id');

    const fullVariant = await ProductVariant.findById(productVariant._id)
      .populate('product_id');

    const duration = Date.now() - startTime;
    logger.info(`Product creation successful`, { 
      productId: product._id,
      variantId: productVariant._id,
      productName: product.name,
      barcode: variant.barcode,
      duration: `${duration}ms`
    });

    res.status(201).json({
      success: true,
      message: 'محصول و واریانت با موفقیت ایجاد شد',
      data: {
        product: fullProduct,
        variant: fullVariant
      }
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(`Product creation failed`, { 
      productName: req.body.name,
      barcode: req.body.variant?.barcode,
      error: error.message,
      duration: `${duration}ms`,
      stack: error.stack
    });
    
    res.status(500).json({
      success: false,
      message: 'خطا در ایجاد محصول',
      error: error.message
    });
  }
});

// به‌روزرسانی محصول
router.put('/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('brand_id').populate('category_id');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'محصول یافت نشد'
      });
    }

    res.json({
      success: true,
      message: 'محصول با موفقیت به‌روزرسانی شد',
      data: product
    });

  } catch (error) {
    console.error('خطا در به‌روزرسانی محصول:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در به‌روزرسانی محصول',
      error: error.message
    });
  }
});

// به‌روزرسانی محصول و واریانت
router.put('/:id/with-variant', [
  body('name').isString().notEmpty().withMessage('نام محصول الزامی است'),
  body('brand_id').isMongoId().withMessage('شناسه برند معتبر نیست'),
  body('category_id').isMongoId().withMessage('شناسه دسته‌بندی معتبر نیست'),
  body('variant').isObject().withMessage('اطلاعات واریانت الزامی است'),
  body('variant.sku').isString().notEmpty().withMessage('SKU الزامی است'),
  body('variant.barcode').isString().notEmpty().withMessage('بارکد الزامی است')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'داده‌های ورودی نامعتبر',
        errors: errors.array()
      });
    }

    const { variant, ...productData } = req.body;

    // به‌روزرسانی محصول
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      productData,
      { new: true, runValidators: true }
    ).populate('brand_id').populate('category_id');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'محصول یافت نشد'
      });
    }

    // به‌روزرسانی واریانت
    const productVariant = await ProductVariant.findOneAndUpdate(
      { product_id: req.params.id },
      variant,
      { new: true, runValidators: true }
    );

    if (!productVariant) {
      return res.status(404).json({
        success: false,
        message: 'واریانت محصول یافت نشد'
      });
    }

    res.json({
      success: true,
      message: 'محصول و واریانت با موفقیت به‌روزرسانی شد',
      data: {
        product,
        variant: productVariant
      }
    });

  } catch (error) {
    console.error('خطا در به‌روزرسانی محصول:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در به‌روزرسانی محصول',
      error: error.message
    });
  }
});

// حذف محصول
router.delete('/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'محصول یافت نشد'
      });
    }

    // حذف واریانت‌های مرتبط
    await ProductVariant.deleteMany({ product_id: req.params.id });

    res.json({
      success: true,
      message: 'محصول و واریانت‌های آن با موفقیت حذف شد'
    });

  } catch (error) {
    console.error('خطا در حذف محصول:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در حذف محصول',
      error: error.message
    });
  }
});

// دریافت واریانت‌های محصول
router.get('/:id/variants', async (req, res) => {
  try {
    const variants = await ProductVariant.find({ product_id: req.params.id })
      .populate('product_id');

    res.json({
      success: true,
      data: variants
    });

  } catch (error) {
    console.error('خطا در دریافت واریانت‌ها:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت واریانت‌ها',
      error: error.message
    });
  }
});

module.exports = router;