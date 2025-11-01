"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../config/database");
const redis_1 = require("../config/redis");
const router = (0, express_1.Router)();
router.get('/', async (req, res) => {
    const health = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        services: {
            database: 'unknown',
            redis: 'unknown',
        },
    };
    // Check database
    try {
        await database_1.prisma.$queryRaw `SELECT 1`;
        health.services.database = 'connected';
    }
    catch (error) {
        health.services.database = 'disconnected';
        health.status = 'degraded';
    }
    // Check Redis
    try {
        if (redis_1.redisClient.isReady()) {
            await redis_1.redisClient.get('health-check');
            health.services.redis = 'connected';
        }
        else {
            health.services.redis = 'disconnected';
            health.status = 'degraded';
        }
    }
    catch (error) {
        health.services.redis = 'error';
        health.status = 'degraded';
    }
    const statusCode = health.status === 'ok' ? 200 : 503;
    res.status(statusCode).json(health);
});
exports.default = router;
//# sourceMappingURL=health.js.map