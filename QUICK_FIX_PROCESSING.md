# Quick Fix: Documents Still Processing

## Immediate Steps

### 1. Check What's Actually Processing

```bash
cd server
node -e "const mongoose = require('mongoose'); require('dotenv').config(); mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr').then(async () => { const Document = require('./models/Document'); const docs = await Document.find({status: 'processing'}).limit(5); console.log('Processing documents:', docs.length); docs.forEach(d => console.log(`  - ${d.title}: ${d.processedPages}/${d.totalPages} pages`)); process.exit(0); });"
```

### 2. Check Server Logs

Look for:
- `Processing page X/Y...` - OCR is working
- `OCR error` - Something failed
- `PDF conversion error` - PDF conversion issue

### 3. Restart Server (Apply Optimizations)

If you haven't restarted since the optimizations:

```bash
# Stop server (Ctrl+C)
# Restart
npm run dev
```

### 4. Cancel Stuck Jobs and Re-process

If processing is stuck:

```bash
cd server
node -e "const mongoose = require('mongoose'); require('dotenv').config(); mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr').then(async () => { const Document = require('./models/Document'); const Job = require('./models/Job'); await Document.updateMany({status: 'processing'}, {status: 'uploaded', processedPages: 0}); await Job.updateMany({status: 'processing'}, {status: 'failed'}); console.log('Reset stuck documents'); process.exit(0); });"
```

Then re-run processing:
```bash
cd server
node process-pending-docs.js
```

### 5. Check for Specific Errors

```bash
# Check failed jobs
cd server
node -e "const mongoose = require('mongoose'); require('dotenv').config(); mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr').then(async () => { const Job = require('./models/Job'); const jobs = await Job.find({status: 'failed'}).populate('documentId', 'title').limit(5); jobs.forEach(j => console.log(`${j.documentId.title}: ${j.error?.message || 'Unknown error'}`)); process.exit(0); });"
```

## Common Issues

### Issue 1: PDF Conversion Slow
- **Symptom:** Stuck at "Starting OCR processing..."
- **Fix:** Install Poppler (see PDF_CONVERSION_FIX.md)

### Issue 2: OCR Worker Creation Failed
- **Symptom:** Errors about Tesseract.js
- **Fix:** Check internet connection (needs to download language data first time)

### Issue 3: Memory Issues
- **Symptom:** Server crashes or very slow
- **Fix:** Reduce `OCR_CONCURRENT_PAGES=1` in `.env`

### Issue 4: Large Files
- **Symptom:** Processing but very slow
- **Fix:** This is normal for large PDFs. Wait or cancel and split into smaller files

## Quick Performance Test

Process a single page to see actual speed:

```bash
# Upload a 1-page PDF or image
# Check processing time in logs
```

Expected times:
- **Before optimizations:** 5-15 seconds per page
- **After optimizations:** 2-8 seconds per page

## If Still Stuck

1. **Check if it's actually running:**
   - Look at server terminal for progress messages
   - Check CPU usage (should be high if processing)

2. **Force stop and restart:**
   - Stop server
   - Delete temp files: `rm -rf server/temp/*` (Linux/Mac) or `rmdir /s /q server\temp` (Windows)
   - Restart server
   - Re-process documents

3. **Start fresh:**
   - Delete stuck documents from database
   - Re-upload with optimizations active

