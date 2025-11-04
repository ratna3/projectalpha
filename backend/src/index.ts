import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { config } from './config';
import { redisClient } from './config/redis';
import { prisma } from './config/database';
import routes from './routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { templateService } from './services/templates';
import { websocketService } from './services/collaboration/websocket.service';

const app: Express = express();

// Create HTTP server for Socket.IO
const httpServer = createServer(app);

// Middleware
app.use(helmet());
app.use(cors(config.cors));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));

// Routes
app.use('/api', routes);

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

// Server initialization
const startServer = async () => {
  try {
    // Connect to Redis
    await redisClient.connect();

    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected successfully');

    // Initialize template service
    await templateService.initialize();
    const templateStats = templateService.getStats();
    console.log(`✅ Template service initialized (${templateStats.totalTemplates} templates loaded)`);

    // Initialize WebSocket server
    websocketService.initializeServer(httpServer);
    console.log('✅ WebSocket server initialized');

    // Start server
    const server = httpServer.listen(config.port, () => {
      console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🚀 MinimeAI Backend Server                              ║
║   Because who cares about frontend, right?                ║
║                                                            ║
║   Environment: ${config.nodeEnv.padEnd(43)}║
║   Port:        ${config.port.toString().padEnd(43)}║
║   Database:    ✅ Connected                               ║
║   Redis:       ${redisClient.isReady() ? '✅ Connected' : '❌ Disconnected'}                              ║
║   Templates:   ✅ ${templateStats.totalTemplates.toString()} loaded${' '.repeat(37 - templateStats.totalTemplates.toString().length)}║
║   WebSocket:   ✅ Ready                                   ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
      `);
    });

    // Graceful shutdown
    const shutdown = async () => {
      console.log('\n⚠️  Shutting down gracefully...');
      server.close(async () => {
        await prisma.$disconnect();
        await redisClient.disconnect();
        console.log('✅ Server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
