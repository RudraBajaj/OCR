// Quick test to see OCR speed on a single image
const { performOCR } = require('./services/ocrService');
const path = require('path');
const fs = require('fs').promises;

async function testOCR() {
  try {
    // Find an uploaded image file
    const uploadsDir = path.join(__dirname, 'uploads');
    const files = await fs.readdir(uploadsDir);
    const imageFiles = files.filter(f => /\.(png|jpg|jpeg)$/i.test(f));
    
    if (imageFiles.length === 0) {
      console.log('No image files found in uploads directory');
      process.exit(0);
    }
    
    const testFile = path.join(uploadsDir, imageFiles[0]);
    console.log(`Testing OCR on: ${imageFiles[0]}\n`);
    
    const start = Date.now();
    console.log('Starting OCR...');
    
    const result = await performOCR(testFile, {
      language: 'eng',
      preprocessing: {
        denoise: false,
        binarize: false,
        contrast: 1.1,
        brightness: 1.0
      }
    });
    
    const duration = (Date.now() - start) / 1000;
    
    console.log(`\n✅ OCR Completed!`);
    console.log(`Time: ${duration.toFixed(1)} seconds`);
    console.log(`Text length: ${result.text.length} characters`);
    console.log(`Confidence: ${result.confidence.toFixed(1)}%`);
    console.log(`\nFirst 200 chars of text:\n${result.text.substring(0, 200)}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ OCR Failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

testOCR();

