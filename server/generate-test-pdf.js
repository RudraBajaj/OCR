// Generate a test PDF for OCR testing
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Create output directory if it doesn't exist
const outputDir = path.join(__dirname, '..', 'test-files');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Create a PDF document
const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 50, bottom: 50, left: 50, right: 50 }
});

const outputPath = path.join(outputDir, 'test-document.pdf');
const stream = fs.createWriteStream(outputPath);

doc.pipe(stream);

// Add content
doc.fontSize(20)
   .text('Test Document for OCR', { align: 'center' })
   .moveDown();

doc.fontSize(12)
   .text('This is a test document to verify OCR functionality.')
   .moveDown();

doc.text('The quick brown fox jumps over the lazy dog.')
   .moveDown();

doc.text('0123456789')
   .moveDown();

doc.text('Sample text for optical character recognition testing.')
   .moveDown();

doc.text('This document contains multiple lines of text that should be recognized by the OCR system.')
   .moveDown();

doc.fontSize(16)
   .text('Page 1', { align: 'center' });

// Add a second page
doc.addPage()
   .fontSize(12)
   .text('This is page 2 of the test document.')
   .moveDown();

doc.text('More sample text for OCR processing.')
   .moveDown();

doc.text('The OCR system should be able to extract all this text.')
   .moveDown();

doc.fontSize(16)
   .text('Page 2', { align: 'center' });

// Finalize the PDF
doc.end();

stream.on('finish', () => {
  console.log('✅ Test PDF created successfully!');
  console.log(`📄 Location: ${outputPath}`);
  console.log(`\nYou can now upload this file to test OCR functionality.`);
  console.log(`\nFile size: ${fs.statSync(outputPath).size} bytes`);
});

stream.on('error', (err) => {
  console.error('❌ Error creating PDF:', err);
});

