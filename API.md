# API Documentation

Base URL: `http://localhost:5000/api`

All endpoints (except auth) require JWT authentication via `Authorization: Bearer <token>` header.

## Authentication

### Register
```http
POST /auth/register
Content-Type: application/json

{
  "username": "string",
  "email": "string",
  "password": "string"
}
```

**Response:**
```json
{
  "token": "jwt-token",
  "user": {
    "id": "string",
    "username": "string",
    "email": "string",
    "role": "user"
  }
}
```

### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "string",
  "password": "string"
}
```

**Response:** Same as register

### Get Current User
```http
GET /auth/me
Authorization: Bearer <token>
```

## Documents

### Upload Document
```http
POST /documents/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: File
title: string (optional)
tags: string (comma-separated, optional)
language: string (default: "eng")
```

**Response:**
```json
{
  "document": {
    "_id": "string",
    "title": "string",
    "fileType": "pdf|image",
    "status": "uploaded|processing|completed|failed",
    "totalPages": number,
    "processedPages": number
  },
  "job": {
    "id": "string",
    "status": "queued"
  }
}
```

### List Documents
```http
GET /documents?page=1&limit=10&status=completed&fileType=pdf&tag=invoice&sortBy=createdAt&sortOrder=desc
Authorization: Bearer <token>
```

**Response:**
```json
{
  "documents": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "pages": 10
  }
}
```

### Get Document
```http
GET /documents/:id
Authorization: Bearer <token>
```

**Response:**
```json
{
  "document": {...},
  "pages": [...]
}
```

### Update Document
```http
PUT /documents/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "string",
  "tags": "string,comma,separated"
}
```

### Delete Document
```http
DELETE /documents/:id
Authorization: Bearer <token>
```

### Re-OCR Page
```http
POST /documents/:id/pages/:pageNumber/re-ocr
Authorization: Bearer <token>
Content-Type: application/json

{
  "language": "eng",
  "ocrParams": {
    "psm": 6,
    "oem": 3
  },
  "preprocessing": {
    "denoise": true,
    "binarize": false
  }
}
```

### Update Page Text
```http
PUT /documents/:id/pages/:pageNumber/text
Authorization: Bearer <token>
Content-Type: application/json

{
  "text": "corrected text content"
}
```

## Search

### Search Documents
```http
GET /search?q=search+query&page=1&limit=10&fileType=pdf&minConfidence=70&documentId=doc-id
Authorization: Bearer <token>
```

**Response:**
```json
{
  "query": "search query",
  "results": {
    "documents": [...],
    "pages": [
      {
        "id": "string",
        "pageNumber": 1,
        "text": "text with highlighted matches",
        "confidence": 85.5,
        "document": {...},
        "score": 1.23
      }
    ]
  },
  "pagination": {...}
}
```

### Get Pages Needing Review
```http
GET /search/review?page=1&limit=10&minConfidence=70
Authorization: Bearer <token>
```

### Advanced Search
```http
POST /search/advanced
Authorization: Bearer <token>
Content-Type: application/json

{
  "query": "search terms",
  "filters": {
    "fileType": "pdf",
    "tags": ["invoice", "receipt"],
    "dateRange": {
      "from": "2024-01-01",
      "to": "2024-12-31"
    }
  },
  "page": 1,
  "limit": 10
}
```

## Jobs

### List Jobs
```http
GET /jobs?status=processing&page=1&limit=10
Authorization: Bearer <token>
```

### Get Job Status
```http
GET /jobs/:id
Authorization: Bearer <token>
```

**Response:**
```json
{
  "job": {
    "_id": "string",
    "status": "queued|processing|completed|failed",
    "progress": 50,
    "currentPage": 2,
    "totalPages": 5
  },
  "queueStatus": {
    "state": "active",
    "progress": 50
  }
}
```

### Cancel Job
```http
POST /jobs/:id/cancel
Authorization: Bearer <token>
```

### Get Queue Statistics
```http
GET /jobs/stats/queue
Authorization: Bearer <token>
```

## WebSocket Events

Connect to: `http://localhost:5000`

### Listen for Document Progress
```javascript
socket.on(`document:${documentId}:progress`, (data) => {
  // data.status: 'processing' | 'completed' | 'failed'
  // data.progress: 0-100
  // data.currentPage: number
  // data.totalPages: number
  // data.message: string
});
```

### Listen for Job Progress
```javascript
socket.on('job:progress', (data) => {
  // data.documentId
  // data.status
  // data.progress
});
```

## Error Responses

All errors follow this format:
```json
{
  "message": "Error description",
  "errors": [...] // Optional validation errors
}
```

**Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict (e.g., duplicate file)
- `500` - Internal Server Error

