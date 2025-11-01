"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
exports.config = {
    // Server
    port: parseInt(process.env.PORT || '3000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    // Database
    database: {
        url: process.env.DATABASE_URL || 'postgresql://minimeai:minimeai_dev_password@localhost:5432/minimeai_dev',
    },
    // Redis
    redis: {
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
    },
    // JWT
    jwt: {
        secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    },
    // AI Provider
    ai: {
        provider: process.env.AI_PROVIDER || 'gemini',
        apiKey: process.env.OPENAI_API_KEY || '',
        geminiApiKey: process.env.GEMINI_API_KEY || '',
        model: process.env.AI_MODEL || 'gemini-pro',
    },
    // CORS
    cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
        credentials: true,
    },
    // Docker
    docker: {
        enabled: process.env.DOCKER_ENABLED === 'true',
        timeout: parseInt(process.env.DOCKER_TIMEOUT || '30000', 10),
    },
};
//# sourceMappingURL=index.js.map