export declare const config: {
    port: number;
    nodeEnv: string;
    database: {
        url: string;
    };
    redis: {
        url: string;
        host: string;
        port: number;
    };
    jwt: {
        secret: string;
        expiresIn: string;
    };
    ai: {
        provider: string;
        apiKey: string;
        geminiApiKey: string;
        model: string;
    };
    cors: {
        origin: string;
        credentials: boolean;
    };
    docker: {
        enabled: boolean;
        timeout: number;
    };
};
//# sourceMappingURL=index.d.ts.map