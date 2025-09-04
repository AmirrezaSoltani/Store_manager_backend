const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const Brand = require('./models/Brand');
const Category = require('./models/Category');
const Product = require('./models/Product');
const ProductVariant = require('./models/ProductVariant');
const Location = require('./models/Location');
const Inventory = require('./models/Inventory');

// Database connection
const connectDB = require('./config/database');

async function addSampleData() {
  try {
    // Connect to database
    await connectDB();
    console.log('متصل به دیتابیس...');

    // Clear existing data
    await Brand.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await ProductVariant.deleteMany({});
    await Location.deleteMany({});
    await Inventory.deleteMany({});
    console.log('داده‌های قبلی پاک شدند...');

    // Create brand
    const brand = await Brand.create({
      name: 'Nike',
      slug: 'nike',
      country: 'US',
      website: 'https://www.nike.com'
    });
    console.log('برند Nike ایجاد شد');

    // Create category
    const category = await Category.create({
      name: 'کفش ورزشی',
      slug: 'sports-shoes',
      parent_id: null,
      path: [],
      is_active: true
    });
    console.log('دسته‌بندی کفش ورزشی ایجاد شد');

    // Create product
    const product = await Product.create({
      name: 'Nike Air Max 270',
      slug: 'nike-air-max-270',
      description: 'کفش ورزشی راحت و سبک',
      brand_id: brand._id,
      category_id: category._id,
      model_code: 'AH8050',
      gender: 'unisex',
      season: 'AllSeason',
      materials: [
        { name: 'Mesh', percent: 60 },
        { name: 'Synthetic', percent: 40 }
      ],
      care: ['Wipe with damp cloth'],
      tags: ['sports', 'running', 'comfortable'],
      status: 'active'
    });
    console.log('محصول Nike Air Max 270 ایجاد شد');

    // Create product variant with the scanned barcode
    const variant = await ProductVariant.create({
      product_id: product._id,
      sku: 'NIKE-AM270-BLK-42',
      barcode: '6261422503157', // This is the barcode that was scanned
      attributes: {
        color: 'Black',
        color_code: '#000000',
        size: '42',
        size_system: 'EU',
        fit: 'Regular'
      },
      price: {
        currency: 'IRR',
        list: 3500000,
        sale: null
      },
      weight_gram: 350,
      dimensions_cm: {
        length: 30,
        width: 12,
        height: 8
      },
      status: 'active'
    });
    console.log('واریانت محصول با بارکد 6261422503157 ایجاد شد');

    // Create location
    const location = await Location.create({
      name: 'انبار مرکزی تهران',
      code: 'THR-01',
      type: 'warehouse',
      address: 'تهران، خیابان ولیعصر',
      city: 'تهران',
      country: 'ایران',
      phone: '+98-21-12345678',
      is_active: true
    });
    console.log('مکان انبار ایجاد شد');

    // Create inventory
    await Inventory.create({
      variant_id: variant._id,
      location_id: location._id,
      on_hand: 25,
      reserved: 3,
      reorder_point: 5,
      reorder_qty: 20
    });
    console.log('موجودی انبار ایجاد شد');

    // Add another variant for testing
    const variant2 = await ProductVariant.create({
      product_id: product._id,
      sku: 'NIKE-AM270-WHT-41',
      barcode: '1234567890123',
      attributes: {
        color: 'White',
        color_code: '#FFFFFF',
        size: '41',
        size_system: 'EU',
        fit: 'Regular'
      },
      price: {
        currency: 'IRR',
        list: 3500000,
        sale: null
      },
      status: 'active'
    });

    await Inventory.create({
      variant_id: variant2._id,
      location_id: location._id,
      on_hand: 15,
      reserved: 1,
      reorder_point: 5,
      reorder_qty: 20
    });

    console.log('واریانت دوم نیز ایجاد شد');
    console.log('✅ تمام داده‌های نمونه با موفقیت اضافه شدند!');
    console.log('🔍 حالا می‌توانید بارکد 6261422503157 را اسکن کنید');

    process.exit(0);
  } catch (error) {
    console.error('خطا در ایجاد داده‌های نمونه:', error);
    process.exit(1);
  }
}

addSampleData(); 