'use strict';
/* ---------------------------------------------------------------------------
 * 汽水音乐分享链接解析 + 下载站
 *
 * 零依赖（只用 Node 内置模块，Node >= 18 即可运行）：
 *   node server.js            默认监听 0.0.0.0:8080
 *   PORT=9000 node server.js
 *
 * 业务逻辑直接复用「去混淆还原版」provider：
 *   ../../qishui-molan-v1.3.0-解混淆.js
 * 本文件只做三件事：HTTP 路由 / 静态资源 / 音频代理（带 Range）
 * ------------------------------------------------------------------------- */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const { loadProvider, makeCtx, httpRequest, PROVIDER_PATH, GATEWAY_URL, GATEWAY_KEY, UA_PC } = require('./lib/provider-host');
const { resolveTrackQualities } = require('./lib/quality-resolver');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

/* ------------------------------ 小工具 ------------------------------ */
function sendJson(res, code, obj) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    /* 允许静态站跨域调用（例如静态站用 ?api=<本服务> 展开短链） */
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  });
  res.end(body);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > (limit || 64 * 1024)) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
/** 只允许 http/https，且不得指向内网地址（避免被当成开放代理） */
function isSafeRemoteUrl(raw) {
  let u;
  try {
    u = new URL(String(raw));
  } catch (e) {
    return false;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  const h = u.hostname.toLowerCase();
  if (h === 'localhost' || h === '0.0.0.0' || h === '::1') return false;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h)) return false;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return false;
  if (/^169\.254\./.test(h) || h.endsWith('.local') || h.endsWith('.internal')) return false;
  return true;
}
function sanitizeFilename(name, fallback) {
  let s = String(name || '').replace(/[\\/:*?"<>|\r\n\t]/g, '_').trim();
  if (!s) s = fallback || 'audio';
  if (s.length > 120) s = s.slice(0, 120);
  return s;
}
/* Content-Disposition 的 ASCII 回退字段只能是 Latin-1，中文名必须放 filename* */
function asciiFallback(name) {
  const s = String(name || '')
    .replace(/[^\x20-\x7E]/g, '_')
    .replace(/["\\]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return s || 'audio';
}
function extOf(format, quality) {
  const f = String(format || '').toLowerCase();
  if (f.includes('flac')) return 'flac';
  if (f.includes('m4a') || f.includes('aac') || f.includes('mp4')) return 'm4a';
  if (f.includes('wav')) return 'wav';
  if (f.includes('ogg')) return 'ogg';
  if (f.includes('mp3')) return 'mp3';
  return quality === 'master' ? 'mp3' : 'm4a';
}

/* ------------------------------ 业务 ------------------------------ */
function newCtx() {
  return makeCtx();
}

/* 从任意文本里摘出 http(s) 链接 */
function firstUrl(raw) {
  const m = String(raw || '').match(/https?:\/\/[^\s"'<>\\，。；、]+/i);
  return m ? m[0] : String(raw || '').trim();
}

/* 短链展开：服务端跟随重定向，拿到 track_id
 * 例：https://qishui.douyin.com/s/iX7WJ2W2/ -> 302 ->
 *     https://music.douyin.com/qishui/share/track?track_id=7512772704484722704
 * 浏览器端做不到（该 302 没有 CORS 头），必须服务端做。 */
async function expandShareUrl(raw) {
  let cur = firstUrl(raw);
  if (!/^https?:\/\//i.test(cur)) return null;
  for (let i = 0; i < 6; i++) {
    let res;
    try {
      res = await httpRequest({
        url: cur,
        method: 'GET',
        headers: { 'User-Agent': UA_PC, Accept: 'text/html,application/xhtml+xml,*/*' },
        responseType: 'text',
        maxRedirects: 0,
        timeoutMs: 15000,
      });
    } catch (e) {
      return null;
    }
    const loc = res && res.headers && (res.headers.location || res.headers.Location);
    if (res && res.status >= 300 && res.status < 400 && typeof loc === 'string' && loc) {
      let next;
      try {
        next = new URL(loc, cur).href;
      } catch (e) {
        return null;
      }
      const direct = extractTrackId(next);
      if (direct) return { id: direct, finalUrl: next };
      cur = next;
      continue;
    }
    const body = res && typeof res.body === 'string' ? res.body : '';
    const id = extractTrackId(body) || extractTrackId(cur);
    if (id) return { id, finalUrl: cur };
    return null;
  }
  const id = extractTrackId(cur);
  return id ? { id, finalUrl: cur } : null;
}

/* 从文本中抽 track_id（与还原版 provider 的 extractTrackId 同规则） */
function extractTrackId(raw) {
  if (typeof raw === 'number') return Number.isSafeInteger(raw) && raw > 0 ? String(raw) : null;
  if (typeof raw !== 'string') return null;
  const v = raw.trim();
  if (!v) return null;
  let m = /(?:track_id|trackid|item_id|itemid|music_id|musicid|song_id|songid)[^0-9]{0,8}([0-9]{10,25})/i.exec(v);
  if (m) return m[1];
  m = /(?:^|[^0-9])([0-9]{15,25})(?:[^0-9]|$)/.exec(v);
  if (m) return m[1];
  if (/^[0-9]{10,25}$/.test(v)) return v;
  return null;
}

/** 解析分享链接 -> 曲目 + 各音质直链 */
async function resolveShare(input) {
  const { handlers } = loadProvider();
  const ctx = newCtx();
  const raw = String(input || '').trim();
  if (!raw) throw new Error('请输入汽水音乐分享链接');

  /* 分享文案里通常混着口令与链接，先把 URL 摘出来 */
  const m = raw.match(/https?:\/\/[^\s"'<>\\，。；、]+/i);
  const candidate = m ? m[0] : raw;

  let link = null;
  try {
    link = await handlers.links.resolve({ url: candidate }, ctx);
  } catch (e) {
    link = null;
  }
  if (!link || !link.id) {
    /* 兜底：服务端跟随重定向展开短链 */
    const expanded = await expandShareUrl(candidate);
    if (expanded && expanded.id) link = { id: expanded.id, type: 'music' };
  }
  if (!link || !link.id) {
    throw Object.assign(new Error('没能从这段内容里认出汽水音乐歌曲 ID，请确认是 track 分享链接'), {
      code: 'link_invalid',
    });
  }
  const entity = await handlers.entities.get({ entity: { id: link.id } }, ctx);
  if (!entity) {
    throw Object.assign(new Error('未找到该汽水音乐歌曲'), { code: 'track_unavailable' });
  }
  /* 元数据可能漏列 master，因此无论 qualities 是否声明都先独立探测 Q01。
     若网关回退到其他档位，则按实际音质标注、去重，避免把 320k 误标成 master。 */
  const resolved = await resolveTrackQualities(entity, (quality) =>
    handlers.media.resolve({ entity: { id: entity.id }, quality }, ctx),
  );
  const tracks = resolved.tracks.map((track) =>
    Object.assign({}, track, { ext: extOf(track.format, track.quality) }),
  );
  return {
    id: entity.id,
    title: entity.title || '',
    artist: entity.artist || '',
    album: entity.album || '',
    artwork: entity.artwork || '',
    duration: typeof entity.duration === 'number' ? entity.duration : null,
    providerData: entity.providerData || null,
    via: '直连网关',
    shareUrl:
      'https://music.douyin.com/qishui/share/track?track_id=' +
      encodeURIComponent(entity.id) +
      '&hybrid_sdk_version=bullet&auto_play_bgm=1',
    tracks,
    masterAvailable: tracks.some((track) => track.quality === 'master'),
    qualityErrors: resolved.errors,
  };
}

/* ------------------------------ 路由 ------------------------------ */
async function handleApi(req, res, url) {
  const p = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Max-Age': '86400',
    });
    return res.end();
  }

  if (p === '/api/health') {
    const { manifest } = loadProvider();
    return sendJson(res, 200, {
      ok: true,
      provider: path.basename(PROVIDER_PATH),
      gateway: GATEWAY_URL,
      keyConfigured: Boolean(GATEWAY_KEY),
      manifestName: manifest && manifest.name,
      supportedSources: manifest && manifest.supportedSources,
    });
  }

  if (p === '/api/resolve' && req.method === 'POST') {
    let payload = {};
    try {
      payload = JSON.parse((await readBody(req)) || '{}');
    } catch (e) {
      return sendJson(res, 400, { ok: false, error: '请求体不是合法 JSON' });
    }
    try {
      const data = await resolveShare(payload.url || payload.link || payload.id);
      return sendJson(res, 200, { ok: true, data });
    } catch (e) {
      const code = e && e.code ? e.code : 'resolve_failed';
      return sendJson(res, code === 'link_invalid' ? 400 : 502, {
        ok: false,
        error: (e && e.message) || String(e),
        code,
      });
    }
  }

  if (p === '/api/search') {
    const q = (url.searchParams.get('q') || '').trim();
    const limit = parseInt(url.searchParams.get('limit') || '30', 10);
    if (!q) return sendJson(res, 400, { ok: false, error: '缺少搜索关键词' });
    try {
      const { handlers } = loadProvider();
      const ctx = newCtx();
      const r = await handlers.search({ kind: 'music', query: q, limit }, ctx);
      const items = (r && r.items) || [];
      return sendJson(res, 200, {
        ok: true,
        data: { items, total: r && r.total, nextCursor: r && r.nextCursor },
      });
    } catch (e) {
      return sendJson(res, 502, { ok: false, error: (e && e.message) || String(e) });
    }
  }

  if (p === '/api/expand') {
    const target = url.searchParams.get('url') || '';
    if (!target) return sendJson(res, 400, { ok: false, error: '缺少 url' });
    try {
      const data = await expandShareUrl(target);
      if (!data) return sendJson(res, 404, { ok: false, error: '无法展开该链接' });
      return sendJson(res, 200, { ok: true, data });
    } catch (e) {
      return sendJson(res, 502, { ok: false, error: (e && e.message) || String(e) });
    }
  }

  if (p === '/api/lyrics') {
    const id = url.searchParams.get('id') || '';
    if (!id) return sendJson(res, 400, { ok: false, error: '缺少 id' });
    try {
      const { handlers } = loadProvider();
      const ctx = newCtx();
      const lyric = await handlers.lyrics.get({ entity: { id } }, ctx);
      return sendJson(res, 200, { ok: true, data: lyric });
    } catch (e) {
      return sendJson(res, 200, { ok: true, data: null, error: (e && e.message) || String(e) });
    }
  }

  if (p === '/api/audio') {
    const target = url.searchParams.get('u') || '';
    const name = url.searchParams.get('name') || '';
    const quality = url.searchParams.get('q') || '';
    if (!isSafeRemoteUrl(target)) {
      return sendJson(res, 400, { ok: false, error: '非法音频地址' });
    }
    const ext = extOf(url.searchParams.get('format'), quality);
    const baseName = sanitizeFilename(name, 'track');
    const filename = baseName + '.' + ext;
    let upstream;
    try {
      const headers = {
        'User-Agent': UA_PC,
        Referer: 'https://music.douyin.com/',
        Accept: '*/*',
      };
      const range = req.headers.range;
      if (range) headers.Range = range;
      upstream = await fetch(target, { headers });
    } catch (e) {
      return sendJson(res, 502, { ok: false, error: '拉取音频失败：' + ((e && e.message) || e) });
    }
    const inline = url.searchParams.get('dl') === '0';
    const outHeaders = {
      'Content-Type': upstream.headers.get('content-type') || 'application/octet-stream',
      'Accept-Ranges': upstream.headers.get('accept-ranges') || 'bytes',
      'Cache-Control': 'no-store',
      'Content-Disposition':
        (inline ? 'inline; ' : 'attachment; ') +
        'filename="' +
        asciiFallback(baseName) +
        '.' +
        ext +
        '"; filename*=UTF-8\'\'' +
        encodeURIComponent(filename),
    };
    const len = upstream.headers.get('content-length');
    if (len) outHeaders['Content-Length'] = len;
    const rng = upstream.headers.get('content-range');
    if (rng) outHeaders['Content-Range'] = rng;
    res.writeHead(upstream.status, outHeaders);
    if (upstream.body) {
      const s = Readable.fromWeb(upstream.body);
      s.on('error', () => res.destroy());
      s.pipe(res);
    } else {
      res.end();
    }
    return undefined;
  }

  return sendJson(res, 404, { ok: false, error: '未知接口' });
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = path.join(PUBLIC_DIR, path.normalize(rel).replace(/^(\.\.[\/\\])+/, ''));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    return sendJson(res, 403, { ok: false, error: '越权访问' });
  }
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }
    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
    fs.createReadStream(filePath).pipe(res);
  });
  return undefined;
}

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  } catch (e) {
    res.writeHead(400);
    return res.end('bad request');
  }
  if (url.pathname.startsWith('/api/')) {
    Promise.resolve(handleApi(req, res, url)).catch((e) => {
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: (e && e.message) || String(e) });
      else res.destroy();
    });
    return undefined;
  }
  return serveStatic(req, res, url);
});

server.listen(PORT, HOST, () => {
  const { manifest } = loadProvider();
  console.log('[汽水下载站] 已启动  http://' + HOST + ':' + PORT);
  console.log('[provider]  ' + PROVIDER_PATH);
  console.log('[gateway]  ' + GATEWAY_URL);
  console.log('[manifest] ' + JSON.stringify(manifest && manifest.name));
});
