const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const Document = require('../models/Document');
const Page = require('../models/Page');
const Job = require('../models/Job');
const { upload, calculateFileHash } = require('../middleware/upload');
const { authenticate } = require('../middleware/auth');
const { addOCRJob } = require('../services/queueService');
const { getPDFMetadata } = require('../services/pdfService');
const logger = require('../utils/logger');
const path = require('path');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * Upload document
 */
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      // Check if it's a multer error
      if (req.fileValidationError) {
        return res.status(400).json({ message: req.fileValidationError });
      }
      if (req.fileSizeError) {
        return res.status(400).json({ message: 'File too large. Maximum size is 50MB.' });
      }
      return res.status(400).json({ message: 'No file uploaded. Please select a file.' });
    }

    const { title, tags, language: ocrLanguage = 'eng' } = req.body;

    // Calculate file hash for duplicate detection
    let fileHash;
    try {
      fileHash = await calculateFileHash(req.file.path);
    } catch (hashError) {
      logger.error('File hash calculation error:', hashError);
      // Delete uploaded file
      const fs = require('fs').promises;
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(500).json({ message: 'Failed to process file', error: 'File hash calculation failed' });
    }

    // Check for duplicates
    const existingDoc = await Document.findOne({ fileHash });
    if (existingDoc) {
      // Delete uploaded file
      const fs = require('fs').promises;
      await fs.unlink(req.file.path).catch(() => {});

      return res.status(409).json({
        message: 'Duplicate file detected',
        document: existingDoc
      });
    }

    // Determine file type
    const fileType = req.file.mimetype === 'application/pdf' ? 'pdf' : 'image';

    // Get page count for PDFs
    let totalPages = 1;
    let metadata = {};
    if (fileType === 'pdf') {
      try {
        const pdfMetadata = await getPDFMetadata(req.file.path);
        totalPages = pdfMetadata.pageCount || 1;
        metadata = pdfMetadata;
      } catch (pdfError) {
        logger.warn('PDF metadata extraction failed, using default:', pdfError.message);
        // Continue with default values - OCR will still work
        totalPages = 1;
        metadata = {};
      }
    }

    // Create document
    const document = new Document({
      title: title || req.file.originalname,
      originalFilename: req.file.originalname,
      fileType,
      mimeType: req.file.mimetype,
      fileHash,
      fileSize: req.file.size,
      filePath: req.file.path,
      uploader: req.user._id,
      tags: tags ? tags.split(',').map(t => t.trim()) : [],
      totalPages,
      ocrLanguage,
      metadata,
      status: 'uploaded'
    });

    await document.save();

    // Update user document count
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { documentsCount: 1 }
    });

    // Create OCR job
    const job = new Job({
      documentId: document._id,
      jobType: 'ocr',
      status: 'queued',
      totalPages,
      language: ocrLanguage
    });
    await job.save();

    // Add to queue
    try {
      await addOCRJob(document._id, {
        language: ocrLanguage,
        priority: 0
      });
    } catch (queueError) {
      logger.warn('Queue not available, processing will be handled differently:', queueError);
    }

    // Emit upload success
    const io = req.app.get('io');
    if (io) {
      io.emit(`document:${document._id}:uploaded`, {
        documentId: document._id,
        status: 'uploaded'
      });
    }

    logger.info(`Document uploaded: ${document._id} by ${req.user.username}`);

    res.status(201).json({
      document,
      job: {
        id: job._id,
        status: job.status
      }
    });
  } catch (error) {
    logger.error('Upload error:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      code: error.code,
      user: req.user?.username,
      file: req.file?.originalname
    });
    
    // Clean up uploaded file if it exists
    if (req.file && req.file.path) {
      const fs = require('fs').promises;
      await fs.unlink(req.file.path).catch(() => {});
    }
    
    // Provide more specific error messages
    let errorMessage = 'Upload failed';
    if (error.name === 'ValidationError') {
      errorMessage = 'Validation error: ' + error.message;
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    res.status(500).json({ 
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      details: process.env.NODE_ENV === 'development' ? {
        name: error.name,
        code: error.code
      } : undefined
    });
  }
});

// Error handling for multer (must be after routes)
router.use((error, req, res, next) => {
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
});

