const fs = require('fs').promises;
const path = require('path');
const Document = require('../models/Document');
const Page = require('../models/Page');
const Job = require('../models/Job');
const { performOCR } = require('./ocrService');
const { pdfToImages, getPDFMetadata } = require('./pdfService');
const { generateThumbnail } = require('./imagePreprocessing');
const logger = require('../utils/logger');
const { getRedisClient } = require('../config/redis');

// Get io instance
function getIo() {
  return global.io;
}

/**
 * Process OCR job
 */
async function processOCRJob(job) {
  const { documentId, language: ocrLanguage = 'eng', ocrParams = {}, preprocessing = {} } = job.data;
  const io = getIo();

  try {
    // Update job status (job.id might be a string or ObjectId)
    let dbJob = null;
    if (job.id) {
      try {
        dbJob = await Job.findById(job.id);
      } catch (e) {
        // If job.id is not a valid ObjectId, try finding by documentId
        dbJob = await Job.findOne({ documentId });
      }
    } else {
      // No job.id, find by documentId
      dbJob = await Job.findOne({ documentId });
    }
    
    // If still no job found, create one
    if (!dbJob) {
      dbJob = new Job({
        documentId,
        jobType: 'ocr',
        status: 'queued',
        language: ocrLanguage
      });
      await dbJob.save();
    }

    dbJob.status = 'processing';
    dbJob.startedAt = new Date();
    await dbJob.save();

    // Get document
    const document = await Document.findById(documentId);
    if (!document) {
      throw new Error('Document not found');
    }

    // Update document status
    document.status = 'processing';
    await document.save();

    // Emit progress
    emitProgress(io, documentId, {
      status: 'processing',
      progress: 0,
      message: 'Starting OCR processing...'
    });

    let imagePaths = [];
    let pageCount = 0;

    // Convert PDF to images if needed
    if (document.fileType === 'pdf') {
      // Check PDF size first
      const pdfMetadata = await getPDFMetadata(document.filePath);
      const maxPages = parseInt(process.env.MAX_PDF_PAGES) || 50; // Limit to 50 pages by default
      
      if (pdfMetadata.pageCount > maxPages) {
        throw new Error(`PDF too large (${pdfMetadata.pageCount} pages). Maximum allowed: ${maxPages} pages. Please split the PDF into smaller files or increase MAX_PDF_PAGES in environment variables.`);
      }
      
      const tempDir = path.join(process.env.TEMP_DIR || './temp', `doc-${documentId}`);
      await fs.mkdir(tempDir, { recursive: true });

      // Use lower DPI (200) for faster processing - still good quality for OCR
      const { images, pageCount: pdfPageCount } = await pdfToImages(
        document.filePath,
        tempDir,
        { dpi: 200 } // Reduced from 300 for better performance
      );

      imagePaths = images;
      pageCount = pdfPageCount;
      document.totalPages = pageCount;
      await document.save();
    } else {
      // Single image
      imagePaths = [document.filePath];
      pageCount = 1;
      document.totalPages = 1;
      await document.save();
    }

    // Process pages with parallel processing for better performance
    const pages = [];
    const thumbnailDir = path.join(process.env.TEMP_DIR || './temp', 'thumbnails');
    await fs.mkdir(thumbnailDir, { recursive: true });
    
    // Process pages in parallel (limit concurrency to avoid overwhelming system)
    // Start with 1 for stability, can increase to 2-3 if system can handle it
    const CONCURRENT_PAGES = parseInt(process.env.OCR_CONCURRENT_PAGES) || 1; // Process 1 page at a time for stability
    const sharp = require('sharp');
    
    async function processPage(pageIndex) {
      const pageNumber = pageIndex + 1;
      const imagePath = imagePaths[pageIndex];

      try {
        // Update progress
        const progress = Math.round(((pageIndex + 1) / pageCount) * 100);
        emitProgress(io, documentId, {
          status: 'processing',
          progress,
          currentPage: pageNumber,
          totalPages: pageCount,
          message: `Processing page ${pageNumber}/${pageCount}...`
        });

        // Perform OCR with logging
        logger.info(`Starting OCR for page ${pageNumber}/${pageCount} of document ${documentId}`);
        const ocrResult = await performOCR(imagePath, {
          language: ocrLanguage || document.ocrLanguage || 'eng',
          ...ocrParams,
          preprocessing
        });
        logger.info(`Completed OCR for page ${pageNumber}: ${ocrResult.text.length} characters, ${ocrResult.confidence.toFixed(1)}% confidence`);

        // Get image dimensions and generate thumbnail in parallel
        const thumbnailPath = path.join(thumbnailDir, `${documentId}-${pageNumber}.jpg`);
        const [metadata] = await Promise.all([
          sharp(imagePath).metadata(),
          generateThumbnail(imagePath, thumbnailPath).catch(err => {
            logger.warn(`Thumbnail generation failed for page ${pageNumber}:`, err.message);
            // Continue without thumbnail
          })
        ]);

        // Save page to database (ensure text is never null/undefined)
        const page = new Page({
          documentId,
          pageNumber,
          text: ocrResult.text || '', // Ensure text is never null
          rawText: ocrResult.rawText || ocrResult.text || '', // Ensure rawText is never null
          confidence: ocrResult.confidence || 0,
          wordConfidences: ocrResult.wordConfidences || [],
          ocrLanguage: ocrResult.language || ocrLanguage || 'eng',
          imagePath: document.fileType === 'pdf' ? imagePath : null,
          thumbnailPath,
          dimensions: {
            width: metadata.width,
            height: metadata.height
          },
          processingTime: ocrResult.processingTime,
          ocrParams: ocrResult.ocrParams,
          needsReview: (ocrResult.confidence || 0) < 70 // Flag low confidence pages
        });

        await page.save();
        pages.push(page);

        // Update document processed pages (batch updates periodically)
        if (pageNumber % 5 === 0 || pageNumber === pageCount) {
          document.processedPages = pageNumber;
          await document.save();
        }

        // Cache OCR result (if Redis is available) - async, don't wait
        const redis = getRedisClient();
        if (redis) {
          redis.setEx(
            `ocr:${documentId}:${pageNumber}`,
            3600, // 1 hour cache
            JSON.stringify(ocrResult)
          ).catch(() => {}); // Don't block on cache
        }

        return { success: true, pageNumber };

      } catch (pageError) {
        logger.error(`Error processing page ${pageNumber}:`, pageError);
        
        // Save error page
        const errorPage = new Page({
          documentId,
          pageNumber,
          text: '',
          rawText: '',
          confidence: 0,
          ocrLanguage: ocrLanguage || document.ocrLanguage || 'eng',
          needsReview: true
        });
        await errorPage.save();

        emitProgress(io, documentId, {
          status: 'processing',
          progress: Math.round(((pageIndex + 1) / pageCount) * 100),
          currentPage: pageNumber,
          totalPages: pageCount,
          error: `Page ${pageNumber} failed: ${pageError.message}`
        });

        return { success: false, pageNumber, error: pageError.message };
      }
    }

    // Process pages with controlled concurrency
    for (let i = 0; i < imagePaths.length; i += CONCURRENT_PAGES) {
      const batch = imagePaths.slice(i, i + CONCURRENT_PAGES);
      const batchPromises = batch.map((_, idx) => processPage(i + idx));
      await Promise.all(batchPromises);
    }

    // Final document update
    document.processedPages = pageCount;
    await document.save();

    // Update job and document status
    dbJob.status = 'completed';
    dbJob.completedAt = new Date();
    dbJob.progress = 100;
    await dbJob.save();

    document.status = 'completed';
    document.processedPages = pageCount;
    await document.save();

    // Emit completion
    emitProgress(io, documentId, {
      status: 'completed',
      progress: 100,
      message: 'OCR processing completed',
      pagesProcessed: pages.length
    });

    return {
      success: true,
      pagesProcessed: pages.length,
      totalPages: pageCount
    };

  } catch (error) {
    logger.error(`OCR job ${job.id} error:`, error);

    // Update job status
    const dbJob = await Job.findById(job.id);
    if (dbJob) {
      dbJob.status = 'failed';
      dbJob.error = {
        message: error.message,
        stack: error.stack
      };
      await dbJob.save();
    }

    // Update document status
    const document = await Document.findById(documentId);
    if (document) {
      document.status = 'failed';
      await document.save();
    }

    // Emit error
    emitProgress(io, documentId, {
      status: 'failed',
      error: error.message
    });

    throw error;
  }
}

/**
 * Emit progress via Socket.IO
 */
function emitProgress(io, documentId, data) {
  if (io) {
    io.emit(`document:${documentId}:progress`, data);
    io.emit('job:progress', {
      documentId,
      ...data
    });
  }
}

module.exports = {
  processOCRJob
};


