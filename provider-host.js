'use strict';
/* ---------------------------------------------------------------------------
 * 把「去混淆还原版」provider 装进真实网络宿主
 *
 * 还原版契约（实测，非落雪框架）：
 *   module.exports = { manifest, handlers }
 *   ctx = { http: { request(cfg) }, settings: { baseUrl, key } }
 *   cfg = { url, method, headers, responseType, timeoutMs, maxRedirects }
 *   返回 = { status, headers, body }     body 为字符串
 * ------------------------------------------------------------------------- */
const fs = require('fs');
const path = require('path');

/* 优先用站内自带副本（自包含），否则回退到上一级目录里的交付文件 */
const CANDIDATES = [
  process.env.QISHUI_PROVIDER,
  path.join(__dirname, '..', 'provider', 'qishui-molan-v1.3.0-解混淆.js'),
  path.join(__dirname, '..', '..', 'qishui-molan-v1.3.0-解混淆.js'),
].filter(Boolean);

const PROVIDER_PATH = CANDIDATES.find((p) => {
  try {
    return fs.statSync(p).isFile();
  } catch (e) {
    return false;
  }
});

if (!PROVIDER_PATH) {
  throw new Error(
    '找不到 provider 文件（qishui-molan-v1.3.0-解混淆.js）。' +
      '请把它放到 ' + path.join(__dirname, '..', 'provider') + '，或用环境变量 QISHUI_PROVIDER 指定。',
  );
}

const GATEWAY_URL = process.env.QISHUI_GATEWAY || 'http://molan.guoyue2010.cn/qishui2.php';
const GATEWAY_KEY = process.env.QISHUI_KEY || 'molan';

const UA_PC =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

let cached = null;
function loadProvider() {
  if (!cached) {
    const mod = require(PROVIDER_PATH);
    if (!mod || !mod.handlers) throw new Error('provider 模块未导出 handlers');
    cached = mod;
  }
  return cached;
}

/** 真实 HTTP：把还原版要求的 { status, headers, body } 契约喂给它 */
async function httpRequest(cfg) {
  const method = String(cfg.method || 'GET').toUpperCase();
  const timeoutMs = Number(cfg.timeoutMs) > 0 ? Number(cfg.timeoutMs) : 20000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(cfg.url, {
      method,
      headers: Object.assign({ 'User-Agent': UA_PC }, cfg.headers || {}),
      body: cfg.body,
      redirect: Number(cfg.maxRedirects) > 0 ? 'follow' : 'manual',
      signal: ctrl.signal,
    });
    const headers = {};
    res.headers.forEach((v, k) => {
      headers[String(k).toLowerCase()] = v;
    });
    let body = '';
    if (cfg.responseType === 'buffer' || cfg.responseType === 'arraybuffer') {
      body = Buffer.from(await res.arrayBuffer());
    } else {
      body = await res.text();
    }
    return { status: res.status, headers, body };
  } finally {
    clearTimeout(timer);
  }
}

function makeCtx() {
  return {
    http: { request: httpRequest },
    settings: { baseUrl: GATEWAY_URL, key: GATEWAY_KEY },
  };
}

module.exports = {
  loadProvider,
  makeCtx,
  httpRequest,
  PROVIDER_PATH,
  GATEWAY_URL,
  GATEWAY_KEY,
  UA_PC,
};
