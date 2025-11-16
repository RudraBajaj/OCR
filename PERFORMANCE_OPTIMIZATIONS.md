# Performance Optimizations Applied

## Changes Made to Speed Up Processing

### 1. Reduced DPI (300 → 200) ✅
- **Before:** 300 DPI (high quality, slow)
- **After:** 200 DPI (still excellent quality, ~2x faster)
- **Impact:** PDF conversion is much faster, OCR still accurate

### 2. Parallel Page Processing ✅
- **Before:** Processed pages one at a time (sequential)
- **After:** Process 2 pages simultaneously
- **Impact:** ~2x faster for multi-page documents
- **Configurable:** Set `OCR_CONCURRENT_PAGES` env variable (default: 2)

### 3. Optimized Image Preprocessing ✅
- **Before:** Denoise enabled (slow)
- **After:** Denoise disabled by default, reduced contrast adjustment
- **Impact:** Faster image processing, minimal quality loss

### 4. Async Thumbnail Generation ✅
- **Before:** Thumbnail generation blocked OCR
- **After:** Thumbnails generated in parallel with metadata
- **Impact:** Doesn't slow down OCR processing

### 5. Batch Database Updates ✅
- **Before:** Saved document after every page
- **After:** Updates every 5 pages or at end
- **Impact:** Fewer database writes, faster overall

### 6. Non-blocking Cache ✅
- **Before:** Waited for Redis cache write
- **After:** Cache writes don't block processing
- **Impact:** Faster processing, cache still works

## Expected Performance Improvements

- **Single page:** ~30-40% faster
- **Multi-page (5+ pages):** ~50-60% faster (due to parallelization)
- **Large documents (20+ pages):** ~2-3x faster

## Configuration Options

Add to `.env` file:

```env
# Number of pages to process simultaneously (default: 2)
OCR_CONCURRENT_PAGES=2

# DPI for PDF conversion (default: 200, can increase to 300 for better quality)
PDF_DPI=200
```

## Trade-offs

1. **Lower DPI (200 vs 300):**
   - Still excellent OCR quality
   - ~2x faster PDF conversion
   - Smaller file sizes
   - If you need maximum quality, set `PDF_DPI=300` in `.env`

2. **Parallel Processing:**
   - Uses more memory (2 pages at once)
   - Better CPU utilization
   - Can increase `OCR_CONCURRENT_PAGES` if you have powerful hardware

3. **Disabled Denoise:**
   - Most documents don't need it
   - Can enable per-document if needed
   - Saves significant processing time

## Further Optimizations (if still slow)

1. **Increase parallel pages:**
   ```env
   OCR_CONCURRENT_PAGES=3  # or 4 for powerful machines
   ```

2. **Use faster OCR settings:**
   - In upload request, set: `ocrParams: { psm: 3 }` (faster mode)

3. **Process in background:**
   - Documents already process in background
   - You can continue using the app while processing

4. **Hardware recommendations:**
   - More CPU cores = better parallel processing
   - SSD storage = faster file I/O
   - More RAM = can process more pages simultaneously

## Monitoring

Check processing time in database:
```javascript
// Pages show processingTime in milliseconds
db.pages.find({}, {pageNumber: 1, processingTime: 1})
```

Expected times per page:
- **Before:** 5-15 seconds per page
- **After:** 2-8 seconds per page (depending on content)

