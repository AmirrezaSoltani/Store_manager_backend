const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'نام دسته‌بندی الزامی است'],
    trim: true
  },
  slug: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  parent_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null
  },
  path: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  is_active: {
    type: Boolean,
    default: true
  },
  attributes_schema: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Create slug from name if not provided
categorySchema.pre('save', function(next) {
  if (!this.slug && this.name) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }
  next();
});

// Update path when parent changes
categorySchema.pre('save', async function(next) {
  if (this.isModified('parent_id')) {
    if (this.parent_id) {
      const parent = await this.constructor.findById(this.parent_id);
      if (parent) {
        this.path = [...parent.path, parent._id];
      }
    } else {
      this.path = [];
    }
  }
  next();
});

module.exports = mongoose.model('Category', categorySchema); 