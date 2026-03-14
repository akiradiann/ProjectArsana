# Backend - Authentication Module

Backend API untuk sistem autentikasi berbasis JWT dengan Express dan Prisma.

## 🚀 Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` ke `.env` dan sesuaikan konfigurasi:
```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secret key untuk JWT (gunakan string random yang kuat)
- `PORT`: Port server (default: 3001)
- `FRONTEND_URL`: URL frontend untuk CORS

### 3. Setup Database
```bash
npx prisma generate
npx prisma migrate dev
```

### 4. Create Initial User
Gunakan script untuk membuat user pertama:
```bash
npm run create-user
```

Masukkan username, nama lengkap, dan password saat diminta.

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/          # Database configuration
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Express middleware (auth, error handling)
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── validation/      # Zod schemas
│   ├── scripts/         # Utility scripts
│   └── index.ts         # Main app entry point
├── prisma/
│   └── schema.prisma    # Database schema
└── package.json
```

## 🔐 Authentication API

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "user123",
  "password": "password123"
}
```

Response:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "username": "user123",
      "name": "John Doe",
      "createdAt": "2026-01-13T10:00:00.000Z"
    }
  }
}
```

JWT token akan disimpan dalam HTTP-only cookie dengan nama `token`.

### Logout
```http
POST /api/auth/logout
```

### Get Current User
```http
GET /api/auth/me
```

Requires authentication (cookie harus ada).

### Check Authentication Status
```http
GET /api/auth/check
```

Response jika authenticated:
```json
{
  "success": true,
  "data": {
    "authenticated": true,
    "user": { ... }
  }
}
```

## 🛠️ Development

### Run Development Server
```bash
npm run dev
```

Server akan berjalan di `http://localhost:3001` dengan auto-reload.

### Build for Production
```bash
npm run build
npm start
```

## 👤 User Management

User **tidak dapat** mendaftar sendiri. User hanya dapat ditambahkan oleh admin melalui:

1. **Script CLI** (recommended):
   ```bash
   npm run create-user
   ```

2. **Direct Database Access**:
   ```sql
   INSERT INTO users (username, password, name)
   VALUES ('username', '$hashed_password', 'Full Name');
   ```
   
   Password harus di-hash dengan bcrypt (salt rounds: 10).

## 🔒 Security Features

- ✅ JWT authentication dengan HTTP-only cookies
- ✅ Password hashing dengan bcrypt (10 salt rounds)
- ✅ CORS protection
- ✅ Helmet security headers
- ✅ Request validation dengan Zod
- ✅ Error handling middleware
- ✅ Token expiration (24 jam)

## 📝 Available Scripts

- `npm run dev` - Start development server dengan auto-reload
- `npm run build` - Build untuk production
- `npm start` - Run production server
- `npm run create-user` - Create new user via CLI
- `npx prisma studio` - Open Prisma Studio (database GUI)
- `npx prisma migrate dev` - Create new migration
