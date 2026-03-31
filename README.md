
# MarketNest – Mini Fashion Marketplace

A production-grade full-stack MERN application demonstrating real-world engineering practices including JWT authentication with refresh tokens, role-based authorization, Cloudinary image management, server-side pagination, and clean architecture.

---

## Live Demo

Frontend  
https://projects-flame-theta.vercel.app

Backend API  
https://projects-miy1.onrender.com


## Project Overview

MarketNest is a fashion marketplace where **Brand** accounts can list, manage, and showcase products, and **Customer** accounts can browse, search, and filter those products. The platform enforces strict role-based access — customers cannot create or edit products, and brands can only manage their own listings.

---

## Architecture

```
marketnest/
├── backend/                 # Express.js REST API
│   └── src/
│       ├── config/          # DB & Cloudinary initialization
│       ├── controllers/     # Route handlers (business logic)
│       ├── middleware/       # Auth, role, error handling
│       ├── models/          # Mongoose schemas
│       ├── routes/          # Express route definitions + validation
│       ├── services/        # Token logic, Cloudinary upload
│       ├── utils/           # Shared helpers (apiResponse, asyncHandler)
│       └── server.js        # App entry point
└── frontend/                # React + Vite SPA
    └── src/
        ├── context/         # Global AuthContext (useState + axios)
        ├── pages/           # Full page components
        ├── components/      # Reusable UI + layout pieces
        └── services/        # Axios instance with interceptors
```

**Pattern**: Backend follows MVC with a service layer. Controllers handle HTTP, services handle external integrations (JWT, Cloudinary), models define schemas.

---

## Authentication Flow

```
SIGNUP / LOGIN
  │
  ├── Server validates credentials
  ├── Generates short-lived Access Token (15min) → returned in JSON body
  ├── Generates long-lived Refresh Token (7d)  → stored in httpOnly cookie
  └── Client stores Access Token in localStorage

AUTHENTICATED REQUEST
  │
  └── Client attaches: Authorization: Bearer <accessToken>

TOKEN EXPIRY (401 response)
  │
  ├── Axios interceptor catches 401
  ├── Calls POST /api/auth/refresh (cookie sent automatically)
  ├── Server verifies refresh token from cookie
  ├── Issues new Access Token → returned in JSON
  ├── Interceptor retries original request with new token
  └── If refresh fails → localStorage cleared → redirect to /login

LOGOUT
  │
  ├── Calls POST /api/auth/logout
  ├── Server clears httpOnly cookie
  └── Client clears localStorage
```

---

## API Documentation

### Auth Routes

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/signup` | Register a new user | Public |
| POST | `/api/auth/login` | Login and receive tokens | Public |
| POST | `/api/auth/logout` | Clear refresh token cookie | Public |
| POST | `/api/auth/refresh` | Get new access token via cookie | Public |

**Signup body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123",
  "role": "brand"
}
```

