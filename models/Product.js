const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'نام ماده الزامی است']
  },
  percent: {
    type: Number,
    required: [true, 'درصد ماده الزامی است'],
    min: [0, 'درصد نمی‌تواند منفی باشد'],
    max: [100, 'درصد نمی‌تواند بیشتر از ۱۰۰ باشد']
  }
});

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'نام محصول الزامی است'],
    trim: true
  },
  slug: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  brand_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Brand',
    required: [true, 'برند الزامی است']
  },
  category_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'دسته‌بندی الزامی است']
  },
  model_code: {
    type: String,
    trim: true
  },
  gender: {
    type: String,
    enum: {
      values: ['men', 'women', 'unisex', 'boys', 'girls', 'baby'],
      message: 'جنسیت باید یکی از مقادیر معتبر باشد'
    }
  },
  season: {
    type: String,
    enum: {
      values: ['SS', 'FW', 'AllSeason'],
      message: 'فصل باید یکی از مقادیر معتبر باشد'
    }
  },
  collection: {
    type: String,
    trim: true
  },
  materials: [materialSchema],
  care: [{
    type: String,
    trim: true
  }],
  images: [{
    type: String,
    trim: true
  }],
  tags: [{
    type: String,
    trim: true
  }],
  master_barcode: {
    type: String,
    match: [/^[0-9]{8,14}$/, 'بارکد باید ۸ تا ۱۴ رقم باشد']
  },
  status: {
    type: String,
    enum: {
      values: ['active', 'inactive', 'archived'],
      message: 'وضعیت باید یکی از مقادیر معتبر باشد'
    },
    default: 'active'
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Create slug from name if not provided
productSchema.pre('save', function(next) {
  if (!this.slug && this.name) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }
  next();
});

// Text search index
productSchema.index({
  name: 'text',
  description: 'text',
  tags: 'text'
});

module.exports = mongoose.model('Product', productSchema); 