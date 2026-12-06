'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveTrackQualities } = require('../lib/quality-resolver');

function resolverFor(results) {
  const calls = [];
  return {
    calls,
    resolve: async (quality) => {
      calls.push(quality);
      const result = results[quality];
      if (result instanceof Error) throw result;
      if (!result) throw Object.assign(new Error('该档位不可用'), { code: 'quality_unavailable' });
      return result;
    },
  };
}

test('元数据漏列 master 时仍独立探测，并将 master 置于较大文件之前', async () => {
  const entity = {
    id: '1234567890',
    qualities: {
      flac: { size: 9000, bitrate: 1000000, format: 'flac' },
      '320k': { size: 3000, bitrate: 320000, format: 'm4a' },
    },
  };
  const mock = resolverFor({
    master: { quality: 'master', actualCode: 'Q01', url: 'https://cdn.example/master', size: 5000, bitrate: 256000, format: 'mp3' },
    flac: { quality: 'flac', url: 'https://cdn.example/flac' },
    '320k': { quality: '320k', url: 'https://cdn.example/320k' },
  });
  const result = await resolveTrackQualities(entity, mock.resolve);
  assert.deepEqual(mock.calls, ['master', 'flac', '320k']);
  assert.deepEqual(result.tracks.map((track) => track.quality), ['master', 'flac', '320k']);
  assert.equal(result.tracks[0].format, 'mp3');
  assert.equal(result.tracks[0].size, 5000);
});

test('master 请求回退为 320k 时不误标，并由精确 320k 结果去重替换', async () => {
  const entity = { id: '1234567890', qualities: { '320k': { format: 'm4a', size: 3000 } } };
  const mock = resolverFor({
    master: { quality: '320k', actualCode: 'Q06', url: 'https://cdn.example/fallback', format: 'm4a' },
    '320k': { quality: '320k', actualCode: 'Q06', url: 'https://cdn.example/exact', format: 'm4a' },
  });
  const result = await resolveTrackQualities(entity, mock.resolve);
  assert.equal(result.tracks.length, 1);
  assert.equal(result.tracks[0].quality, '320k');
  assert.equal(result.tracks[0].url, 'https://cdn.example/exact');
  assert.equal(result.tracks[0].fallbackFrom, undefined);
});

test('只有 master 请求可用但实际返回 320k 时保留明确的回退下载', async () => {
  const entity = { id: '1234567890', qualities: {} };
  const mock = resolverFor({
    master: { quality: '320k', actualCode: 'Q06', url: 'https://cdn.example/fallback', format: 'm4a', bitrate: 320000 },
  });
  const result = await resolveTrackQualities(entity, mock.resolve);
  assert.equal(result.tracks.length, 1);
  assert.equal(result.tracks[0].quality, '320k');
  assert.equal(result.tracks[0].fallbackFrom, 'master');
  assert.equal(result.tracks[0].format, 'm4a');
});

test('master 不可用不会阻断其他明文音质回退', async () => {
  const entity = { id: '1234567890', qualities: { flac: {}, '128k': {} } };
  const mock = resolverFor({
    master: new Error('源文件不可用'),
    flac: { quality: 'flac', url: 'https://cdn.example/flac', format: 'flac' },
    '128k': { quality: '128k', url: 'https://cdn.example/128k', format: 'm4a' },
  });
  const result = await resolveTrackQualities(entity, mock.resolve);
  assert.deepEqual(result.tracks.map((track) => track.quality), ['flac', '128k']);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].quality, 'master');
});

test('加密 master 响应被排除，其他档位仍保留', async () => {
  const entity = { id: '1234567890', qualities: { '96k': {} } };
  const mock = resolverFor({
    master: { quality: 'master', url: 'https://cdn.example/encrypted', encrypted: true },
    '96k': { quality: '96k', url: 'https://cdn.example/96k', format: 'm4a' },
  });
  const result = await resolveTrackQualities(entity, mock.resolve);
  assert.deepEqual(result.tracks.map((track) => track.quality), ['96k']);
  assert.equal(result.errors[0].quality, 'master');
});
