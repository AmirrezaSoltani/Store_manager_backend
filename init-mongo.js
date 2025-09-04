// MongoDB Initialization Script
// اجرا در mongosh: load("init-mongo.js")

print("شروع ایجاد کلکشن‌ها و ایندکس‌ها...");

// ایجاد کلکشن brands
db.createCollection("brands", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name"],
      properties: {
        _id: { bsonType: "objectId" },
        name: { bsonType: "string", description: "Brand display name" },
        slug: { bsonType: "string" },
        country: { bsonType: "string" },
        website: { bsonType: "string" }
      }
    }
  }
});

// ایجاد کلکشن categories
db.createCollection("categories", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name"],
      properties: {
        _id: { bsonType: "objectId" },
        name: { bsonType: "string" },
        slug: { bsonType: "string" },
        parent_id: { bsonType: ["objectId", "null"] },
        path: {
          bsonType: "array",
          items: { bsonType: "objectId" },
          description: "ancestors ids from root to this node"
        },
        is_active: { bsonType: "bool" },
        attributes_schema: {
          bsonType: "object",
          description: "optional dynamic attr hints per category"
        }
      }
    }
  }
});

// ایجاد کلکشن products
db.createCollection("products", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "category_id", "brand_id"],
      properties: {
        _id: { bsonType: "objectId" },
        name: { bsonType: "string" },
        slug: { bsonType: "string" },
        description: { bsonType: "string" },
        brand_id: { bsonType: "objectId" },
        category_id: { bsonType: "objectId" },
        model_code: { bsonType: "string" },
        gender: { enum: ["men", "women", "unisex", "boys", "girls", "baby"] },
        season: { enum: ["SS", "FW", "AllSeason"] },
        collection: { bsonType: "string" },
        materials: {
          bsonType: "array",
          items: {
            bsonType: "object",
            required: ["name", "percent"],
            properties: {
              name: { bsonType: "string" },
              percent: { bsonType: "int", minimum: 0, maximum: 100 }
            }
          }
        },
        care: { bsonType: "array", items: { bsonType: "string" } },
        images: { bsonType: "array", items: { bsonType: "string" } },
        tags: { bsonType: "array", items: { bsonType: "string" } },
        master_barcode: {
          bsonType: ["string", "null"],
          description: "Optional GS1/EAN for parent",
          pattern: "^[0-9]{8,14}$"
        },
        status: { enum: ["active", "inactive", "archived"] },
        metadata: { bsonType: "object" }
      }
    }
  }
});

// ایجاد کلکشن product_variants
db.createCollection("product_variants", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["product_id", "sku", "barcode", "attributes"],
      properties: {
        _id: { bsonType: "objectId" },
        product_id: { bsonType: "objectId" },
        sku: { bsonType: "string", description: "internal stock keeping unit" },
        barcode: {
          bsonType: "string",
          pattern: "^[0-9]{8,14}$",
          description: "GS1/UPC/EAN; unique per variant"
        },
        attributes: {
          bsonType: "object",
          required: ["color", "size"],
          properties: {
            color: { bsonType: "string" },
            color_code: { bsonType: "string" },
            size: { bsonType: "string" },
            size_system: {
              enum: [
                "INT", "EU", "US", "UK", "BRA", "AGE", "WAIST_IN", "OTHER"
              ]
            },
            fit: { bsonType: "string" }
          }
        },
        price: {
          bsonType: "object",
          required: ["currency", "list"],
          properties: {
            currency: { bsonType: "string" },
            list: { bsonType: "double", minimum: 0 },
            sale: { bsonType: ["double", "null"], minimum: 0 },
            valid_from: { bsonType: ["date", "null"] },
            valid_to: { bsonType: ["date", "null"] }
          }
        },
        weight_gram: { bsonType: ["int", "null"] },
        dimensions_cm: {
          bsonType: ["object", "null"],
          properties: {
            length: { bsonType: "double" },
            width: { bsonType: "double" },
            height: { bsonType: "double" }
          }
        },
        images: { bsonType: "array", items: { bsonType: "string" } },
        status: { enum: ["active", "inactive", "archived"] },
        metadata: { bsonType: "object" }
      }
    }
  }
});

// ایجاد کلکشن locations
db.createCollection("locations", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "type"],
      properties: {
        _id: { bsonType: "objectId" },
        name: { bsonType: "string" },
        code: { bsonType: "string" },
        type: { enum: ["store", "warehouse"] },
        address: { bsonType: "string" },
        city: { bsonType: "string" },
        country: { bsonType: "string" },
        phone: { bsonType: "string" },
        is_active: { bsonType: "bool" }
      }
    }
  }
});

