const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');

const Category = require('../models/Category');

// دریافت تمام دسته‌بندی‌ها
router.get('/', async (req, res) => {
  try {
    const categories = await Category.find().populate('parent_id').sort({ name: 1 });
    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('خطا در دریافت دسته‌بندی‌ها:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت دسته‌بندی‌ها',
      error: error.message
    });
  }
});

// ایجاد دسته‌بندی جدید
router.post('/', [
  body('name').isString().notEmpty().withMessage('نام دسته‌بندی الزامی است'),
  body('parent_id').optional().isMongoId().withMessage('شناسه والد معتبر نیست')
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

    const category = new Category(req.body);
    await category.save();

    res.status(201).json({
      success: true,
      message: 'دسته‌بندی با موفقیت ایجاد شد',
      data: category
    });

  } catch (error) {
    console.error('خطا در ایجاد دسته‌بندی:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در ایجاد دسته‌بندی',
      error: error.message
    });
  }
});

module.exports = router; 