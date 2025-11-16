# Troubleshooting: Documents Processing Too Slowly

## What I Found

Your documents were **stuck in processing** for 6-13 minutes. I've:
1. ✅ Reset stuck documents
2. ✅ Added better logging to see what's happening
3. ✅ Reduced concurrency to 1 (more stable)
4. ✅ Added timeout protection (5 min max per page)

## Immediate Actions

### 1. Check Current Status

```bash
cd server
node check-status.js
```

### 2. Restart Server (Apply New Logging)

```bash
# Stop server (Ctrl+C)
npm run dev
```

Now you'll see detailed logs like:
- "Starting OCR on filename.png (X MB)"
- "OCR completed in Xs, extracted Y characters"

### 3. Process Documents Again

```bash
cd server
node process-pending-docs.js
```

**Watch the terminal** - you'll now see exactly where it's slow.

## Common Bottlenecks

### Issue 1: First-Time Language Data Download
**Symptom:** First OCR takes 2-5 minutes, then gets faster
**Fix:** Wait for first completion, subsequent pages will be faster
**Why:** Tesseract downloads language data on first use

### Issue 2: Large Images
**Symptom:** Large screenshots/PDFs take forever
**Fix:** 
- Images are auto-resized to max 3000px width
- But very high-res images still slow
- Consider reducing image size before upload

### Issue 3: Complex Documents
**Symptom:** Documents with lots of text/non-text content
**Fix:** This is normal - complex docs take longer
**Expected:** 5-15 seconds per page for complex docs

### Issue 4: System Resources
**Symptom:** Everything is slow
**Fix:**
- Close other applications
- Check CPU/Memory usage
- OCR is CPU-intensive

## Performance Expectations

### Normal Times (After Optimizations):
- **Simple text page:** 2-5 seconds
- **Complex page with images:** 5-10 seconds  
- **Very complex page:** 10-20 seconds

### If Taking Longer:
1. **Check server logs** - see where it's stuck
2. **Check system resources** - CPU/memory usage
3. **Try smaller test file** - upload a simple 1-page document

## Monitoring

### Watch Logs in Real-Time

When processing, you should see:
```
info: Starting OCR for page 1/2 of document...
info: Starting OCR on filename.png (2.3MB)
info: OCR completed in 4.2s, extracted 1234 characters
info: Completed OCR for page 1: 1234 characters, 85.3% confidence
```

### If You See:
- **"Creating OCR worker..."** stuck → Language download issue
- **"OCR timeout..."** → Image too complex or system overloaded
- **No logs for 30+ seconds** → Something is hanging

## Quick Fixes

### Reduce Concurrency (If Still Slow)

Edit `server/.env`:
```env
OCR_CONCURRENT_PAGES=1
```

### Skip Preprocessing (Faster, Slightly Lower Quality)

The optimizations already disabled most preprocessing, but if still slow:
- Preprocessing is already minimal (denoise disabled)
- Can't reduce much more without quality loss

### Use Faster OCR Mode

In upload request, add:
```json
{
  "ocrParams": {
    "psm": 3  // Faster mode (single column)
  }
}
```

## Next Steps

1. **Restart server** (to get new logging)
2. **Process one document** (watch the logs)
3. **Check timing** - should see progress every 5-15 seconds
4. **If still stuck**, check the logs to see exactly where

## Expected Behavior

After restart:
- First page might take 30-60 seconds (language download)
- Subsequent pages: 2-10 seconds each
- You'll see progress logs every few seconds

If pages take more than 30 seconds each (after first), something is wrong - check the logs!

