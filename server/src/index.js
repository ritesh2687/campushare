import 'dotenv/config';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import connectDB from './config/db.js';
import { requireCsrfHeader } from './middlewares/csrf.middleware.js';
import { apiLimiter } from './middlewares/rateLimit.middleware.js';
import './models/InterviewSession.js';
import './models/JobRole.js';
import './models/ResumeScan.js';
import './models/User.js';
import authRoutes from './routes/auth.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import jobRoutes from './routes/job.routes.js';
import scanRoutes from './routes/scan.routes.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-Requested-With'],
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);
app.use('/api', requireCsrfHeader);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'CampusHire API is healthy',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/scans', scanRoutes);
app.use('/api/interviews', interviewRoutes);

app.use((req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const isMulterLimit = err.name === 'MulterError';
  const isValidation = err.name === 'ValidationError';
  const statusCode =
    err.statusCode || (isMulterLimit || isValidation ? 400 : 500);
  const message =
    err.code === 'LIMIT_FILE_SIZE'
      ? 'File size must not exceed 5MB.'
      : process.env.NODE_ENV === 'production' && statusCode === 500
        ? 'Internal Server Error'
        : err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
  });
});

const port = Number(process.env.PORT) || 5000;

connectDB().then(() => {
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
    console.log('Mongo URI loaded:', Boolean(process.env.MONGO_URI));
  });
});
