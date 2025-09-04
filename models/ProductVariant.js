const mongoose = require('mongoose');

const priceSchema = new mongoose.Schema({
  currency: {
    type: String,
    required: [true, 'واحد پول الزامی است'],
    default: 'IRR'
  },
  list: {
    type: Number,
    required: [true, 'قیمت لیست الزامی است'],
    min: [0, 'قیمت نمی‌تواند منفی باشد']
  },
  sale: {
    type: Number,
    min: [0, 'قیمت فروش نمی‌تواند منفی باشد']
  },
  valid_from: Date,
  valid_to: Date
});

const dimensionsSchema = new mongoose.Schema({
  length: {
    type: Number,
    min: [0, 'طول نمی‌تواند منفی باشد']
  },
  width: {
    type: Number,
    min: [0, 'عرض نمی‌تواند منفی باشد']
  },
  height: {
    type: Number,
    min: [0, 'ارتفاع نمی‌تواند منفی باشد']
  }
});

const attributesSchema = new mongoose.Schema({
  color: {
    type: String,
    required: [true, 'رنگ الزامی است'],
    trim: true
  },
  color_code: {
    type: String,
    trim: true
  },
  size: {
    type: String,
    required: [true, 'سایز الزامی است'],
    trim: true
  },
  size_system: {
    type: String,
    enum: {
      values: ['INT', 'EU', 'US', 'UK', 'BRA', 'AGE', 'WAIST_IN', 'OTHER'],
      message: 'سیستم سایز باید یکی از مقادیر معتبر باشد'
    }
  },
  fit: {
    type: String,
    trim: true
  }
});

const productVariantSchema = new mongoose.Schema({
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'شناسه محصول الزامی است']
  },
  sku: {
    type: String,
    required: [true, 'SKU الزامی است'],
    unique: true,
    trim: true
  },
  barcode: {
    type: String,
    required: [true, 'بارکد الزامی است'],
    unique: true,
    match: [/^[0-9]{8,14}$/, 'بارکد باید ۸ تا ۱۴ رقم باشد'],
    trim: true
  },
  attributes: {
    type: attributesSchema,
    required: [true, 'ویژگی‌ها الزامی است']
  },
  price: {
    type: priceSchema,
    required: [true, 'قیمت الزامی است']
  },
  weight_gram: {
    type: Number,
    min: [0, 'وزن نمی‌تواند منفی باشد']
  },
  dimensions_cm: dimensionsSchema,
  images: [{
    type: String,
    trim: true
  }],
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

// Only add indexes that are not already defined in the schema
productVariantSchema.index({ product_id: 1 });
productVariantSchema.index({ 'attributes.color': 1, 'attributes.size': 1 });

module.exports = mongoose.model('ProductVariant', productVariantSchema); 