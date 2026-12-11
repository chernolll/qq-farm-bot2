import type { AdminContext } from './context';
export {};

/**
 * Admin panel HTTP server orchestrator.
 * Thin wrapper that wires up Express, routes, Socket.IO, and shared context.
 */
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');

const { CONFIG } = require('../../config/config');
const { getResourcePath } = require('../../config/runtime-paths');
const { createModuleLogger } = require('../../services/logger');
const store = require('../../models/store');
const { createCaptureCore } = require('../../capture/index');

const { createAdminContext } = require('./context');
const { mountAuthRoutes } = require('./auth-routes');
const { mountAccountRoutes } = require('./account-routes');
const { mountCaptureRoutes, setEmbeddedCapture } = require('./capture-routes');
const { mountFarmRoutes } = require('./farm-routes');
const { mountFriendRoutes } = require('./friend-routes');
const { mountActivityCenterRoutes } = require('./activity-center-routes');
const { mountCommerceRoutes } = require('./commerce-routes');
const { mountDebugRoutes } = require('./debug-routes');
const { mountUpdateRoutes } = require('./update-routes');
const { mountWxLoginRoutes } = require('./wx-login-routes');
const { mountQqLoginRoutes } = require('./qq-login-routes');
const { mountGiftCodeRoutes } = require('./giftcode-routes');
const { mountCloseFriendRoutes } = require('./close-friend-routes');
const {
    setupSocketIO,
    emitRealtimeStatus: _emitStatus,
    emitRealtimeLog: _emitLog,
    emitRealtimeAccountLog: _emitAccountLog,
} = require('./socket');

const adminLogger = createModuleLogger('admin');

let ctx: AdminContext | null = null;
let embeddedCaptureCore: any = null;

/**
 * 启动嵌入本进程的抓包服务核心。
 * CA 生成与 proto 加载均在后台完成（core.ready）。
 */
function startEmbeddedCaptureService(): any {
    try {
        const captureConfig = store.getCaptureConfig();
        if (captureConfig.enabled !== true) {
            adminLogger.info('抓包服务未启动（enabled=false）');
            return null;
        }
        if (captureConfig.embedded === false) {
            adminLogger.info('抓包服务未嵌入本进程（embedded=false，使用独立服务）');
            return null;
        }
        if (embeddedCaptureCore) return embeddedCaptureCore;
        const captureLog = (level: string, message: string, extra?: any) => {
            const fn = (adminLogger as any)[level] || adminLogger.info;
            fn.call(adminLogger, message, extra);
        };
        const core = createCaptureCore({ log: captureLog });
        embeddedCaptureCore = core;
        setEmbeddedCapture(core);
        core.ready.catch((error: any) => {
            adminLogger.warn('抓包服务嵌入初始化失败', { error: error.message });
        });
        adminLogger.info(`抓包服务已嵌入本进程：手机代理端口 ${Number(core.config?.proxyPortFrom) || 18000}`);
        return core;
    }
    catch (error: any) {
        adminLogger.warn('抓包服务嵌入启动失败', { error: error.message });
        return null;
    }
}

function ensureEmbeddedCaptureService(): any {
    return startEmbeddedCaptureService();
}

async function stopEmbeddedCaptureService(): Promise<void> {
    const core = embeddedCaptureCore;
    embeddedCaptureCore = null;
    setEmbeddedCapture(null);
    if (!core || typeof core.stop !== 'function') return;
    try {
        await core.stop();
    }
    catch (error: any) {
        adminLogger.warn('抓包服务嵌入停止失败', { error: error.message });
    }
}

function startAdminServer(dataProvider: any): void {
    if (ctx) return;

    ctx = createAdminContext(dataProvider);

    const app = express();
    app.set('trust proxy', true);
    app.use(express.json());

    ctx.app = app;

    app.use((req: any, res: any, next: any) => {
        const allowedOrigins: string[] = CONFIG.ALLOWED_ORIGINS || ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'];
        const origin = req.headers.origin;

        if (origin && allowedOrigins.includes(origin)) {
            res.header('Access-Control-Allow-Origin', origin);
        } else if (!origin) {
            res.header('Access-Control-Allow-Origin', '*');
        }

        res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS, PUT');
        res.header('Access-Control-Allow-Headers', 'Content-Type, x-account-id, x-admin-token, x-proxy-api-key, x-proxy-api-url, x-proxy-app-id');
        res.header('Access-Control-Allow-Credentials', 'true');
        res.header('Access-Control-Max-Age', '86400');

        if (req.method === 'OPTIONS') return res.sendStatus(200);
        next();
    });

    const webDist = path.join(__dirname, '../../../../web/dist');
    if (fs.existsSync(webDist)) {
        app.use(express.static(webDist));
    } else {
        adminLogger.warn('web build not found', { webDist });
        app.get('/', (_req: any, res: any) => res.send('web build not found. Please build the web project.'));
    }
    app.use('/game-config', express.static(getResourcePath('gameConfig')));

    // Mount route modules
    mountAuthRoutes(app, ctx);
    mountWxLoginRoutes(app, ctx);
    mountQqLoginRoutes(app, ctx);
    mountFarmRoutes(app, ctx);
    mountFriendRoutes(app, ctx);
    mountAccountRoutes(app, ctx);
    // 面板启动时按配置自动运行抓包服务（默认嵌入本进程）。
    startEmbeddedCaptureService();
    mountCaptureRoutes(app, ctx, {
        logger: adminLogger,
        ensureEmbeddedCaptureService,
        stopEmbeddedCaptureService,
    });
    mountActivityCenterRoutes(app, ctx);
    mountCommerceRoutes(app, ctx);
    mountDebugRoutes(app, ctx);
    mountUpdateRoutes(app, ctx);
    mountGiftCodeRoutes(app, ctx);
    mountCloseFriendRoutes(app, ctx);

    // SPA fallback
    app.get('*', (req: any, res: any) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/game-config')) {
             return res.status(404).json({ ok: false, error: 'Not Found' });
        }
        if (fs.existsSync(webDist)) {
            res.sendFile(path.join(webDist, 'index.html'));
        } else {
            res.status(404).send('web build not found. Please build the web project.');
        }
    });

    const port: number = CONFIG.adminPort || 3007;
    ctx.server = app.listen(port, '0.0.0.0', () => {
        adminLogger.info('admin panel started', { url: `http://localhost:${port}`, port });
    });

    // Setup Socket.IO
    setupSocketIO(ctx);

}

function emitRealtimeStatus(accountId: string, status: any): void {
    if (!ctx) return;
    _emitStatus(ctx, accountId, status);
}

function emitRealtimeLog(entry: any): void {
    if (!ctx) return;
    _emitLog(ctx, entry);
}

function emitRealtimeAccountLog(entry: any): void {
    if (!ctx) return;
    _emitAccountLog(ctx, entry);
}

module.exports = {
    startAdminServer,
    emitRealtimeStatus,
    emitRealtimeLog,
    emitRealtimeAccountLog,
};
