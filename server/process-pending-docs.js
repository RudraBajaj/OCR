// Script to process pending documents
const mongoose = require('mongoose');
require('dotenv').config();

const Document = require('./models/Document');
const Job = require('./models/Job');
const { processOCRJob } = require('./services/jobProcessor');

async function processPending() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr');
    console.log('Connected to MongoDB');

    // Find documents that are uploaded but not processed
    // Also include failed documents that might be retryable (not PDFs over limit)
    const pendingDocs = await Document.find({
      $or: [
        { status: { $in: ['uploaded', 'processing'] }, processedPages: 0 },
        { status: 'failed', processedPages: 0, fileType: { $ne: 'pdf' } } // Retry failed images
      ]
    });

    console.log(`Found ${pendingDocs.length} pending documents`);

    for (const doc of pendingDocs) {
      console.log(`\nProcessing document: ${doc._id} - ${doc.title}`);
      
      // Find or create job
      let job = await Job.findOne({ documentId: doc._id });
      if (!job) {
        job = new Job({
          documentId: doc._id,
          jobType: 'ocr',
          status: 'queued',
          totalPages: doc.totalPages,
          language: doc.ocrLanguage || 'eng'
        });
        await job.save();
        console.log(`Created new job: ${job._id}`);
      }

      // Process the job
      try {
        const mockJob = {
          id: job._id.toString(),
          data: {
            documentId: doc._id.toString(),
            language: doc.ocrLanguage || 'eng'
          }
        };
        
        await processOCRJob(mockJob);
        console.log(`✓ Completed processing for ${doc.title}`);
      } catch (error) {
        console.error(`✗ Error processing ${doc.title}:`, error.message);
      }
    }

    console.log('\n✅ Done processing pending documents!');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

processPending();

