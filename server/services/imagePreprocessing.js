const sharp = require('sharp');
const logger = require('../utils/logger');

/**
 * Preprocess image for better OCR accuracy
 */
async function preprocessImage(imagePath, options = {}) {
  try {
    const {
      deskew = false,
      denoise = false,
      rotate = false,
      binarize = false,
      contrast = 1.0,
      brightness = 1.0
    } = options;

    let pipeline = sharp(imagePath);

    // Auto-rotate based on EXIF
    if (rotate) {
      pipeline = pipeline.rotate();
    }

    // Apply contrast
    if (contrast !== 1.0) {
      pipeline = pipeline.modulate({
        brightness: brightness,
        saturation: 1.0,
        hue: 0
      });
    }

    // Convert to grayscale for better OCR
    pipeline = pipeline.greyscale();

    // Denoise
    if (denoise) {
      pipeline = pipeline.sharpen();
    }

    // Binarize (threshold)
    if (binarize) {
      pipeline = pipeline.threshold(128);
    }

    // Deskew (simplified - rotate by detecting text orientation)
    if (deskew) {
      // Note: Full deskew detection would require more complex image analysis
      // This is a placeholder - can be enhanced with Hough transform or similar
    }

    // Resize if needed (max 3000px width for OCR performance)
    const metadata = await pipeline.metadata();
    if (metadata.width > 3000) {
      pipeline = pipeline.resize(3000, null, {
        fit: 'inside',
        withoutEnlargement: true
      });
    }

    return pipeline;
  } catch (error) {
    logger.error('Image preprocessing error:', error);
    throw error;
  }
}

/**
 * Convert image buffer to processed buffer
 */
async function preprocessImageBuffer(buffer, options = {}) {
  try {
    let pipeline = sharp(buffer);

    // Apply same preprocessing steps
    if (options.rotate) {
      pipeline = pipeline.rotate();
    }

    pipeline = pipeline.greyscale();

    if (options.denoise) {
      pipeline = pipeline.sharpen();
    }

    if (options.binarize) {
      pipeline = pipeline.threshold(128);
    }

    if (options.contrast !== 1.0 || options.brightness !== 1.0) {
      pipeline = pipeline.modulate({
        brightness: options.brightness || 1.0,
        saturation: 1.0,
        hue: 0
      });
    }

    const metadata = await pipeline.metadata();
    if (metadata.width > 3000) {
      pipeline = pipeline.resize(3000, null, {
        fit: 'inside',
        withoutEnlargement: true
      });
    }

    return await pipeline.toBuffer();
  } catch (error) {
    logger.error('Image buffer preprocessing error:', error);
    throw error;
  }
}

/**
 * Generate thumbnail
 */
async function generateThumbnail(imagePath, outputPath, width = 200) {
  try {
    await sharp(imagePath)
      .resize(width, null, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .jpeg({ quality: 80 })
      .toFile(outputPath);
    
    return outputPath;
  } catch (error) {
    logger.error('Thumbnail generation error:', error);
    throw error;
  }
}

module.exports = {
  preprocessImage,
  preprocessImageBuffer,
  generateThumbnail
};