// ایجاد کلکشن inventory
db.createCollection("inventory", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["variant_id", "location_id", "on_hand"],
      properties: {
        _id: { bsonType: "objectId" },
        variant_id: { bsonType: "objectId" },
        location_id: { bsonType: "objectId" },
        on_hand: { bsonType: "int", minimum: 0 },
        reserved: { bsonType: "int", minimum: 0 },
        reorder_point: { bsonType: ["int", "null"], minimum: 0 },
        reorder_qty: { bsonType: ["int", "null"], minimum: 0 },
        metadata: { bsonType: "object" }
      }
    }
  }
});

print("کلکشن‌ها ایجاد شدند. حالا ایندکس‌ها ایجاد می‌شوند...");

// ایندکس‌های brands
db.brands.createIndex({ name: 1 }, { unique: true, sparse: true });
db.brands.createIndex({ slug: 1 }, { unique: true, sparse: true });

// ایندکس‌های categories
db.categories.createIndex({ slug: 1 }, { unique: true, sparse: true });
db.categories.createIndex({ path: 1 });
db.categories.createIndex({ parent_id: 1 });

// ایندکس‌های products
db.products.createIndex({ brand_id: 1, category_id: 1 });
db.products.createIndex({ name: "text", description: "text", tags: 1 });
db.products.createIndex({ slug: 1 }, { unique: true, sparse: true });
db.products.createIndex({ model_code: 1 });
db.products.createIndex({ status: 1 });

// ایندکس‌های product_variants (خیلی مهم)
db.product_variants.createIndex({ barcode: 1 }, { unique: true });
db.product_variants.createIndex({ sku: 1 }, { unique: true });
db.product_variants.createIndex({ product_id: 1 });
db.product_variants.createIndex({ "attributes.color": 1, "attributes.size": 1 });
db.product_variants.createIndex({ status: 1 });

// ایندکس‌های locations
db.locations.createIndex({ code: 1 }, { unique: true, sparse: true });
db.locations.createIndex({ type: 1 });
db.locations.createIndex({ is_active: 1 });

// ایندکس‌های inventory
db.inventory.createIndex({ variant_id: 1, location_id: 1 }, { unique: true });
db.inventory.createIndex({ location_id: 1 });
db.inventory.createIndex({ on_hand: 1 });

print("تمام ایندکس‌ها ایجاد شدند!");

// ایجاد داده‌های نمونه
print("ایجاد داده‌های نمونه...");

// برند نمونه
const brandId = db.brands.insertOne({
  name: "Calvin Klein",
  slug: "calvin-klein",
  country: "US",
  website: "https://www.calvinklein.com"
}).insertedId;

// دسته‌بندی نمونه
const categoryId = db.categories.insertOne({
  name: "لباس زیر زنانه",
  slug: "lingerie-women",
  parent_id: null,
  path: [],
  is_active: true
}).insertedId;

// محصول نمونه
const productId = db.products.insertOne({
  name: "CK Lightly Lined Bra",
  slug: "ck-lightly-lined-bra",
  description: "Light support, everyday comfort.",
  brand_id: brandId,
  category_id: categoryId,
  model_code: "QF0001",
  gender: "women",
  season: "AllSeason",
  materials: [
    { name: "Polyamide", percent: 72 },
    { name: "Elastane", percent: 28 }
  ],
  care: ["Hand wash", "Do not tumble dry"],
  tags: ["lingerie", "bra", "daily"],
  status: "active"
}).insertedId;

// واریانت نمونه
const variantId = db.product_variants.insertOne({
  product_id: productId,
  sku: "CK-QF0001-BLK-75B",
  barcode: "8712345678901",
  attributes: {
    color: "Black",
    color_code: "#000000",
    size: "75B",
    size_system: "BRA",
    fit: "Regular"
  },
  price: {
    currency: "IRR",
    list: 2500000,
    sale: null
  },
  status: "active"
}).insertedId;

// مکان نمونه
const locationId = db.locations.insertOne({
  name: "انبار مرکزی تهران",
  code: "THR-01",
  type: "warehouse",
  address: "تهران، خیابان ولیعصر",
  city: "تهران",
  country: "ایران",
  phone: "+98-21-12345678",
  is_active: true
}).insertedId;

// موجودی نمونه
db.inventory.insertOne({
  variant_id: variantId,
  location_id: locationId,
  on_hand: 50,
  reserved: 5,
  reorder_point: 10,
  reorder_qty: 30
});

print("داده‌های نمونه ایجاد شدند!");
print("سیستم آماده استفاده است!"); 