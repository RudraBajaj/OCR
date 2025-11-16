// Reset failed documents so they can be reprocessed
const mongoose = require('mongoose');
require('dotenv').config();

const Document = require('./models/Document');
const Job = require('./models/Job');
const Page = require('./models/Page');

async function resetFailed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr');
    console.log('Connected to MongoDB\n');

    // Find failed documents
    const failedDocs = await Document.find({ status: 'failed' });
    console.log(`Found ${failedDocs.length} failed document(s)\n`);

    for (const doc of failedDocs) {
      console.log(`Resetting: ${doc.title}`);
      
      // Reset document
      doc.status = 'uploaded';
      doc.processedPages = 0;
      await doc.save();

      // Delete existing pages
      await Page.deleteMany({ documentId: doc._id });
      console.log(`  Deleted existing pages`);

      // Delete or update job
      const job = await Job.findOne({ documentId: doc._id });
      if (job) {
        await Job.deleteMany({ documentId: doc._id });
        console.log(`  Deleted old job`);
      }
    }

    console.log('\n✅ Reset complete!');
    console.log('You can now re-run: node process-pending-docs.js');
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

resetFailed();

