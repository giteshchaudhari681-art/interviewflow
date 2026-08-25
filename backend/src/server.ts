// Rate limiting
// Request body validation
// Input sanitization & injection awareness
// OAuth / 3rd-party login
// Aggregation pipelines
// Filtering, ordering, grouping

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { Server } from 'socket.io';
import rateLimit from 'express-rate-limit';

import { errorHandler } from './middleware/errorHandler';
import { connectRedis, getRedisStatus } from './services/redis';
import { connectMongoDB, getMongoStatus } from './db/mongoose';
import { checkPostgresConnection } from './db/prisma';

// Route Controllers
import { register, login, oauthLogin, getMe } from './controllers/auth';
import { createInterview, getInterviews, getInterviewById, updateInterview, deleteInterview, generateQuestions } from './controllers/interview';
import { fetchChallenge } from './controllers/external';
import { verifyPayment } from './controllers/payment';
import { 
  getEventLoopDiagnostic, 
  getAsyncAwaitDiagnostic, 
  getHoistingDiagnostic, 
  getSystemDesignDiagnostic, 
  getSqlJoinsDiagnostic,
  getSqlAnalyticsDiagnostic,
  getMongoAggregationDiagnostic
} from './controllers/diagnostics';
import { uploadResume, uploadMiddleware } from './controllers/upload';

// Sockets & Jobs
import { setupInterviewSockets } from './sockets/interview';
import { initCronJobs } from './jobs/cleanup';

// Middleware
import { authenticate } from './middleware/auth';
import { validate } from './middleware/validate';
import { sanitizeInputs } from './middleware/sanitizer';

// Validation Schemas
import { registerSchema, loginSchema, createInterviewSchema, updateInterviewSchema } from './utils/validation';
import { generateQuestionsInputSchema } from './utils/aiValidation';
import { validateEnv } from './config/env';

validateEnv();

const app = express();
const PORT = process.env.PORT || 5000;

// Rate limiting: Express rate limiting security controls
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

const strictLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
});

import { createRequestLogger } from './middleware/requestLogger';

// Middleware
app.use(helmet());
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: '10kb' }));

// Input sanitization & injection awareness: Apply input sanitization middleware globally
app.use(sanitizeInputs);
app.use('/api', apiLimiter);

app.use(createRequestLogger('API'));

// Health Check API
app.get('/api/health', async (req, res) => {
  const postgresStatus = await checkPostgresConnection();
  const mongoStatus = getMongoStatus();
  const redisStatus = getRedisStatus();

  res.json({
    status: 'ok',
    service: 'interviewflow-api',
    dependencies: {
      postgres: postgresStatus,
      mongodb: mongoStatus,
      redis: redisStatus,
    }
  });
});

// Auth Routes (Request body validation & Password hashing & OAuth / 3rd-party login)
app.post('/api/auth/register', strictLimiter, validate(registerSchema), register);
app.post('/api/auth/login', strictLimiter, validate(loginSchema), login);
// OAuth / 3rd-party login: Dedicated endpoint
app.post('/api/auth/oauth', strictLimiter, oauthLogin);
app.get('/api/auth/me', authenticate, getMe);

// User Profile Routes
app.post('/api/users/upload-resume', strictLimiter, authenticate, (req, res, next) => {
  uploadMiddleware.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
}, uploadResume);

// Interview Routes
app.post('/api/interviews', authenticate, validate(createInterviewSchema), createInterview);
app.get('/api/interviews', authenticate, getInterviews);
app.get('/api/interviews/:id', authenticate, getInterviewById);
app.patch('/api/interviews/:id', authenticate, validate(updateInterviewSchema), updateInterview);
app.delete('/api/interviews/:id', authenticate, deleteInterview);
app.post('/api/interviews/:id/generate-questions', strictLimiter, authenticate, validate(generateQuestionsInputSchema), generateQuestions);

// External Routes
app.get('/api/external/challenge', fetchChallenge);

// Payment Routes
app.post('/api/payments/verify', strictLimiter, authenticate, verifyPayment);

// Diagnostic Routes
app.get('/api/diagnostics/event-loop', getEventLoopDiagnostic);
app.get('/api/diagnostics/async-await', getAsyncAwaitDiagnostic);
app.get('/api/diagnostics/hoisting', getHoistingDiagnostic);
app.get('/api/diagnostics/system-design', getSystemDesignDiagnostic);
app.get('/api/diagnostics/sql-joins', getSqlJoinsDiagnostic);

// Filtering, ordering, grouping (SQL Postgres)
app.get('/api/diagnostics/sql-analytics', getSqlAnalyticsDiagnostic);

// Aggregation pipelines (NoSQL Mongo)
app.get('/api/diagnostics/mongo-aggregation', getMongoAggregationDiagnostic);

// Error Handling Middleware
app.use(errorHandler);

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:3000',
    credentials: true,
  }
});

setupInterviewSockets(io);

const startServer = async () => {
  console.log('Starting API Server...');
  await connectMongoDB();
  await connectRedis();
  initCronJobs();

  httpServer.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();
