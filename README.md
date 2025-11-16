# Document Search with OCR

A comprehensive document search system built with the MERN stack (MongoDB, Express, React, Node.js) that uses OCR (Optical Character Recognition) to extract and index text from PDFs and images for fast, relevance-ranked search.

## Features

### Core Features
- **Document Upload**: Upload PDFs and images with validation and duplicate detection
- **OCR Processing**: Page-by-page OCR using Tesseract.js with language selection
- **Image Preprocessing**: Optional preprocessing (deskew, denoise, rotate, binarize)
- **Asynchronous Processing**: Job queue system for non-blocking OCR processing (works without Redis)
- **Real-time Updates**: WebSocket-based progress tracking and status updates
- **Full-text Search**: MongoDB text indexing with relevance ranking
- **Search UI**: React interface with hit highlighting and page previews
- **Quality Controls**: Flag low-confidence pages and re-OCR support
- **Multi-language Support**: Support for multiple OCR languages
- **Security**: JWT authentication and role-based access control

### Advanced Features
- **Duplicate Detection**: SHA-256 hash-based duplicate file detection
- **Progress Tracking**: Real-time per-page progress with ETA
- **Manual Corrections**: Edit and save corrected text
- **Re-OCR**: Re-process pages with different languages/parameters
- **Thumbnail Generation**: Automatic thumbnail generation for pages
- **Caching**: Redis caching for OCR results (optional, works without Redis)
- **Pagination**: Efficient pagination for search results
- **Filtering**: Filter by file type, tags, date range, confidence level

## Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose
- **Tesseract.js** for OCR
- **Bull** for job queue management (optional, falls back to direct processing)
- **Redis** for caching and queue (optional, graceful fallback if unavailable)
- **Socket.IO** for real-time updates
- **Sharp** for image processing
- **JWT** for authentication

### Frontend
- **React** with React Router
- **Material-UI** for UI components
- **Socket.IO Client** for real-time updates
- **React Dropzone** for file uploads
- **Axios** for API calls

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- Redis (optional - the application works without it)
- Poppler-utils (for PDF to image conversion)
  - **Windows**: Download from [Poppler for Windows](http://blog.alivate.com.au/poppler-windows/)
  - **macOS**: `brew install poppler`
  - **Linux**: `sudo apt-get install poppler-utils`

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd document-search-ocr
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Set up environment variables**
   
   Create `server/.env` file:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/document-search-ocr
   JWT_SECRET=your-super-secret-jwt-key-change-in-production
   JWT_EXPIRE=7d
   REDIS_ENABLED=true
   REDIS_HOST=localhost
   REDIS_PORT=6379
   UPLOAD_MAX_SIZE=52428800
   TEMP_DIR=./temp
   OCR_MAX_WORKERS=2
   OCR_CONCURRENT_JOBS=3
   LOG_LEVEL=info
   CLIENT_URL=http://localhost:3000
   ```

   **Note**: If you don't have Redis installed, set `REDIS_ENABLED=false` in your `.env` file. The application will work perfectly fine without Redis - it will just process jobs directly instead of using a queue.

   Create `client/.env` file:
   ```env
   REACT_APP_API_URL=http://localhost:5000/api
   ```

4. **Start MongoDB**
   ```bash
   # Make sure MongoDB is running
   mongod
   ```

5. **Start Redis (optional)**
   ```bash
   # Only if REDIS_ENABLED=true
   redis-server
   ```

6. **Run the application**
   ```bash
   # Development mode (runs both server and client)
   npm run dev

   # Or run separately:
   # Terminal 1: Backend
   npm run server

   # Terminal 2: Frontend
   npm run client
   ```

## Redis Configuration

**Redis is optional!** The application works perfectly fine without Redis:
- If Redis is unavailable, jobs will be processed directly (without queuing)
- Caching features will be disabled
- All other features work normally

To disable Redis (recommended if you don't have it installed):
```env
REDIS_ENABLED=false
```

The application will automatically detect if Redis is unavailable and continue without it, logging a warning message.

## Usage

### 1. Register/Login
- Navigate to `http://localhost:3000`
- Register a new account or login with existing credentials

### 2. Upload Documents
- Click "Upload" in the navigation
- Drag and drop or select a PDF/image file
- Enter title, tags, and select OCR language
- Click "Upload & Process"
- Monitor real-time progress

### 3. Search Documents
- Navigate to "Search"
- Enter search query
- Apply filters (file type, confidence level)
- View results with highlighted matches
- Click on results to view document details

### 4. View Document Details
- Click on a document from the dashboard
- View all pages with confidence scores
- Edit page text manually
- Re-OCR pages with different settings
- Search within document

### 5. Quality Control
- Review pages flagged with low confidence
- Navigate to document detail page
- Click "Re-OCR" to reprocess with different settings
- Or click "Edit" to manually correct text

## API Endpoints

See [API.md](API.md) for complete API documentation.

## Project Structure

```
document-search-ocr/
├── server/
│   ├── config/          # Database, Redis configuration
│   ├── middleware/      # Auth, upload middleware
│   ├── models/          # MongoDB models (Document, Page, Job, User)
│   ├── routes/          # API routes
│   ├── services/        # OCR, PDF, image processing, queue services
│   ├── utils/           # Logger and utilities
│   └── index.js         # Express server entry point
├── client/
│   ├── public/          # Static files
│   └── src/
│       ├── components/  # React components
│       ├── contexts/    # React contexts (Auth)
│       ├── pages/       # Page components
│       └── App.js       # Main app component
├── temp/                # Temporary uploads and processing files
└── logs/                # Application logs
```

## Configuration

### OCR Settings
- `OCR_MAX_WORKERS`: Maximum number of OCR workers (default: 2)
- `OCR_CONCURRENT_JOBS`: Number of concurrent OCR jobs (default: 3)

### Supported Languages
The system supports all Tesseract.js languages. Common ones:
- `eng` - English
- `spa` - Spanish
- `fra` - French
- `deu` - German
- `chi_sim` - Chinese (Simplified)
- `jpn` - Japanese
- `ara` - Arabic
- `rus` - Russian

## Performance Considerations

- **Worker Pooling**: OCR workers are pooled to reduce initialization overhead
- **Concurrent Processing**: Multiple pages processed concurrently
- **Caching**: OCR results cached in Redis (if available)
- **Batch Operations**: Database writes are batched
- **Thumbnail Generation**: Thumbnails generated for faster previews

## Security

- **JWT Authentication**: All API endpoints protected with JWT
- **Input Validation**: Express-validator for input sanitization
- **File Type Validation**: Only allowed file types accepted
- **Rate Limiting**: API rate limiting to prevent abuse
- **Helmet**: Security headers middleware

## Troubleshooting

### Redis Connection Errors
If you see Redis connection errors:
1. **Option 1**: Install and start Redis
2. **Option 2**: Set `REDIS_ENABLED=false` in `.env` file (recommended if you don't need Redis)

The application will work fine without Redis - it will process jobs directly instead of using a queue.

### OCR Not Working
- Ensure Tesseract.js language data is installed
- Check that image preprocessing is working
- Verify file permissions for temp directory

### PDF Conversion Issues
- Ensure Poppler-utils is installed and in PATH
- Check PDF file is not corrupted
- Verify temp directory has write permissions

### Queue Not Processing
- If using Redis: Check Redis connection
- If not using Redis: Jobs process directly (no queue needed)
- Verify MongoDB connection
- Check job status in database

## Testing

Run tests:
```bash
cd server
npm test
```

Run seed data:
```bash
cd server
node seed.js
```

Test credentials (after seeding):
- Email: `test@example.com`
- Password: `password123`

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
