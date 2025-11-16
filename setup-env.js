const fs = require('fs');
const path = require('path');

// Server .env content
const serverEnv = `NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/document-search-ocr
JWT_SECRET=your-super-secret-jwt-key-change-in-production-please-use-random-string
JWT_EXPIRE=7d
REDIS_ENABLED=false
REDIS_HOST=localhost
REDIS_PORT=6379
UPLOAD_MAX_SIZE=52428800
TEMP_DIR=./temp
OCR_MAX_WORKERS=2
OCR_CONCURRENT_JOBS=3
LOG_LEVEL=info
CLIENT_URL=http://localhost:3000
`;

// Client .env content
const clientEnv = `REACT_APP_API_URL=http://localhost:5000/api
`;

// Create server/.env
const serverEnvPath = path.join(__dirname, 'server', '.env');
if (!fs.existsSync(serverEnvPath)) {
  fs.writeFileSync(serverEnvPath, serverEnv);
  console.log('✅ Created server/.env');
} else {
  console.log('⚠️  server/.env already exists');
}

// Create client/.env
const clientEnvPath = path.join(__dirname, 'client', '.env');
if (!fs.existsSync(clientEnvPath)) {
  fs.writeFileSync(clientEnvPath, clientEnv);
  console.log('✅ Created client/.env');
} else {
  console.log('⚠️  client/.env already exists');
}

console.log('\n🎉 Environment files are ready!');
console.log('\nNext steps:');
console.log('1. Start MongoDB: mongod');
console.log('2. Run: npm run dev');
console.log('3. Open: http://localhost:3000');

