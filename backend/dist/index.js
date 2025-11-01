"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const config_1 = require("./config");
const redis_1 = require("./config/redis");
const database_1 = require("./config/database");
const routes_1 = __importDefault(require("./routes"));
const errorHandler_1 = require("./middleware/errorHandler");
const templates_1 = require("./services/templates");
const app = (0, express_1.default)();
// Middleware
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)(config_1.config.cors));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, morgan_1.default)(config_1.config.nodeEnv === 'development' ? 'dev' : 'combined'));
// Routes
app.use('/api', routes_1.default);
// 404 handler
app.use(errorHandler_1.notFoundHandler);
// Error handler
app.use(errorHandler_1.errorHandler);
// Server initialization
const startServer = async () => {
    try {
        // Connect to Redis
        await redis_1.redisClient.connect();
        // Test database connection
        await database_1.prisma.$connect();
        console.log('✅ Database connected successfully');
        // Initialize template service
        await templates_1.templateService.initialize();
        const templateStats = templates_1.templateService.getStats();
        console.log(`✅ Template service initialized (${templateStats.totalTemplates} templates loaded)`);
        // Start server
        const server = app.listen(config_1.config.port, () => {
            console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🚀 MinimeAI Backend Server                              ║
║   Because who cares about frontend, right?                ║
║                                                            ║
║   Environment: ${config_1.config.nodeEnv.padEnd(43)}║
║   Port:        ${config_1.config.port.toString().padEnd(43)}║
║   Database:    ✅ Connected                               ║
║   Redis:       ${redis_1.redisClient.isReady() ? '✅ Connected' : '❌ Disconnected'}                              ║
║   Templates:   ✅ ${templateStats.totalTemplates.toString()} loaded${' '.repeat(37 - templateStats.totalTemplates.toString().length)}║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
      `);
        });
    }
    finally {
    }
};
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
;
//# sourceMappingURL=index.js.map