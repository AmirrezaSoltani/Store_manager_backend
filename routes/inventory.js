const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');

const Inventory = require('../models/Inventory');
const ProductVariant = require('../models/ProductVariant');
const Location = require('../models/Location');

// ایجاد موجودی جدید
router.post('/', [
  body('variant_id').isMongoId().withMessage('شناسه واریانت محصول نامعتبر است'),
  body('location_id').isMongoId().withMessage('شناسه مکان نامعتبر است'),
  body('on_hand').isInt({ min: 0 }).withMessage('موجودی نمی‌تواند منفی باشد'),
  body('reserved').optional().isInt({ min: 0 }).withMessage('موجودی رزرو شده نمی‌تواند منفی باشد'),
  body('reorder_point').optional().isInt({ min: 0 }).withMessage('نقطه سفارش مجدد نمی‌تواند منفی باشد'),
  body('reorder_qty').optional().isInt({ min: 0 }).withMessage('مقدار سفارش مجدد نمی‌تواند منفی باشد')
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

    const {
      variant_id,
      location_id,
      on_hand,
      reserved = 0,
      reorder_point = 0,
      reorder_qty = 0
    } = req.body;

    // بررسی اینکه آیا موجودی برای این واریانت و مکان قبلاً وجود دارد
    const existingInventory = await Inventory.findOne({
      variant_id,
      location_id
    });

    if (existingInventory) {
      return res.status(400).json({
        success: false,
        message: 'موجودی برای این محصول در این مکان قبلاً وجود دارد'
      });
    }

    // ایجاد موجودی جدید
    const inventory = new Inventory({
      variant_id,
      location_id,
      on_hand,
      reserved,
      reorder_point,
      reorder_qty
    });

    await inventory.save();

    // پر کردن اطلاعات مرتبط
    await inventory.populate([
      { path: 'variant_id', populate: { path: 'product_id', populate: ['brand_id', 'category_id'] } },
      { path: 'location_id' }
    ]);

    res.status(201).json({
      success: true,
      message: 'موجودی با موفقیت ایجاد شد',
      data: inventory
    });

  } catch (error) {
    console.error('خطا در ایجاد موجودی:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در ایجاد موجودی',
      error: error.message
    });
  }
});

// دریافت موجودی تمام محصولات
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 50, location_id, variant_id } = req.query;
    
    let query = {};
    
    if (location_id) {
      query.location_id = location_id;
    }
    
    if (variant_id) {
      query.variant_id = variant_id;
    }

    const inventory = await Inventory.find(query)
      .populate('variant_id')
      .populate('location_id')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ updatedAt: -1 });

    const total = await Inventory.countDocuments(query);

    res.json({
      success: true,
      data: inventory,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(total / limit),
        total_items: total,
        items_per_page: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('خطا در دریافت موجودی:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت موجودی',
      error: error.message
    });
  }
});

// دریافت موجودی محصول خاص
router.get('/variant/:variant_id', async (req, res) => {
  try {
    const inventory = await Inventory.find({ variant_id: req.params.variant_id })
      .populate('location_id')
      .populate({
        path: 'variant_id',
        populate: {
          path: 'product_id',
          populate: ['brand_id', 'category_id']
        }
      });

    res.json({
      success: true,
      data: inventory
    });

  } catch (error) {
    console.error('خطا در دریافت موجودی محصول:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت موجودی محصول',
      error: error.message
    });
  }
});

// به‌روزرسانی موجودی
router.put('/:id', [
  body('on_hand').optional().isInt({ min: 0 }).withMessage('موجودی نمی‌تواند منفی باشد'),
  body('reserved').optional().isInt({ min: 0 }).withMessage('موجودی رزرو شده نمی‌تواند منفی باشد'),
  body('reorder_point').optional().isInt({ min: 0 }).withMessage('نقطه سفارش مجدد نمی‌تواند منفی باشد'),
  body('reorder_qty').optional().isInt({ min: 0 }).withMessage('مقدار سفارش مجدد نمی‌تواند منفی باشد')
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

    const inventory = await Inventory.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('location_id').populate('variant_id');

    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'موجودی یافت نشد'
      });
    }

    res.json({
      success: true,
      message: 'موجودی با موفقیت به‌روزرسانی شد',
      data: inventory
    });

  } catch (error) {
    console.error('خطا در به‌روزرسانی موجودی:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در به‌روزرسانی موجودی',
      error: error.message
    });
  }
});

// گزارش موجودی کم
router.get('/low-stock', async (req, res) => {
  try {
    const lowStock = await Inventory.find({
      $expr: {
        $lte: ['$on_hand', '$reorder_point']
      }
    })
    .populate('location_id')
    .populate({
      path: 'variant_id',
      populate: {
        path: 'product_id',
        populate: ['brand_id', 'category_id']
      }
    });

    res.json({
      success: true,
      data: lowStock
    });

  } catch (error) {
    console.error('خطا در دریافت گزارش موجودی کم:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت گزارش موجودی کم',
      error: error.message
    });
  }
});

module.exports = router; 