import Redis from 'ioredis';
declare class RedisClient {
    private client;
    private isConnected;
    constructor();
    connect(): Promise<void>;
    getClient(): Redis;
    isReady(): boolean;
    disconnect(): Promise<void>;
    get(key: string): Promise<string | null>;
    set(key: string, value: string, expiresIn?: number): Promise<void>;
    del(key: string): Promise<void>;
    exists(key: string): Promise<boolean>;
    setJson<T>(key: string, value: T, expiresIn?: number): Promise<void>;
    getJson<T>(key: string): Promise<T | null>;
}
export declare const redisClient: RedisClient;
export {};
//# sourceMappingURL=redis.d.ts.map