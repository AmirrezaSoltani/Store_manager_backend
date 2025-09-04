// MongoDB Authentication Setup Script
// Run this script to create a user for the barcode_scanner database
// Execute: node setup-mongo-auth.js

const { MongoClient } = require('mongodb');

async function setupMongoAuth() {
  const client = new MongoClient('mongodb://localhost:27017', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });

  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');

    const adminDb = client.db('admin');
    
    // Check if user already exists
    const existingUser = await adminDb.collection('system.users').findOne({
      user: 'admin'
    });

    if (existingUser) {
      console.log('✅ User "admin" already exists');
      return;
    }

    // Create admin user
    await adminDb.createUser({
      user: 'admin',
      pwd: 'password123',
      roles: [
        { role: 'readWrite', db: 'barcode_scanner' },
        { role: 'dbAdmin', db: 'barcode_scanner' }
      ]
    });

    console.log('✅ User "admin" created successfully');
    console.log('📝 Username: admin');
    console.log('🔑 Password: password123');
    console.log('🎯 Database: barcode_scanner');
    console.log('🔐 Roles: readWrite, dbAdmin');

  } catch (error) {
    console.error('❌ Error setting up MongoDB authentication:', error.message);
    
    if (error.message.includes('not authorized')) {
      console.error('💡 MongoDB authentication is enabled but no admin user exists');
      console.error('💡 You need to connect without authentication first to create a user');
      console.error('💡 Try: mongosh --noauth');
    }
  } finally {
    await client.close();
  }
}

setupMongoAuth(); 