/**
 * Get all documents
 */
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      fileType,
      tag,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = { uploader: req.user._id };

    if (status) query.status = status;
    if (fileType) query.fileType = fileType;
    if (tag) query.tags = tag;

    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const documents = await Document.find(query)
      .sort(sort)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .select('-filePath');

    const total = await Document.countDocuments(query);

    res.json({
      documents,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Get documents error:', error);
    res.status(500).json({ message: 'Failed to fetch documents' });
  }
});

/**
 * Get document by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      uploader: req.user._id
    }).populate('uploader', 'username email');

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Get pages
    const pages = await Page.find({ documentId: document._id })
      .sort({ pageNumber: 1 })
      .select('-wordConfidences');

    res.json({
      document,
      pages
    });
  } catch (error) {
    logger.error('Get document error:', error);
    res.status(500).json({ message: 'Failed to fetch document' });
  }
});

/**
 * Update document
 */
router.put('/:id', [
  body('title').optional().trim().isLength({ min: 1 }),
  body('tags').optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const document = await Document.findOne({
      _id: req.params.id,
      uploader: req.user._id
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (req.body.title) document.title = req.body.title;
    if (req.body.tags) {
      document.tags = typeof req.body.tags === 'string'
        ? req.body.tags.split(',').map(t => t.trim())
        : req.body.tags;
    }

    await document.save();

    res.json({ document });
  } catch (error) {
    logger.error('Update document error:', error);
    res.status(500).json({ message: 'Failed to update document' });
  }
});

/**
 * Delete document
 */
router.delete('/:id', async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      uploader: req.user._id
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Delete file
    const fs = require('fs').promises;
    await fs.unlink(document.filePath).catch(() => {});

    // Delete pages
    await Page.deleteMany({ documentId: document._id });

    // Delete jobs
    await Job.deleteMany({ documentId: document._id });

    // Delete document
    await document.deleteOne();

    // Update user document count
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { documentsCount: -1 }
    });

    logger.info(`Document deleted: ${req.params.id}`);

    res.json({ message: 'Document deleted' });
  } catch (error) {
    logger.error('Delete document error:', error);
    res.status(500).json({ message: 'Failed to delete document' });
  }
});

/**
 * Re-OCR a page
 */
router.post('/:id/pages/:pageNumber/re-ocr', [
  body('language').optional().isString(),
  body('ocrParams').optional().isObject(),
  body('preprocessing').optional().isObject()
], async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      uploader: req.user._id
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const pageNumber = parseInt(req.params.pageNumber);
    const page = await Page.findOne({
      documentId: document._id,
      pageNumber
    });

    if (!page) {
      return res.status(404).json({ message: 'Page not found' });
    }

    // Create re-OCR job
    const job = new Job({
      documentId: document._id,
      jobType: 're-ocr',
      status: 'queued',
      totalPages: 1,
      currentPage: pageNumber,
      language: req.body.language || document.ocrLanguage || 'eng',
      ocrParams: req.body.ocrParams,
      priority: 1 // Higher priority for re-OCR
    });
    await job.save();

    // Add to queue (simplified - would need special handling for single page)
    try {
      await addOCRJob(document._id, {
        language: req.body.language || document.ocrLanguage || 'eng',
        ocrParams: req.body.ocrParams,
        preprocessing: req.body.preprocessing,
        pageNumber,
        priority: 1
      });
    } catch (queueError) {
      logger.warn('Queue not available:', queueError);
    }

    res.json({
      message: 'Re-OCR job queued',
      job: {
        id: job._id,
        status: job.status
      }
    });
  } catch (error) {
    logger.error('Re-OCR error:', error);
    res.status(500).json({ message: 'Failed to queue re-OCR' });
  }
});

/**
 * Update page text (manual correction)
 */
router.put('/:id/pages/:pageNumber/text', [
  body('text').notEmpty().withMessage('Text is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const document = await Document.findOne({
      _id: req.params.id,
      uploader: req.user._id
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const pageNumber = parseInt(req.params.pageNumber);
    const page = await Page.findOne({
      documentId: document._id,
      pageNumber
    });

    if (!page) {
      return res.status(404).json({ message: 'Page not found' });
    }

    page.text = req.body.text;
    page.correctedText = req.body.text;
    page.manuallyCorrected = true;
    page.needsReview = false;
    await page.save();

    res.json({ page });
  } catch (error) {
    logger.error('Update page text error:', error);
    res.status(500).json({ message: 'Failed to update page text' });
  }
});

module.exports = router;

