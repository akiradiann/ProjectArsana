import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pg from 'pg';

import authRoutes from './routes/auth.routes.js';
import letterRoutes from './routes/letter.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import calendarRoutes from './routes/calendar.routes.js';
import userRoutes from './routes/user.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { initCronJobs } from './utils/cron.js';

// ES Modules __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy (required for secure cookies behind proxy, and good for IP tracking)
app.set('trust proxy', 1);

// Middleware
app.use(helmet());
// Allow multiple origins if needed, or specific
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    // Allow any origin for internal deployment usage
    // In production, you might want to restrict this to specific domains/IPs
    return callback(null, true);
  },
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


const PgStore = connectPgSimple(session);
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

app.use(cookieParser());

// Session Middleware
app.use(session({
  store: new PgStore({
    pool,
    tableName: 'session',
    createTableIfMissing: false, // We created it manually via Prisma
  }),
  secret: process.env.SESSION_SECRET || 'super-secret-key-change-in-prod',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // Set to false to allow HTTP (non-SSL) for internal server deployment
    httpOnly: true,
    sameSite: 'lax', // Needed for navigation between pages
    maxAge: 15 * 60 * 60 * 1000, // Default 15 hours, overridden in login
  },
  name: 'sid', // Session ID cookie name
}));

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/letters', letterRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/users', userRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Init Cron Jobs
initCronJobs();

// Error handler (should be last)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
});
