# Setup Guide

## Quick Start

1. **Install Dependencies**
   ```bash
   npm run install-all
   ```

2. **Configure Environment**
   - Copy `server/.env.example` to `server/.env` and update values
   - Copy `client/.env.example` to `client/.env`

3. **Start Services**
   - MongoDB: `mongod` (or use MongoDB Atlas)
   - Redis (optional): `redis-server`

4. **Seed Database (Optional)**
   ```bash
   cd server
   node seed.js
   ```

5. **Run Application**
   ```bash
   npm run dev
   ```

## Requirements Checklist

- [ ] Node.js v14+ installed
- [ ] MongoDB running (local or Atlas)
- [ ] Redis installed (optional, for queue)
- [ ] Poppler-utils installed (for PDF conversion)
- [ ] Environment variables configured

## Poppler Installation

### Windows
1. Download from: http://blog.alivate.com.au/poppler-windows/
2. Extract to a folder (e.g., `C:\poppler`)
3. Add `C:\poppler\Library\bin` to PATH

### macOS
```bash
brew install poppler
```

### Linux (Ubuntu/Debian)
```bash
sudo apt-get update
sudo apt-get install poppler-utils
```

### Linux (CentOS/RHEL)
```bash
sudo yum install poppler-utils
```

## Troubleshooting

### MongoDB Connection Issues
- Verify MongoDB is running: `mongod`
- Check connection string in `.env`
- Ensure MongoDB is accessible

### Redis Connection Issues
- Application will work without Redis (fallback mode)
- For queue functionality, ensure Redis is running
- Check Redis host/port in `.env`

### PDF Conversion Fails
- Verify Poppler is installed: `pdftoppm -v`
- Check PATH includes Poppler binaries
- Ensure PDF file is not corrupted

### OCR Not Working
- Check Tesseract.js language data is available
- Verify file permissions for temp directory
- Check logs for detailed error messages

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

