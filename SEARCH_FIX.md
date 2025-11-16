# Search Fix - Documents Need OCR Processing

## The Problem

Documents are uploaded successfully, but **search returns no results** because:
1. **Pages count is 0** - Documents haven't been processed through OCR yet
2. **Text index was incomplete** - Only indexed `text` field, not `rawText`

## What I Fixed

### 1. Text Index ✅
- Dropped old incomplete index (`text_text`)
- Created new index with both `text` and `rawText` fields
- Fixed search query logic

### 2. Created Processing Script ✅
- `server/process-pending-docs.js` - Manually process pending documents

## How to Fix Your Documents

### Option 1: Use the Processing Script (Recommended)

```bash
cd server
node process-pending-docs.js
```

This will:
- Find all uploaded documents that haven't been processed
- Create/update OCR jobs
- Process each document through OCR
- Create pages with searchable text

### Option 2: Re-upload Documents

If processing script doesn't work:
1. Delete the uploaded documents
2. Upload them again
3. Wait for OCR processing to complete

### Option 3: Check Server Logs

Check if OCR jobs are running:
```bash
# Look for these in server logs:
# - "Processing OCR job"
# - "OCR job completed"
# - "Direct job processing error" (if Redis not available)
```

## Why Documents Weren't Processed

Possible reasons:
1. **Redis not available** - Queue service falls back to direct processing, but may have failed silently
2. **OCR initialization failed** - Tesseract.js worker creation failed
3. **Job processor error** - Error occurred but wasn't caught/logged

## Verify It's Working

After running the processing script:

```bash
# Check pages count
node -e "const mongoose = require('mongoose'); require('dotenv').config(); mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr').then(async () => { const Page = require('./server/models/Page'); const count = await Page.countDocuments(); console.log('Total pages:', count); process.exit(0); });"
```

Should show pages > 0.

Then try searching in the UI - it should work!

## Next Steps

1. **Run the processing script** to process existing documents
2. **Test search** - should now return results
3. **Check server logs** - ensure OCR jobs process successfully for new uploads

## If Still Not Working

1. **Check document status:**
   ```bash
   # In MongoDB shell
   use document-search-ocr
   db.documents.find({}, {title: 1, status: 1, processedPages: 1, totalPages: 1})
   ```

2. **Check for errors:**
   ```bash
   # In MongoDB shell
   db.jobs.find({status: 'failed'})
   ```

3. **Manually trigger OCR:**
   - Use the processing script
   - Or re-upload documents

The search functionality is now fixed - you just need to process the documents!

