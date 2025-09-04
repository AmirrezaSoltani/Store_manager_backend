const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const logger = require('../utils/logger');

const ProductVariant = require('../models/ProductVariant');
const Product = require('../models/Product');
const Brand = require('../models/Brand');
const Category = require('../models/Category');
const Inventory = require('../models/Inventory');
const Location = require('../models/Location');

// اسکن بارکد و دریافت اطلاعات محصول
router.get('/scan/:barcode', async (req, res) => {
  const startTime = Date.now();
  const { barcode } = req.params;
  
  logger.info(`Barcode scan requested`, { barcode, ip: req.ip });
  
  try {
    logger.debug(`Searching for variant with barcode: ${barcode}`);
    
    // جستجوی واریانت بر اساس بارکد
    const variant = await ProductVariant.findOne({ barcode })
      .populate({
        path: 'product_id',
        populate: [
          { path: 'brand_id', model: 'Brand' },
          { path: 'category_id', model: 'Category' }
        ]
      });

    if (!variant) {
      logger.warn(`Product not found for barcode: ${barcode}`);
      return res.status(404).json({
        success: false,
        message: 'محصولی با این بارکد یافت نشد'
      });
    }

    logger.debug(`Variant found`, { 
      variantId: variant._id, 
      productName: variant.product_id?.name,
      sku: variant.sku 
    });

    // دریافت موجودی در تمام مکان‌ها
    const inventory = await Inventory.find({ variant_id: variant._id })
      .populate('location_id');

    logger.debug(`Inventory retrieved`, { 
      inventoryCount: inventory.length,
      locations: inventory.map(inv => inv.location_id?.name)
    });

    const productData = {
      variant: variant,
      inventory: inventory,
      total_on_hand: inventory.reduce((sum, inv) => sum + inv.on_hand, 0),
      total_reserved: inventory.reduce((sum, inv) => sum + inv.reserved, 0),
      total_available: inventory.reduce((sum, inv) => sum + (inv.on_hand - inv.reserved), 0)
    };

    const duration = Date.now() - startTime;
    logger.info(`Barcode scan successful`, { 
      barcode, 
      duration: `${duration}ms`,
      productName: variant.product_id?.name,
      totalOnHand: productData.total_on_hand
    });

    res.json({
      success: true,
      message: 'محصول یافت شد',
      data: productData
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(`Barcode scan failed`, { 
      barcode, 
      error: error.message, 
      duration: `${duration}ms`,
      stack: error.stack
    });
    
    res.status(500).json({
      success: false,
      message: 'خطا در اسکن بارکد',
      error: error.message
    });
  }
});

// ورود به انبار (افزایش موجودی)
router.post('/entry', [
  body('barcode').isString().notEmpty().withMessage('بارکد الزامی است'),
  body('location_id').isMongoId().withMessage('شناسه مکان معتبر نیست'),
  body('quantity').isInt({ min: 1 }).withMessage('مقدار باید عدد مثبت باشد'),
  body('notes').optional().isString()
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

    const { barcode, location_id, quantity, notes } = req.body;

    // بررسی وجود واریانت
    const variant = await ProductVariant.findOne({ barcode });
    if (!variant) {
      return res.status(404).json({
        success: false,
        message: 'محصولی با این بارکد یافت نشد'
      });
    }

    // بررسی وجود مکان
    const location = await Location.findById(location_id);
    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'مکان یافت نشد'
      });
    }

    // به‌روزرسانی یا ایجاد موجودی
    let inventory = await Inventory.findOne({
      variant_id: variant._id,
      location_id: location_id
    });

    if (inventory) {
      inventory.on_hand += quantity;
      inventory.metadata = {
        ...inventory.metadata,
        last_entry: {
          date: new Date(),
          quantity: quantity,
          notes: notes
        }
      };
    } else {
      inventory = new Inventory({
        variant_id: variant._id,
        location_id: location_id,
        on_hand: quantity,
        metadata: {
          last_entry: {
            date: new Date(),
            quantity: quantity,
            notes: notes
          }
        }
      });
    }

    await inventory.save();

    res.json({
      success: true,
      message: `${quantity} عدد از محصول ${variant.sku} به انبار ${location.name} اضافه شد`,
      data: {
        variant: variant,
        location: location,
        new_quantity: inventory.on_hand,
        entry_quantity: quantity
      }
    });

  } catch (error) {
    console.error('خطا در ورود به انبار:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در ورود به انبار',
      error: error.message
    });
  }
});

// خروج از انبار (کاهش موجودی)
router.post('/exit', [
  body('barcode').isString().notEmpty().withMessage('بارکد الزامی است'),
  body('location_id').isMongoId().withMessage('شناسه مکان معتبر نیست'),
  body('quantity').isInt({ min: 1 }).withMessage('مقدار باید عدد مثبت باشد'),
  body('notes').optional().isString()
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

    const { barcode, location_id, quantity, notes } = req.body;

    // بررسی وجود واریانت
    const variant = await ProductVariant.findOne({ barcode });
    if (!variant) {
      return res.status(404).json({
        success: false,
        message: 'محصولی با این بارکد یافت نشد'
      });
    }

    // بررسی وجود مکان
    const location = await Location.findById(location_id);
    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'مکان یافت نشد'
      });
    }

    // بررسی موجودی
    let inventory = await Inventory.findOne({
      variant_id: variant._id,
      location_id: location_id
    });

    if (!inventory || inventory.on_hand < quantity) {
      return res.status(400).json({
        success: false,
        message: 'موجودی کافی نیست',
        available: inventory ? inventory.on_hand : 0,
        requested: quantity
      });
    }

    // کاهش موجودی
    inventory.on_hand -= quantity;
    inventory.metadata = {
      ...inventory.metadata,
      last_exit: {
        date: new Date(),
        quantity: quantity,
        notes: notes
      }
    };

    await inventory.save();

    res.json({
      success: true,
      message: `${quantity} عدد از محصول ${variant.sku} از انبار ${location.name} خارج شد`,
      data: {
        variant: variant,
        location: location,
        new_quantity: inventory.on_hand,
        exit_quantity: quantity
      }
    });

  } catch (error) {
    console.error('خطا در خروج از انبار:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در خروج از انبار',
      error: error.message
    });
  }
});

// دریافت تاریخچه ورود و خروج
router.get('/history/:barcode', async (req, res) => {
  try {
    const { barcode } = req.params;
    
    const variant = await ProductVariant.findOne({ barcode });
    if (!variant) {
      return res.status(404).json({
        success: false,
        message: 'محصولی با این بارکد یافت نشد'
      });
    }

    const inventory = await Inventory.findOne({ variant_id: variant._id })
      .populate('location_id');

    if (!inventory) {
      return res.json({
        success: true,
        message: 'تاریخچه‌ای یافت نشد',
        data: { variant, inventory: null }
      });
    }

    res.json({
      success: true,
      message: 'تاریخچه بارکد',
      data: { variant, inventory }
    });

  } catch (error) {
    console.error('خطا در دریافت تاریخچه:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت تاریخچه',
      error: error.message
    });
  }
});

module.exports = router; 