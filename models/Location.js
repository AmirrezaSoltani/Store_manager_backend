const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'نام مکان الزامی است'],
    trim: true
  },
  code: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  type: {
    type: String,
    enum: {
      values: ['store', 'warehouse'],
      message: 'نوع مکان باید یکی از مقادیر معتبر باشد'
    },
    required: [true, 'نوع مکان الزامی است']
  },
  address: {
    type: String,
    trim: true
  },
  city: {
    type: String,
    trim: true
  },
  country: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  is_active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Create code from name if not provided
locationSchema.pre('save', function(next) {
  if (!this.code && this.name) {
    this.code = this.name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .substring(0, 6) + '-' + 
      Math.random().toString(36).substring(2, 4).toUpperCase();
  }
  next();
});

module.exports = mongoose.model('Location', locationSchema); 