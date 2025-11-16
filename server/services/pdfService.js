const pdfParse = require('pdf-parse');
const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const logger = require('../utils/logger');

// Try to use pdfjs-dist for cross-platform PDF rendering
let pdfjs = null;
try {
  pdfjs = require('pdfjs-dist/legacy/build/pdf.js');
} catch (e) {
  // pdfjs-dist not available, will use fallback methods
}

/**
 * Extract text from PDF (if available)
 */
async function extractPDFText(pdfPath) {
  try {
    const dataBuffer = await fs.readFile(pdfPath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  } catch (error) {
    logger.warn('PDF text extraction failed, will use OCR:', error.message);
    return null;
  }
}

/**
 * Convert PDF pages to images using pdf-poppler or pdftoppm
 */
async function pdfToImages(pdfPath, outputDir, options = {}) {
  // Lower DPI for faster processing (200 is still good quality, much faster than 300)
  const { dpi = 200, format = 'png' } = options;
  
  try {
    // Check if pdftoppm is available (poppler-utils)
    try {
      await execPromise('pdftoppm -v');
    } catch {
      throw new Error('pdftoppm not found. Please install poppler-utils.');
    }

    // Convert PDF to images
    const outputPattern = path.join(outputDir, 'page-%03d');
    const command = `pdftoppm -${format} -r ${dpi} "${pdfPath}" "${outputPattern}"`;
    
    await execPromise(command);
    
    // Get list of generated images
    const files = await fs.readdir(outputDir);
    const imageFiles = files
      .filter(file => file.startsWith('page-') && (file.endsWith('.png') || file.endsWith('.jpg')))
      .sort()
      .map(file => path.join(outputDir, file));

    // Get page count
    const pageCount = imageFiles.length;

    logger.info(`Converted PDF to ${pageCount} images`);

    return {
      images: imageFiles,
      pageCount
    };
  } catch (error) {
    logger.error('PDF to images conversion error:', error);
    
    // Fallback: try using pdf-poppler if available
    try {
      const pdfPoppler = require('pdf-poppler');
      const opts = {
        format: format,
        out_dir: outputDir,
        out_prefix: 'page',
        page: null // all pages
      };

      const result = await pdfPoppler.convert(pdfPath, opts);
      const imageFiles = result.map((file, index) => ({
        path: file,
        pageNumber: index + 1
      }));

      return {
        images: imageFiles.map(f => f.path),
        pageCount: imageFiles.length
      };
    } catch (fallbackError) {
      logger.error('PDF conversion fallback also failed:', fallbackError);
      
      // Final fallback: Use pdfjs-dist if available (pure JavaScript, works on Windows)
      if (pdfjs) {
        try {
          logger.info('Attempting PDF conversion using pdfjs-dist...');
          return await pdfToImagesWithPDFJS(pdfPath, outputDir, options);
        } catch (pdfjsError) {
          logger.error('PDF.js conversion also failed:', pdfjsError);
        }
      }
      
      throw new Error('PDF to image conversion failed. Please install poppler-utils for Windows (https://github.com/oschwartz10612/poppler-windows/releases/) or use image files instead of PDFs.');
    }
  }
}

/**
 * Convert PDF to images using pdfjs-dist (pure JavaScript, works on Windows)
 */
async function pdfToImagesWithPDFJS(pdfPath, outputDir, options = {}) {
  const { dpi = 200 } = options; // Lower DPI for faster processing
  const scale = dpi / 72; // pdfjs uses 72 DPI base
  
  try {
    const dataBuffer = await fs.readFile(pdfPath);
    const loadingTask = pdfjs.getDocument({ data: dataBuffer });
    const pdf = await loadingTask.promise;
    const pageCount = pdf.numPages;
    
    const images = [];
    
    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale });
      
      // Create canvas
      const canvas = require('canvas').createCanvas(viewport.width, viewport.height);
      const context = canvas.getContext('2d');
      
      // Render page to canvas
      const renderContext = {
        canvasContext: context,
        viewport: viewport
      };
      
      await page.render(renderContext).promise;
      
      // Save as PNG
      const outputPath = path.join(outputDir, `page-${String(pageNum).padStart(3, '0')}.png`);
      const buffer = canvas.toBuffer('image/png');
      await fs.writeFile(outputPath, buffer);
      
      images.push(outputPath);
    }
    
    logger.info(`Converted PDF to ${pageCount} images using pdfjs-dist`);
    
    return {
      images,
      pageCount
    };
  } catch (error) {
    logger.error('pdfjs-dist conversion failed:', error);
    throw error;
  }
}

/**
 * Get PDF metadata
 */
async function getPDFMetadata(pdfPath) {
  try {
    const dataBuffer = await fs.readFile(pdfPath);
    const data = await pdfParse(dataBuffer);
    
    return {
      pageCount: data.numpages || 1, // Default to 1 if not found
      title: data.info?.Title || null,
      author: data.info?.Author || null,
      creator: data.info?.Creator || null,
      producer: data.info?.Producer || null,
      creationDate: data.info?.CreationDate || null,
      modificationDate: data.info?.ModDate || null
    };
  } catch (error) {
    logger.warn('PDF metadata extraction error (will continue with defaults):', error.message);
    // Return default values - don't fail the upload
    return {
      pageCount: 1, // Default to 1 page
      title: null,
      author: null,
      creator: null,
      producer: null,
      creationDate: null,
      modificationDate: null
    };
  }
}

module.exports = {
  extractPDFText,
  pdfToImages,
  getPDFMetadata
};

