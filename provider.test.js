'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadProvider } = require('../lib/provider-host');

function makeMockCtx(dataFor) {
  return {
    settings: { baseUrl: 'https://gateway.example/qishui2.php', key: 'test-only' },
    http: {
      request: async (cfg) => {
        const url = new URL(cfg.url);
        const quality = url.searchParams.get('quality');
        const id = url.searchParams.get('id');
        return {
          status: 200,
          headers: {},
          body: JSON.stringify({ code: 0, data: dataFor(id, quality) }),
        };
      },
    },
  };
}

function baseData(overrides) {
  return Object.assign({
    id: '1234567890',
    title: '测试曲目',
    artist: '测试歌手',
    album: '测试专辑',
    cover: '',
    duration: 100,
    playable: true,
    encrypted: false,
    url: 'https://cdn.example/audio',
  }, overrides);
}

test('provider 将 Q01A/Q01B 识别为 master，而不是漏掉源文件元数据', async () => {
  const { handlers } = loadProvider();
  const ctx = makeMockCtx(() => baseData({
    qualities: [
      { code: 'Q01A', playable: true, encrypted: false, size: 5000, bitrate: 256000, vtype: 'mp3' },
      { code: 'Q06', playable: true, encrypted: false, size: 3000, bitrate: 320000, vtype: 'm4a' },
    ],
  }));
  const entity = await handlers.entities.get({ entity: { id: '1234567890' } }, ctx);
  assert.deepEqual(Object.keys(entity.qualities), ['master', '320k']);
  assert.equal(entity.qualities.master.format, 'mp3');
});

test('provider 返回实际 master 档位的码率、格式和大小', async () => {
  const { handlers } = loadProvider();
  const ctx = makeMockCtx(() => baseData({
    actual_code: 'Q01A',
    vtype: 'mp3',
    bitrate: 256000,
    qualities: [
      { code: 'Q01A', playable: true, encrypted: false, size: 5000, bitrate: 256000, vtype: 'mp3' },
    ],
  }));
  const media = await handlers.media.resolve({ entity: { id: '1234567890' }, quality: 'master' }, ctx);
  assert.equal(media.quality, 'master');
  assert.equal(media.actualCode, 'Q01A');
  assert.equal(media.size, 5000);
  assert.equal(media.bitrate, 256000);
  assert.equal(media.format, 'mp3');
});

test('provider 在 Q01 回退为 Q06 时返回 320k 及其实际元数据', async () => {
  const { handlers } = loadProvider();
  const ctx = makeMockCtx(() => baseData({
    actual_code: 'Q06',
    vtype: 'm4a',
    bitrate: 320000,
    qualities: [
      { code: 'Q06', playable: true, encrypted: false, size: 3000, bitrate: 320000, vtype: 'm4a' },
    ],
  }));
  const media = await handlers.media.resolve({ entity: { id: '1234567890' }, quality: 'master' }, ctx);
  assert.equal(media.quality, '320k');
  assert.equal(media.actualCode, 'Q06');
  assert.equal(media.size, 3000);
  assert.equal(media.format, 'm4a');
});
