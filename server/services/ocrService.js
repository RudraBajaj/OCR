const { createWorker } = require('tesseract.js');
const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');
const { preprocessImageBuffer } = require('./imagePreprocessing');

// Worker pool for concurrent OCR processing
const workers = new Map();
const MAX_WORKERS = parseInt(process.env.OCR_MAX_WORKERS) || 2;
const CONCURRENT_JOBS = parseInt(process.env.OCR_CONCURRENT_JOBS) || 3;

/**
 * Get or create a worker for a specific language
 * Tesseract.js v5: Workers come pre-loaded and pre-initialized
 */
async function getWorker(language = 'eng') {
  const workerKey = language;
  
  if (!workers.has(workerKey)) {
    if (workers.size >= MAX_WORKERS) {
      // Wait for a worker to become available
      await new Promise(resolve => setTimeout(resolve, 1000));
      return getWorker(language);
    }

    try {
      // Tesseract.js v5: Direct language specification - workers are pre-loaded
      logger.info(`Creating OCR worker for language: ${language}...`);
      const workerStart = Date.now();
      
      // Add timeout for worker creation (2 minutes max)
      const workerPromise = createWorker(language, 1, {
        logger: (info) => {
          if (info.status === 'recognizing text' || info.status === 'loading language') {
            // Log progress more frequently
            if (info.progress % 10 === 0 || info.progress === 100) {
              logger.info(`OCR ${info.status}: ${info.progress || 0}%`);
            }
          } else if (info.status === 'loading tesseract core' || info.status === 'initializing tesseract') {
            logger.info(`OCR: ${info.status}...`);
          }
        }
      });
      
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Worker creation timeout after 2 minutes')), 2 * 60 * 1000)
      );
      
      const worker = await Promise.race([workerPromise, timeoutPromise]);
      
      const workerTime = ((Date.now() - workerStart) / 1000).toFixed(1);
      workers.set(workerKey, worker);
      logger.info(`✓ Created OCR worker for language: ${language} (took ${workerTime}s)`);
    } catch (error) {
      logger.error(`Failed to create worker for language ${language}:`, error.message);
      
      // Fallback: try with English if specified language fails
      if (language !== 'eng') {
        logger.warn(`Falling back to English for language: ${language}`);
        return getWorker('eng');
      }
      
      // If even English fails, throw error with helpful message
      logger.error('Failed to create English OCR worker:', error);
      throw new Error(`OCR initialization failed: ${error.message}. Language data may need to be downloaded. Please check your internet connection and try again.`);
    }
  }

  return workers.get(workerKey);
}

/**
 * Perform OCR on an image
 */
async function performOCR(imagePath, options = {}) {
  const {
    language = 'eng',
    psm = 6, // Page segmentation mode (6 = uniform block of text)
    oem = 3, // OCR Engine mode (3 = default)
    preprocessing = {
      denoise: false, // Disable denoise by default for speed
      binarize: false,
      contrast: 1.1, // Reduced contrast adjustment for speed
      brightness: 1.0
    }
  } = options;

  const startTime = Date.now();
  let processedBuffer;

  try {
    // Preprocess image if options provided
    if (preprocessing && Object.keys(preprocessing).length > 0) {
      const imageBuffer = await fs.readFile(imagePath);
      processedBuffer = await preprocessImageBuffer(imageBuffer, preprocessing);
    } else {
      processedBuffer = await fs.readFile(imagePath);
    }

    let worker;
    try {
      worker = await getWorker(language);
    } catch (workerError) {
      logger.error(`Failed to get worker for language ${language}, trying default:`, workerError);
      // Try with default/English if specified language fails
      worker = await getWorker('eng');
    }
    
    // Set OCR parameters
    try {
      await worker.setParameters({
        tessedit_pageseg_mode: psm,
        tessedit_ocr_engine_mode: oem
      });
    } catch (paramError) {
      logger.warn('Failed to set OCR parameters, using defaults:', paramError.message);
      // Continue with default parameters
    }

    // Perform OCR with timeout protection (max 5 minutes per page)
    logger.info(`Starting OCR on ${path.basename(imagePath)} (${(processedBuffer.length / 1024 / 1024).toFixed(2)}MB)`);
    const ocrStart = Date.now();
    
    const ocrPromise = worker.recognize(processedBuffer);
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('OCR timeout after 5 minutes')), 5 * 60 * 1000)
    );
    
    const { data } = await Promise.race([ocrPromise, timeoutPromise]);
    const ocrTime = Date.now() - ocrStart;
    logger.info(`OCR completed in ${(ocrTime / 1000).toFixed(1)}s, extracted ${data.text.length} characters`);

    const processingTime = Date.now() - startTime;

    // Extract word-level confidences
    const wordConfidences = data.words.map(word => ({
      word: word.text,
      confidence: word.confidence,
      bbox: {
        x0: word.bbox.x0,
        y0: word.bbox.y0,
        x1: word.bbox.x1,
        y1: word.bbox.y1
      }
    }));

    // Calculate average confidence
    const avgConfidence = data.words.length > 0
      ? data.words.reduce((sum, w) => sum + w.confidence, 0) / data.words.length
      : 0;

    return {
      text: data.text || '', // Ensure text is never null/undefined
      rawText: data.text || '', // Ensure rawText is never null/undefined
      confidence: avgConfidence || 0,
      wordConfidences: wordConfidences || [],
      processingTime,
      language,
      ocrParams: { language, psm, oem }
    };
  } catch (error) {
    logger.error('OCR error:', error);
    throw error;
  }
}

/**
 * Perform OCR on multiple images (batch)
 */
async function performBatchOCR(imagePaths, options = {}, progressCallback) {
  const results = [];
  const total = imagePaths.length;

  for (let i = 0; i < imagePaths.length; i++) {
    try {
      const result = await performOCR(imagePaths[i], options);
      results.push({
        pageNumber: i + 1,
        ...result,
        success: true
      });

      if (progressCallback) {
        progressCallback(i + 1, total, result);
      }
    } catch (error) {
      logger.error(`OCR failed for page ${i + 1}:`, error);
      results.push({
        pageNumber: i + 1,
        success: false,
        error: error.message
      });

      if (progressCallback) {
        progressCallback(i + 1, total, null, error);
      }
    }
  }

  return results;
}

/**
 * Cleanup workers
 */
async function cleanupWorkers() {
  for (const [language, worker] of workers.entries()) {
    try {
      await worker.terminate();
      logger.info(`Terminated OCR worker for language: ${language}`);
    } catch (error) {
      logger.error(`Error terminating worker for ${language}:`, error);
    }
  }
  workers.clear();
}

// Graceful shutdown
process.on('SIGINT', async () => {
  await cleanupWorkers();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await cleanupWorkers();
  process.exit(0);
});

module.exports = {
  performOCR,
  performBatchOCR,
  cleanupWorkers
};
