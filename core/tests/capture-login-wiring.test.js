const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');

function read(relative) {
    return fs.readFileSync(path.join(ROOT, relative), 'utf8');
}

test('admin boot embeds the capture core and mounts capture routes', () => {
    const source = read('core/src/controllers/admin/index.ts');
    assert.match(source, /createCaptureCore/);
    assert.match(source, /mountCaptureRoutes/);
    assert.match(source, /startEmbeddedCaptureService\(\)/);
    assert.match(source, /stopEmbeddedCaptureService/);
});

test('capture certificate download stays public while capture APIs use admin auth', () => {
    const auth = read('core/src/controllers/admin/auth-routes.ts');
    assert.match(auth, /public\/capture-certificate/);
    assert.match(auth, /authRequired/);

    const routes = read('core/src/controllers/admin/capture-routes.ts');
    assert.match(routes, /public\/capture-certificate/);
    assert.match(routes, /isCertificateTokenValid/);
});

test('capture config persists through the global store and typed config', () => {
    assert.match(read('core/src/types/config.ts'), /interface CaptureConfig/);
    assert.match(read('core/src/types/config.ts'), /captureConfig: CaptureConfig/);
    assert.match(read('core/src/models/store/shared-state.ts'), /DEFAULT_CAPTURE_CONFIG/);
    assert.match(read('core/src/models/store/shared-state.ts'), /normalizeCaptureConfig/);
    assert.match(read('core/src/models/store/global-config.ts'), /function getCaptureConfig/);
    assert.match(read('core/src/models/store/global-config.ts'), /function setCaptureConfig/);
    assert.match(read('core/src/models/store/index.ts'), /getCaptureConfig: globalConfig\.getCaptureConfig/);
    assert.match(read('core/src/models/store/index.ts'), /setCaptureConfig: globalConfig\.setCaptureConfig/);
});

test('capture route adapts to the single-admin account model', () => {
    const routes = read('core/src/controllers/admin/capture-routes.ts');
    assert.match(routes, /store\.addOrUpdateAccount/);
    assert.match(routes, /syncCapturedClientVersion/);
    assert.match(routes, /scheduleQqFriendCollection/);
    assert.match(routes, /provider\.startAccount/);
    assert.doesNotMatch(routes, /requireAdminRole\(/);
    assert.doesNotMatch(routes, /userStore\./);
});

test('friend GID extractor resolves protos through runtime resource paths', () => {
    const source = read('core/src/capture/friend-extractor.js');
    assert.match(source, /getResourcePath\('proto', 'game\.proto'\)/);
    assert.match(source, /getResourcePath\('proto', 'friendpb\.proto'\)/);
});

test('web exposes the capture tab and admin capture settings panel', () => {
    const modal = read('web/src/components/AccountModal.vue');
    assert.match(modal, /抓包登录/);
    assert.match(modal, /\/api\/capture\/sessions/);
    assert.match(modal, /certificateUrl/);

    const settings = read('web/src/views/Settings.vue');
    assert.match(settings, /AdminCapturePanel/);
    assert.match(settings, /loadCaptureConfig/);

    const composable = read('web/src/composables/useAdminSystemConfig.ts');
    assert.match(composable, /interface CaptureConfig/);
    assert.match(composable, /\/api\/admin\/capture-config/);

    const panel = read('web/src/components/admin/AdminCapturePanel.vue');
    assert.match(panel, /保存抓包配置/);
    assert.match(panel, /autoImportQqGids/);
});

test('capture deployment opens the proxy port and declares node-forge', () => {
    assert.match(read('docker-compose.yml'), /18000:18000/);
    assert.match(read('docker-compose.yml'), /CAPTURE_ADVERTISE_IPS/);
    assert.match(read('core/package.json'), /"node-forge"/);
    assert.match(read('pnpm-lock.yaml'), /node-forge/);
});
