// Quick script to check processing status
const mongoose = require('mongoose');
require('dotenv').config();

const Document = require('./models/Document');
const Job = require('./models/Job');
const Page = require('./models/Page');

async function checkStatus() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr');
    console.log('Connected to MongoDB\n');

    // Check processing documents
    const processingDocs = await Document.find({
      status: { $in: ['uploaded', 'processing'] }
    }).sort({ createdAt: -1 }).limit(5);

    console.log('=== Processing Status ===');
    console.log(`Found ${processingDocs.length} document(s) in queue\n`);

    for (const doc of processingDocs) {
      const job = await Job.findOne({ documentId: doc._id });
      const pages = await Page.countDocuments({ documentId: doc._id });
      
      console.log(`Document: ${doc.title}`);
      console.log(`  Status: ${doc.status}`);
      console.log(`  Pages: ${pages}/${doc.totalPages || 0} processed`);
      console.log(`  Job Status: ${job ? job.status : 'No job found'}`);
      if (job && job.error) {
        console.log(`  Error: ${job.error.message || JSON.stringify(job.error)}`);
      }
      if (job && job.startedAt) {
        const elapsed = Math.round((Date.now() - job.startedAt) / 1000);
        console.log(`  Processing for: ${elapsed} seconds`);
      }
      console.log('');
    }

    // Check failed documents
    const failedDocs = await Document.find({ status: 'failed' }).limit(3);
    if (failedDocs.length > 0) {
      console.log('=== Failed Documents ===');
      for (const doc of failedDocs) {
        const job = await Job.findOne({ documentId: doc._id });
        console.log(`${doc.title}: ${job?.error?.message || 'Unknown error'}`);
      }
      console.log('');
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

checkStatus();

