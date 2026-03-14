# 🚀 Backend Setup Guide

## Prerequisites
- Node.js 18+
- PostgreSQL database
- pnpm (or npm)

## Quick Start

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Setup Environment
```bash
cp .env.example .env
```

Edit `.env` dengan konfigurasi Anda:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/dbname"
JWT_SECRET="your-secret-key-here"
PORT=3001
NODE_ENV=development
FRONTEND_URL="http://localhost:3000"
```

### 3. Setup Database
```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init
```

### 4. Create First User
```bash
pnpm run create-user
```

### 5. Start Development Server
```bash
pnpm run dev
```

Server akan berjalan di `http://localhost:3001`

## 📝 Available Commands

- `pnpm run dev` - Start development server with auto-reload
- `pnpm run build` - Build for production
- `pnpm start` - Run production server
- `pnpm run create-user` - Create new user (CLI)

## 🔍 Troubleshooting

### Error: Cannot find module
Pastikan semua dependencies sudah terinstall:
```bash
pnpm install
```

### Database Connection Error
1. Pastikan PostgreSQL berjalan
2. Cek `DATABASE_URL` di `.env`
3. Test koneksi: `npx prisma db push`

### Prisma Client Not Generated
```bash
npx prisma generate
```

## 📡 API Endpoints

### Health Check
```
GET /health
```

### Authentication
```
POST   /api/auth/login    - Login
POST   /api/auth/logout   - Logout
GET    /api/auth/me       - Get current user (protected)
GET    /api/auth/check    - Check auth status
```

## 🔐 Security Features
- JWT authentication dengan HTTP-only cookies
- Password hashing dengan bcrypt (10 salt rounds)
- CORS protection
- Helmet security headers
- Input validation dengan Zod
- Token expiration (24 jam)
