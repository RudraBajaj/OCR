// Reset failed documents and retry processing
const mongoose = require('mongoose');
require('dotenv').config();

const Document = require('./models/Document');
const Job = require('./models/Job');
const Page = require('./models/Page');
const { processOCRJob } = require('./services/jobProcessor');

async function fixAndRetry() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr');
    console.log('Connected to MongoDB\n');

    // Reset failed documents (except PDFs that are too large or missing poppler)
    const failedDocs = await Document.find({ status: 'failed' });
    console.log(`Found ${failedDocs.length} failed document(s)\n`);

    for (const doc of failedDocs) {
      const job = await Job.findOne({ documentId: doc._id });
      const errorMsg = job?.error?.message || '';
      
      // Skip PDFs that are too large or missing poppler
      if (doc.fileType === 'pdf') {
        if (errorMsg.includes('too large') || errorMsg.includes('poppler')) {
          console.log(`⏭ Skipping ${doc.title}: ${errorMsg}`);
          continue;
        }
      }
      
      console.log(`Resetting and retrying: ${doc.title}`);
      
      // Reset document
      doc.status = 'uploaded';
      doc.processedPages = 0;
      await doc.save();

      // Delete existing pages
      await Page.deleteMany({ documentId: doc._id });

      // Delete old job
      await Job.deleteMany({ documentId: doc._id });

      // Create new job
      const newJob = new Job({
        documentId: doc._id,
        jobType: 'ocr',
        status: 'queued',
        totalPages: doc.totalPages || 1,
        language: doc.ocrLanguage || 'eng'
      });
      await newJob.save();

      // Process immediately
      try {
        console.log(`  Processing...`);
        const mockJob = {
          id: newJob._id.toString(),
          data: {
            documentId: doc._id.toString(),
            language: doc.ocrLanguage || 'eng'
          }
        };
        
        await processOCRJob(mockJob);
        console.log(`  ✓ Completed ${doc.title}\n`);
      } catch (error) {
        console.error(`  ✗ Error: ${error.message}\n`);
      }
    }

    console.log('✅ Done!');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

fixAndRetry();

