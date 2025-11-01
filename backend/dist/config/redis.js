"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisClient = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
const index_1 = require("./index");
class RedisClient {
    constructor() {
        this.isConnected = false;
        this.client = new ioredis_1.default(index_1.config.redis.url, {
            maxRetriesPerRequest: 3,
            enableReadyCheck: true,
            lazyConnect: true,
        });
        this.client.on('connect', () => {
            console.log('✅ Redis connected successfully');
            this.isConnected = true;
        });
        this.client.on('error', (error) => {
            console.error('❌ Redis connection error:', error);
            this.isConnected = false;
        });
        this.client.on('close', () => {
            console.log('⚠️ Redis connection closed');
            this.isConnected = false;
        });
    }
    async connect() {
        try {
            await this.client.connect();
        }
        catch (error) {
            console.error('Failed to connect to Redis:', error);
            throw error;
        }
    }
    getClient() {
        return this.client;
    }
    isReady() {
        return this.isConnected;
    }
    async disconnect() {
        await this.client.quit();
    }
    // Cache methods
    async get(key) {
        return this.client.get(key);
    }
    async set(key, value, expiresIn) {
        if (expiresIn) {
            await this.client.setex(key, expiresIn, value);
        }
        else {
            await this.client.set(key, value);
        }
    }
    async del(key) {
        await this.client.del(key);
    }
    async exists(key) {
        const result = await this.client.exists(key);
        return result === 1;
    }
    async setJson(key, value, expiresIn) {
        const jsonString = JSON.stringify(value);
        await this.set(key, jsonString, expiresIn);
    }
    async getJson(key) {
        const value = await this.get(key);
        if (!value)
            return null;
        return JSON.parse(value);
    }
}
exports.redisClient = new RedisClient();
//# sourceMappingURL=redis.js.map