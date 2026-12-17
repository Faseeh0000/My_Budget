import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';

import { env } from './config/env.js';
import { sendError, sendSuccess } from './utils/apiResponse.js';
import authRoutes from './routes/authRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import reportRoutes from './routes/reportRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
    })
  );

  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  }

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests. Please try again later.',
    },
  });
  app.use('/api', globalLimiter);

  app.get('/api/health', (_req, res) => {
    return sendSuccess(res, {
      message: 'MyBudget API is running',
      data: {
        status: 'ok',
        environment: env.nodeEnv,
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/expenses', expenseRoutes);
  app.use('/api/budgets', budgetRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/reports', reportRoutes);

  app.use((_req, res) => {
    return sendError(res, {
      statusCode: 404,
      message: 'Route not found',
    });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const statusCode =
      err.statusCode ||
      err.status ||
      (err.name === 'ValidationError' ? 400 : err.code === 11000 ? 409 : err.name === 'CastError' ? 400 : 500);
    const isServerError = statusCode >= 500;
    const message =
      err.name === 'ValidationError'
        ? 'Invalid data'
        : err.code === 11000
          ? 'A record with these details already exists'
          : err.name === 'CastError'
            ? 'Invalid identifier or value'
            : isServerError
              ? 'An unexpected error occurred'
              : err.message || 'An unexpected error occurred';

    return sendError(res, {
      statusCode,
      message,
      errors: err.errors || null,
    });
  });

  return app;
}

const app = createApp();
export default app;
