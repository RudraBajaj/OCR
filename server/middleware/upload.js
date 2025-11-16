const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');
const logger = require('../utils/logger');

// Ensure upload directories exist
const uploadDir = path.join(process.env.TEMP_DIR || './temp', 'uploads');
const ensureUploadDir = async () => {
  try {
    await fs.mkdir(uploadDir, { recursive: true });
  } catch (error) {
    logger.error('Failed to create upload directory:', error);
  }
};

ensureUploadDir();

// Configure storage
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    await ensureUploadDir();
    cb(null, uploadDir);
  },
  filename: async (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/tiff',
    'image/bmp'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF and images are allowed.'));
  }
};

// Create upload middleware
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.UPLOAD_MAX_SIZE) || 50 * 1024 * 1024 // 50MB default
  }
});

// Error handling middleware for multer
const handleMulterError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        message: 'File too large. Maximum size is ' + (parseInt(process.env.UPLOAD_MAX_SIZE) || 50 * 1024 * 1024) / (1024 * 1024) + 'MB.' 
      });
    }
    return res.status(400).json({ message: 'File upload error: ' + error.message });
  }
  if (error) {
    return res.status(400).json({ message: error.message || 'File upload failed' });
  }
  next();
};

/**
 * Calculate file hash for duplicate detection
 */
async function calculateFileHash(filePath) {
  const crypto = require('crypto');
  const fs = require('fs');
  const hash = crypto.createHash('sha256');
  const fileBuffer = await fs.promises.readFile(filePath);
  hash.update(fileBuffer);
  return hash.digest('hex');
}

module.exports = {
  upload,
  calculateFileHash,
  uploadDir,
  handleMulterError
};

