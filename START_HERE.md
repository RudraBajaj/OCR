# 🚀 START HERE - How to Run the Project

## Quick Start (5 Minutes)

### 1️⃣ Install Dependencies
```bash
npm run install-all
```

### 2️⃣ Set Up Environment Files

**Create `server/.env`:**
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/document-search-ocr
JWT_SECRET=change-this-to-a-random-secret-key-12345
JWT_EXPIRE=7d
REDIS_ENABLED=false
CLIENT_URL=http://localhost:3000
```

**Create `client/.env`:**
```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 3️⃣ Start MongoDB

**Windows:**
- Open Command Prompt as Administrator
- Run: `mongod`
- (Or if installed as service, it should auto-start)

**macOS:**
```bash
brew services start mongodb-community
```

**Linux:**
```bash
sudo systemctl start mongod
```

### 4️⃣ Run the Project
```bash
npm run dev
```

### 5️⃣ Open Browser
Go to: **http://localhost:3000**

## That's It! 🎉

You should now see the login page. Register a new account and start uploading documents!

## Need More Details?

See [QUICK_START.md](QUICK_START.md) for detailed instructions.

## Common Issues?

- **MongoDB not running?** → Start it with `mongod`
- **Port already in use?** → Change PORT in `.env` files
- **Redis errors?** → Set `REDIS_ENABLED=false` (it's optional!)

## What You Need Installed

- ✅ Node.js (v14+) - [Download](https://nodejs.org/)
- ✅ MongoDB - [Download](https://www.mongodb.com/try/download/community)
- ❌ Redis (Optional - not required)

