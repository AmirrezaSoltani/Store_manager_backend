const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  variant_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProductVariant',
    required: [true, 'شناسه واریانت الزامی است']
  },
  location_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    required: [true, 'شناسه مکان الزامی است']
  },
  on_hand: {
    type: Number,
    required: [true, 'موجودی فیزیکی الزامی است'],
    min: [0, 'موجودی نمی‌تواند منفی باشد'],
    default: 0
  },
  reserved: {
    type: Number,
    min: [0, 'موجودی رزرو شده نمی‌تواند منفی باشد'],
    default: 0
  },
  reorder_point: {
    type: Number,
    min: [0, 'نقطه سفارش مجدد نمی‌تواند منفی باشد']
  },
  reorder_qty: {
    type: Number,
    min: [0, 'مقدار سفارش مجدد نمی‌تواند منفی باشد']
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Unique compound index
inventorySchema.index({ variant_id: 1, location_id: 1 }, { unique: true });

// Virtual for available quantity
inventorySchema.virtual('available').get(function() {
  return this.on_hand - this.reserved;
});

// Ensure virtuals are serialized
inventorySchema.set('toJSON', { virtuals: true });
inventorySchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Inventory', inventorySchema); 