### Product Routes

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/products` | Browse published products | Public |
| GET | `/api/products/:id` | Get product detail | Public |
| GET | `/api/products/brand/my-products` | Brand's own products | Brand |
| POST | `/api/products` | Create product | Brand |
| PUT | `/api/products/:id` | Update own product | Brand |
| DELETE | `/api/products/:id` | Soft delete own product | Brand |

**Query parameters for GET /api/products:**
```
?page=1&limit=10&search=nike&category=footwear
```

### Dashboard Routes

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/dashboard/summary` | Aggregated product stats | Brand |

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "total": 12,
      "published": 8,
      "draft": 3,
      "archived": 1
    }
  }
}
```

---

## Database Schema

### User
```
name       String (required, 2-50 chars)
email      String (required, unique, indexed)
password   String (required, hashed, hidden from queries by default)
role       Enum: 'brand' | 'customer'
createdAt  Date (auto)
updatedAt  Date (auto)
```

### Product
```
title       String (required, 3-100 chars)
description String (required, max 2000 chars)
price       Number (required, min 0)
category    Enum: tops|bottoms|dresses|outerwear|footwear|accessories|activewear|other
images      [String] (Cloudinary URLs, max 5)
status      Enum: 'draft' | 'published' (default: draft)
brand       ObjectId → User (required)
isDeleted   Boolean (default: false) — soft delete flag
createdAt   Date (auto)
updatedAt   Date (auto)
```

**Indexes:**
- `{ title: 'text', description: 'text' }` — full-text search
- `{ brand: 1, isDeleted: 1 }` — dashboard queries
- `{ category: 1, status: 1, isDeleted: 1 }` — marketplace filter

---

## Security Decisions

| Decision | Rationale |
|----------|-----------|
| bcrypt with salt rounds 12 | High cost factor protects against brute force |
| httpOnly refresh token cookie | JS cannot access it — XSS cannot steal it |
| Short access token expiry (15m) | Minimizes window if token is compromised |
| SameSite=Strict cookie in production | Prevents CSRF attacks |
| Generic auth error messages | Prevents user enumeration ("Invalid email or password") |
| Ownership check on every mutation | Brands can only edit/delete their own products |
| `password: { select: false }` in schema | Password never returned unless explicitly selected |
| Input validation via express-validator | Prevents malformed data and injection |

---

## Deployment Instructions

### Prerequisites
- Node.js 18+
- MongoDB Atlas account
- Cloudinary account
- Render.com or Railway account (backend)
- Vercel or Netlify account (frontend)

### Backend (Render)

1. Push your code to GitHub
2. Create a new **Web Service** on Render
3. Set Build Command: `npm install`
4. Set Start Command: `node src/server.js`
5. Add environment variables:
   ```
   MONGODB_URI=mongodb+srv://...
   ACCESS_TOKEN_SECRET=<random 64-char string>
   REFRESH_TOKEN_SECRET=<random 64-char string>
   CLOUDINARY_CLOUD_NAME=...
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
   CLIENT_URL=https://projects-flame-theta.vercel.app
   NODE_ENV=production
   ```

### Frontend (Vercel)

1. Import your GitHub repo into Vercel
2. Set Root Directory to `frontend`
3. Add environment variable:
   ```
 VITE_API_URL=https://projects-miy1.onrender.com/api
   ```
4. Deploy

### Database (MongoDB Atlas)

1. Create a free cluster on Atlas
2. Create a database user with read/write access
3. Add `0.0.0.0/0` to IP allowlist (for Render's dynamic IPs)
4. Copy the connection string to `MONGODB_URI`

---

## Local Development

### Backend
```bash
cd backend
npm install
cp .env.example .env   # Fill in your values
npm run dev            # Starts with nodemon on port 5000
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env   # Set VITE_API_URL=http://localhost:5000/api
npm run dev            # Starts Vite dev server on port 5173
```

---

## AI Tool Usage

This project was scaffolded with AI assistance in the following areas:

- **Initial architecture planning**: Claude helped structure the folder layout following MVC + service layer patterns for a MERN stack
- **Boilerplate generation**: Repetitive code like CRUD controllers, validation rules, and Tailwind component classes were generated with AI assistance, then reviewed and customized
- **Security review**: AI was used to cross-check JWT flow correctness and cookie security attributes (httpOnly, SameSite, Secure)
- **Error handling**: The global error middleware's error-type detection (Mongoose errors, Multer errors, JWT errors) was refined with AI suggestions
- **README structure**: This README outline was generated with AI then populated with project-specific details

All AI-generated code was reviewed, understood, and adapted for the project's specific needs. No code was used blindly.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, React Router v6 |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Auth | JWT (access + refresh), bcryptjs |
| Images | Cloudinary, Multer |
| HTTP Client | Axios (with interceptors) |
| Validation | express-validator |
| Deployment | Vercel (FE), Render (BE), MongoDB Atlas |
