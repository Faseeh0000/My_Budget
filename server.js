import { connectDB, disconnectDB } from './src/config/db.js';
import { env, validateRequiredEnv } from './src/config/env.js';
import app from './src/app.js';

async function startServer() {
  try {
    validateRequiredEnv();
    await connectDB();
    console.log('Connected to MongoDB Atlas');

    const server = app.listen(env.port, () => {
      console.log(`MyBudget backend listening on port ${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
