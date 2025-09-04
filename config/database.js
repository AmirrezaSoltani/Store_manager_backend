const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // MongoDB connection string - temporarily without authentication
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/barcode_scanner';
    
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    
    console.log(`MongoDB متصل شد: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error('خطا در اتصال به MongoDB:', error.message);
    
    // If authentication fails, try to provide helpful error message
    if (error.message.includes('authentication failed') || error.message.includes('Command find requires authentication')) {
      console.error('🔐 خطای احراز هویت MongoDB:');
      console.error('   - MongoDB با احراز هویت فعال است');
      console.error('   - در حال تلاش برای اتصال بدون احراز هویت...');
      console.error('   - لطفاً MongoDB را بدون احراز هویت راه‌اندازی کنید');
    }
    
    process.exit(1);
  }
};

module.exports = connectDB; 