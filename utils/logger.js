const fs = require('fs');
const path = require('path');

// ایجاد پوشه logs اگر وجود ندارد
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

// تنظیمات لاگر
const logLevels = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

class Logger {
  constructor() {
    this.logFile = path.join(logsDir, `app-${new Date().toISOString().split('T')[0]}.log`);
    this.errorFile = path.join(logsDir, `error-${new Date().toISOString().split('T')[0]}.log`);
  }

  // نوشتن لاگ در فایل
  writeToFile(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      data,
      pid: process.pid
    };

    const logString = JSON.stringify(logEntry) + '\n';
    
    // نوشتن در فایل اصلی
    fs.appendFileSync(this.logFile, logString);
    
    // نوشتن خطاها در فایل جداگانه
    if (level === 'ERROR') {
      fs.appendFileSync(this.errorFile, logString);
    }
  }

  // لاگ خطا
  error(message, data = null) {
    const logData = {
      message,
      data,
      stack: new Error().stack
    };
    
    this.writeToFile('ERROR', message, logData);
    console.error(`❌ [ERROR] ${message}`, data || '');
  }

  // لاگ هشدار
  warn(message, data = null) {
    this.writeToFile('WARN', message, data);
    console.warn(`⚠️ [WARN] ${message}`, data || '');
  }

  // لاگ اطلاعات
  info(message, data = null) {
    this.writeToFile('INFO', message, data);
    console.info(`ℹ️ [INFO] ${message}`, data || '');
  }

  // لاگ دیباگ
  debug(message, data = null) {
    this.writeToFile('DEBUG', message, data);
    console.log(`🔍 [DEBUG] ${message}`, data || '');
  }

  // لاگ درخواست HTTP
  http(req, res, responseTime) {
    const logData = {
      method: req.method,
      url: req.url,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      timestamp: new Date().toISOString()
    };

    this.info(`HTTP ${req.method} ${req.url} - ${res.statusCode} (${responseTime}ms)`, logData);
  }

  // لاگ عملیات دیتابیس
  database(operation, collection, query = null, result = null, duration = null) {
    const logData = {
      operation,
      collection,
      query,
      result: result ? (Array.isArray(result) ? `${result.length} documents` : '1 document') : null,
      duration: duration ? `${duration}ms` : null
    };

    this.info(`DB ${operation} on ${collection}`, logData);
  }

  // لاگ عملیات بارکد
  barcode(operation, barcode, result = null, error = null) {
    const logData = {
      operation,
      barcode,
      result: result ? 'success' : null,
      error: error ? error.message : null,
      timestamp: new Date().toISOString()
    };

    if (error) {
      this.error(`Barcode ${operation} failed for ${barcode}`, logData);
    } else {
      this.info(`Barcode ${operation} successful for ${barcode}`, logData);
    }
  }

  // لاگ عملیات محصول
  product(operation, productId = null, data = null, result = null) {
    const logData = {
      operation,
      productId,
      data: data ? Object.keys(data) : null,
      result: result ? 'success' : null,
      timestamp: new Date().toISOString()
    };

    this.info(`Product ${operation}`, logData);
  }

  // لاگ عملکرد سیستم
  performance(operation, duration, details = null) {
    const logData = {
      operation,
      duration: `${duration}ms`,
      details,
      timestamp: new Date().toISOString()
    };

    if (duration > 1000) {
      this.warn(`Slow operation: ${operation} took ${duration}ms`, logData);
    } else {
      this.debug(`Performance: ${operation} took ${duration}ms`, logData);
    }
  }
}

// ایجاد نمونه سراسری
const logger = new Logger();

module.exports = logger; 