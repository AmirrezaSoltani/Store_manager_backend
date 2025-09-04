const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');

const Brand = require('../models/Brand');

// دریافت تمام برندها
router.get('/', async (req, res) => {
  try {
    const brands = await Brand.find().sort({ name: 1 });
    res.json({
      success: true,
      data: brands
    });
  } catch (error) {
    console.error('خطا در دریافت برندها:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت برندها',
      error: error.message
    });
  }
});

// ایجاد برند جدید
router.post('/', [
  body('name').isString().notEmpty().withMessage('نام برند الزامی است'),
  body('country').optional().isString(),
  body('website').optional().isString()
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

    const brand = new Brand(req.body);
    await brand.save();

    res.status(201).json({
      success: true,
      message: 'برند با موفقیت ایجاد شد',
      data: brand
    });

  } catch (error) {
    console.error('خطا در ایجاد برند:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در ایجاد برند',
      error: error.message
    });
  }
});

module.exports = router; 