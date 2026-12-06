'use strict';

/* 统一处理音质探测、实际档位识别、去重与排序。 */
const QUALITY_ORDER = ['master', 'flac', '320k', '128k', '96k', 'low', 'hires', 'atmos'];

function normalizeQuality(value, fallback) {
  const quality = String(value == null ? '' : value).trim().toLowerCase();
  return quality || fallback || '';
}

function positiveNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function pickNumber(primary, secondary) {
  return positiveNumber(primary) || positiveNumber(secondary);
}

function qualityRank(quality) {
  const index = QUALITY_ORDER.indexOf(quality);
  return index < 0 ? QUALITY_ORDER.length : index;
}

function errorMessage(error) {
  return (error && error.message) || String(error || '未知错误');
}

/**
 * 始终先请求 master，再请求曲目元数据声明的其他档位。
 * resolveMedia(quality) 由 provider 的 media.resolve 提供。
 */
async function resolveTrackQualities(entity, resolveMedia) {
  const advertised = (entity && entity.qualities) || {};
  const requests = ['master'];
  for (const key of Object.keys(advertised)) {
    const quality = normalizeQuality(key);
    if (quality && !requests.includes(quality)) requests.push(quality);
  }

  const byQuality = new Map();
  const errors = [];

  for (const requested of requests) {
    let resolved;
    try {
      resolved = await resolveMedia(requested);
    } catch (error) {
      errors.push({ quality: requested, error: errorMessage(error) });
      continue;
    }

    if (!resolved || resolved.encrypted === true) {
      errors.push({ quality: requested, error: '该档位返回了加密音频，未加入下载列表' });
      continue;
    }
    if (!resolved.url || typeof resolved.url !== 'string') {
      errors.push({ quality: requested, error: '该档位未返回音频地址' });
      continue;
    }

    /* 网关可能把请求的档位回退为其他档位，必须以 actual_code 映射后的 quality 为准。 */
    const actual = normalizeQuality(resolved.quality, requested);
    const actualMeta = advertised[actual] || (actual === requested ? advertised[requested] : {}) || {};
    const track = {
      quality: actual,
      url: resolved.url,
      size: pickNumber(resolved.size, actualMeta.size),
      bitrate: pickNumber(resolved.bitrate, actualMeta.bitrate),
      format: resolved.format || actualMeta.format || null,
    };
    if (resolved.actualCode) track.actualCode = resolved.actualCode;
    if (actual !== requested) track.fallbackFrom = requested;

    const existing = byQuality.get(actual);
    /* 同一实际档位只保留一条；精确请求优先于其他档位回退得到的结果。 */
    if (!existing || (existing.requested !== actual && requested === actual)) {
      byQuality.set(actual, { requested, track });
    }
  }

  const tracks = Array.from(byQuality.values(), (entry) => entry.track);
  tracks.sort((a, b) => {
    const rank = qualityRank(a.quality) - qualityRank(b.quality);
    if (rank) return rank;
    const sizeDifference = (b.size || 0) - (a.size || 0);
    if (sizeDifference) return sizeDifference;
    return a.quality.localeCompare(b.quality);
  });

  return { tracks, errors };
}

module.exports = {
  QUALITY_ORDER,
  qualityRank,
  resolveTrackQualities,
};
