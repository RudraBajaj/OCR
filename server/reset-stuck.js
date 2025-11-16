// Reset stuck processing documents
const mongoose = require('mongoose');
require('dotenv').config();

const Document = require('./models/Document');
const Job = require('./models/Job');

async function resetStuck() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr');
    console.log('Connected to MongoDB\n');

    // Find documents stuck in processing
    const stuckDocs = await Document.find({
      status: 'processing',
      updatedAt: { $lt: new Date(Date.now() - 10 * 60 * 1000) } // Stuck for more than 10 minutes
    });

    console.log(`Found ${stuckDocs.length} stuck document(s)\n`);

    for (const doc of stuckDocs) {
      console.log(`Resetting: ${doc.title}`);
      doc.status = 'uploaded';
      doc.processedPages = 0;
      await doc.save();

      // Update job
      const job = await Job.findOne({ documentId: doc._id });
      if (job && job.status === 'processing') {
        job.status = 'failed';
        job.error = { message: 'Reset due to stuck processing' };
        await job.save();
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

resetStuck();

