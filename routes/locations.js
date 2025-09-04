const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');

const Location = require('../models/Location');

// دریافت تمام مکان‌ها
router.get('/', async (req, res) => {
  try {
    const locations = await Location.find().sort({ name: 1 });
    res.json({
      success: true,
      data: locations
    });
  } catch (error) {
    console.error('خطا در دریافت مکان‌ها:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت مکان‌ها',
      error: error.message
    });
  }
});

// ایجاد مکان جدید
router.post('/', [
  body('name').isString().notEmpty().withMessage('نام مکان الزامی است'),
  body('type').isIn(['store', 'warehouse']).withMessage('نوع مکان باید store یا warehouse باشد'),
  body('address').optional().isString(),
  body('city').optional().isString(),
  body('country').optional().isString(),
  body('phone').optional().isString()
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

    const location = new Location(req.body);
    await location.save();

    res.status(201).json({
      success: true,
      message: 'مکان با موفقیت ایجاد شد',
      data: location
    });

  } catch (error) {
    console.error('خطا در ایجاد مکان:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در ایجاد مکان',
      error: error.message
    });
  }
});

module.exports = router; 