/* ============================================================
 * 本文件为去混淆还原版（字符串已全部内联为明文，控制流已展平，
 * 反调试/自校验代码已移除，标识符已语义化重命名）。
 * 原始文件头注释保留于下。
 * ============================================================ */
// @baka-provider 2
"use strict";

const GATEWAY_URL = "http://molan.guoyue2010.cn/qishui2.php",
  GATEWAY_KEY = "molan",
  VOLCENGINE_SEARCH_URL = "https://api-vehicle.volcengine.com/v2/search/type",
  UA_BYTEAUTO = "com.bytedance.byteautoservice/320001 (Linux; U; Android 11; zh_CN)",
  SEO_TRACK_URL = "https://beta-luna.douyin.com/luna/h5/seo_track",
  UA_IPHONE_SAFARI =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
  QUALITY_SPECS = [
    {
      code: "Q01",
      key: "master",
      kind: "original",
      names: ["master", "original", "q01", "q1", "wav"],
    },
    {
      code: "Q02",
      key: "flac",
      kind: "lossless",
      names: ["flac", "lossless", "q02", "q2"],
    },
    {
      code: "Q06",
      key: "320k",
      kind: "highest",
      names: ["320k", "320", "highest", "q06", "q6"],
    },
    {
      code: "Q08",
      key: "128k",
      kind: "higher",
      names: ["128k", "128", "higher", "q08", "q8"],
    },
    {
      code: "Q10",
      key: "96k",
      kind: "medium",
      names: ["96k", "96", "medium", "q10"],
    },
  ],
  MANIFEST_ENTRIES = [
    "q03",
    "q04",
    "q05",
    "q05a",
    "q05b",
    "q07",
    "q09",
    "q11",
    "q13",
    "q14",
    "hires",
    "hi_res",
    "hi-res",
    "spatial",
    "lowest",
    "atmos",
    "atmos_plus",
    "atmos-pro",
    "flac24bit",
    "dolby",
    "dts",
    "vinyl",
  ];
function findQualityByCode(_v153) {
  const _v88 = String(_v153 == null ? "" : _v153)
    .trim()
    .toLowerCase()
    .replace(/[ab]$/, "");
  for (const _v77 of QUALITY_SPECS) {
    if (_v77.code.toLowerCase() === _v88) return _v77;
  }
  return null;
}
function resolveQuality(_v152) {
  const _v82 = _v152 == null ? "" : String(_v152).trim().toLowerCase();
  if (!_v82 || _v82 === "best" || _v82 === "auto" || _v82 === "default") return QUALITY_SPECS[0];
  for (const _v150 of QUALITY_SPECS) {
    if (_v150.key === _v82 || _v150.code.toLowerCase() === _v82 || _v150.names.indexOf(_v82) >= 0)
      return _v150;
  }
  const _v206 = /^q0*([0-9]{1,2})([ab])?$/.exec(_v82);
  if (_v206) {
    const _v55 = findQualityByCode("Q" + (_v206[1].length < 2 ? "0" + _v206[1] : _v206[1]));
    if (_v55) return _v55;
  }
  const _v47 = _v82.slice(0, 32);
  if (MANIFEST_ENTRIES.indexOf(_v82) >= 0 || /^q0*([3-5]|7|9|11|13|14)([ab])?$/.test(_v82))
    throw Object.assign(
      new Error(
        "汽水音乐档位 " +
          _v47 +
          " 是 CENC 加密流，需要专用解密器；请选择明文档位（master/flac/320k/128k/96k）",
      ),
      {
        code: "quality_unavailable",
      },
    );
  throw Object.assign(new Error("汽水音乐不提供音质 " + _v47 + "；当前支持 master/flac/320k/128k/96k"), {
    code: "quality_unavailable",
  });
}
function extractTrackId(_v280) {
  if (typeof _v280 === "number") return Number.isSafeInteger(_v280) && _v280 > 0 ? String(_v280) : null;
  if (typeof _v280 !== "string") return null;
  const _v2 = _v280.trim();
  if (!_v2) return null;
  let _v151 =
    /(?:track_id|trackid|item_id|itemid|music_id|musicid|song_id|songid)[^0-9]{0,8}([0-9]{10,25})/i.exec(_v2);
  if (_v151) return _v151[1];
  _v151 = /(?:^|[^0-9])([0-9]{15,25})(?:[^0-9]|$)/.exec(_v2);
  if (_v151) return _v151[1];
  if (/^[0-9]{10,25}$/.test(_v2)) return _v2;
  return null;
}
function extractEntityId(_v195) {
  if (!_v195 || typeof _v195 !== "object") return null;
  return extractTrackId(_v195.id);
}
function extractUrl(_v84) {
  const _v244 = /https?:\/\/[^\s"'<>\\，。]+/i.exec(_v84);
  return _v244 ? _v244[0] : null;
}
function isQishuiDomain(_v57) {
  try {
    const _v311 = new URL(_v57).hostname.toLowerCase();
    return (
      _v311 === "douyin.com" ||
      _v311.endsWith(".douyin.com") ||
      _v311 === "qishui.com" ||
      _v311.endsWith(".qishui.com")
    );
  } catch (_v210) {
    return false;
  }
}
function resolveGatewayUrl(_v17) {
  const _v64 = (_v17 && _v17.settings) || {};
  let _v279 = typeof _v64.baseUrl === "string" ? _v64.baseUrl.trim() : "";
  if (!_v279) _v279 = GATEWAY_URL;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(_v279)) _v279 = "http://" + _v279;
  let _v275;
  try {
    _v275 = new URL(_v279);
  } catch (_v243) {
    throw new Error("插件配置中的汽水音乐网关地址无效");
  }
  if (_v275.protocol !== "http:" && _v275.protocol !== "https:")
    throw new Error("汽水音乐网关地址仅支持 HTTP 或 HTTPS");
  if (!_v275.pathname || _v275.pathname === "/") _v275.pathname = "/qishui2.php";
  return _v275;
}
async function gatewayRequest(_v208, _v107, _v41) {
  const _v70 = resolveGatewayUrl(_v208);
  _v70.searchParams.set("id", _v107);
  if (_v41) _v70.searchParams.set("quality", _v41);
  const _v86 = (_v208 && _v208.settings) || {},
    _v212 = typeof _v86.key === "string" && _v86.key.trim() ? _v86.key.trim() : GATEWAY_KEY;
  let _v36;
  try {
    _v36 = await _v208.http.request({
      url: _v70.href,
      method: "GET",
      headers: {
        key: _v212,
        Accept: "application/json",
      },
      responseType: "text",
      timeoutMs: 20000,
    });
  } catch (_v114) {
    throw Object.assign(new Error("汽水音乐网关请求失败，请检查网络或网关地址"), {
      code: "temporary_unavailable",
    });
  }
  const _v165 = Number(_v36 && _v36.status);
  let _v30 = null;
  if (_v36 && typeof _v36.body === "string" && _v36.body)
    try {
      _v30 = JSON.parse(_v36.body);
    } catch (_v154) {
      _v30 = null;
    }
  if (_v30 && typeof _v30 === "object" && _v30.code != null) {
    const _v324 = Number(_v30.code),
      _v235 = typeof _v30.msg === "string" ? _v30.msg : "";
    if (_v324 === 0) {
      const _v61 = _v30.data;
      if (!_v61 || typeof _v61 !== "object") throw new Error("汽水音乐网关响应缺少歌曲数据");
      if (typeof _v61.id !== "string" || !_v61.id) throw new Error("汽水音乐网关响应缺少歌曲 ID");
      return _v61;
    }
    if (_v324 === 401 || _v324 === 403)
      throw Object.assign(new Error("汽水音乐网关鉴权失败，请检查插件配置中的接口密钥"), {
        code: "permission_denied",
      });
    if (_v324 === 429)
      throw Object.assign(new Error("汽水音乐网关请求过于频繁，请稍后再试"), {
        code: "rate_limited",
      });
    if (/ticket request failed|101001|not found|不存在|无此歌曲/i.test(_v235))
      throw Object.assign(new Error("未找到该汽水音乐歌曲，请检查歌曲 ID"), {
        code: "track_unavailable",
      });
    if (_v324 === 404)
      throw Object.assign(new Error("未找到该汽水音乐歌曲"), {
        code: "track_unavailable",
      });
    if (_v324 === 400) {
      if (/quality|音质|档位|码率|q0?[0-9]/i.test(_v235))
        throw Object.assign(new Error(_v235 || "该汽水音乐档位不可用"), {
          code: "quality_unavailable",
        });
      throw Object.assign(new Error(_v235 || "未找到该汽水音乐歌曲"), {
        code: "track_unavailable",
      });
    }
    if (_v324 >= 500)
      throw Object.assign(new Error("汽水音乐网关暂时不可用"), {
        code: "temporary_unavailable",
      });
    throw new Error(_v235 || "汽水音乐网关返回错误");
  }
  if (_v165 === 401 || _v165 === 403)
    throw Object.assign(new Error("汽水音乐网关鉴权失败，请检查插件配置中的接口密钥"), {
      code: "permission_denied",
    });
  if (_v165 === 429)
    throw Object.assign(new Error("汽水音乐网关请求过于频繁，请稍后再试"), {
      code: "rate_limited",
    });
  if (_v165 >= 500)
    throw Object.assign(new Error("汽水音乐网关暂时不可用（HTTP " + _v165 + "）"), {
      code: "temporary_unavailable",
    });
  if (_v165 < 200 || _v165 >= 300) throw new Error("汽水音乐网关请求失败：HTTP " + _v165);
  throw new Error("汽水音乐网关返回了无法识别的数据");
}
function pickQualityKey(_v274) {
  if (_v274 <= 10) return 10;
  if (_v274 <= 20) return 20;
  if (_v274 <= 30) return 30;
  return 50;
}
async function volcengineSearch(_v81, _v315, _v216) {
  const _v200 = new URL(VOLCENGINE_SEARCH_URL);
  _v200.searchParams.set("keyword", _v315);
  _v200.searchParams.set("search_source", "qishui");
  (_v200.searchParams.set("search_type", "music"),
    _v200.searchParams.set("limit", String(pickQualityKey(_v216))));
  let _v168;
  try {
    _v168 = await _v81.http.request({
      url: _v200.href,
      method: "GET",
      headers: {
        "User-Agent": UA_BYTEAUTO,
        Accept: "application/json",
      },
      responseType: "text",
      timeoutMs: 20000,
    });
  } catch (_v111) {
    throw Object.assign(new Error("汽水音乐搜索请求失败，请检查网络"), {
      code: "temporary_unavailable",
    });
  }
  const _v145 = Number(_v168 && _v168.status);
  if (_v145 === 401 || _v145 === 403)
    throw Object.assign(new Error("汽水音乐搜索接口拒绝访问"), {
      code: "permission_denied",
    });
  if (_v145 === 429)
    throw Object.assign(new Error("汽水音乐搜索请求过于频繁，请稍后再试"), {
      code: "rate_limited",
    });
  if (_v145 >= 500)
    throw Object.assign(new Error("汽水音乐搜索接口暂时不可用（HTTP " + _v145 + "）"), {
      code: "temporary_unavailable",
    });
  if (_v145 < 200 || _v145 >= 300) throw new Error("汽水音乐搜索请求失败：HTTP " + _v145);
  let _v186 = null;
  if (_v168 && typeof _v168.body === "string" && _v168.body)
    try {
      _v186 = JSON.parse(_v168.body);
    } catch (_v26) {
      _v186 = null;
    }
  if (!_v186 || typeof _v186 !== "object") throw new Error("汽水音乐搜索响应格式不正确");
  if (_v186.errno != null && Number(_v186.errno) !== 0) {
    if (Number(_v186.errno) === 429)
      throw Object.assign(new Error("汽水音乐搜索请求过于频繁，请稍后再试"), {
        code: "rate_limited",
      });
    throw Object.assign(
      new Error(typeof _v186.msg === "string" && _v186.msg ? _v186.msg : "汽水音乐搜索失败"),
      {
        code: "temporary_unavailable",
      },
    );
  }
  const _v119 = _v186.data;
  if (!_v119 || typeof _v119 !== "object" || !Array.isArray(_v119.list))
    throw new Error("汽水音乐搜索响应格式不正确");
  const _v102 = [],
    _v297 = Object.create(null);
  for (const _v7 of _v119.list) {
    if (!_v7 || typeof _v7 !== "object") continue;
    const _v49 = _v7.item_id;
    if (typeof _v49 !== "string" || !/^[0-9]{10,25}$/.test(_v49)) continue;
    if (_v297[_v49]) continue;
    _v297[_v49] = true;
    const _v236 = _v7.author_info,
      _v76 = _v236 && typeof _v236 === "object" && typeof _v236.name === "string" ? _v236.name : "",
      _v46 = {
        id: _v49,
        type: "music",
        title: typeof _v7.title === "string" ? _v7.title : "",
        artist: _v76,
        album: "",
      };
    typeof _v7.cover_url === "string" &&
      /^https?:\/\//i.test(_v7.cover_url) &&
      (_v46.artwork = _v7.cover_url);
    const _v237 = Number(_v7.duration);
    if (Number.isFinite(_v237) && _v237 > 0) _v46.duration = _v237;
    _v102.push(_v46);
    if (_v102.length >= _v216) break;
  }
  return _v102;
}
function formatTimestamp(_v316) {
  const _v298 = Math.max(0, Number(_v316) || 0),
    _v242 = Math.floor(_v298 / 60000),
    _v127 = Math.floor((_v298 % 60000) / 1000),
    _v218 = Math.floor(_v298 % 1000);
  return (
    String(_v242).padStart(2, "0") +
    ":" +
    String(_v127).padStart(2, "0") +
    "." +
    String(_v218).padStart(3, "0")
  );
}
function normalizeKrcLyric(_v136) {
  const _v95 = String(_v136 || "")
      .replace(/\r/g, "")
      .split("\x0a"),
    _v248 = [];
  for (const _v89 of _v95) {
    const _v101 = _v89.trim();
    if (!_v101) continue;
    const _v118 = /^\[(\d+),(\d+)\](.*)$/.exec(_v101);
    if (!_v118) continue;
    const _v71 = Number(_v118[1]),
      _v99 = Number(_v118[2]),
      _v199 = _v118[3] || "";
    let _v188 = _v199.replace(/<(\d+),(\d+),\d+>([^<]*)/g, function (_v129, _v51, _v123, _v295) {
      return _v295 + "(" + (_v71 + Number(_v51)) + "," + _v123 + ")";
    });
    _v188 = _v188.replace(/<[^>]*>/g, "");
    if (!_v188.trim()) continue;
    _v248.push("[" + _v71 + "," + _v99 + "]" + _v188);
  }
  return _v248.join("\x0a");
}
function convertLyricTimestamps(_v278) {
  const _v90 = String(_v278 || "").replace(/\r/g, "");
  if (!/^\s*\[\d+,\d+\]/m.test(_v90)) return _v90;
  const _v98 = [];
  for (const _v303 of _v90.split("\x0a")) {
    const _v53 = /^\[(\d+),(\d+)\](.*)$/.exec(_v303.trim());
    if (!_v53) continue;
    const _v52 = (_v53[3] || "")
      .replace(/<\d+,\d+,\d+>([^<]*)/g, "$1")
      .replace(/<[^>]*>/g, "")
      .trim();
    if (!_v52) continue;
    _v98.push("[" + formatTimestamp(Number(_v53[1])) + "]" + _v52);
  }
  return _v98.length ? _v98.join("\x0a") : _v90;
}
async function fetchLyricsFromApi(_v104, _v56) {
  const _v34 = new URL(SEO_TRACK_URL);
  (_v34.searchParams.set("track_id", _v56), _v34.searchParams.set("device_platform", "web"));
  const _v42 = await _v104.http.request({
      url: _v34.href,
      method: "GET",
      headers: {
        "User-Agent": UA_IPHONE_SAFARI,
        Accept: "application/json",
      },
      responseType: "text",
      timeoutMs: 20000,
    }),
    _v139 = Number(_v42 && _v42.status);
  if (_v139 < 200 || _v139 >= 300) throw new Error("汽水音乐歌词接口失败：HTTP " + _v139);
  let _v277 = null;
  if (_v42 && typeof _v42.body === "string" && _v42.body)
    try {
      _v277 = JSON.parse(_v42.body);
    } catch (_v187) {
      _v277 = null;
    }
  if (!_v277 || typeof _v277 !== "object") throw new Error("汽水音乐歌词响应格式不正确");
  if (_v277.status_code != null && Number(_v277.status_code) !== 0)
    throw new Error("汽水音乐歌词接口返回错误");
  const _v231 = _v277.seo_track && typeof _v277.seo_track === "object" ? _v277.seo_track : null,
    _v301 =
      _v231 && _v231.lyric && typeof _v231.lyric === "object" && _v231.lyric.content
        ? _v231.lyric
        : _v277.lyric && typeof _v277.lyric === "object"
          ? _v277.lyric
          : null;
  if (!_v301 || typeof _v301.content !== "string" || !_v301.content.trim()) return null;
  const _v14 = normalizeKrcLyric(_v301.content);
  if (!_v14) return null;
  const _v39 = {
      rawLrc: _v14,
    },
    _v160 = _v301.translations;
  return (
    _v160 &&
      typeof _v160 === "object" &&
      typeof _v160.cn === "string" &&
      _v160.cn.trim() &&
      (_v39.translation = convertLyricTimestamps(_v160.cn)),
    _v39
  );
}
function pickCoverUrl(_v302) {
  if (typeof _v302.cover === "string" && /^https?:\/\//i.test(_v302.cover)) return _v302.cover;
  const _v291 = _v302.covers;
  if (_v291 && typeof _v291 === "object")
    for (const _v65 of ["1080", "720", "1440", "360"]) {
      if (typeof _v291[_v65] === "string" && /^https?:\/\//i.test(_v291[_v65])) return _v291[_v65];
    }
  return "";
}
function buildQualities(_v233) {
  const _v202 = {};
  if (Array.isArray(_v233.qualities))
    for (const _v268 of _v233.qualities) {
      if (!_v268 || _v268.playable !== true || _v268.encrypted === true) continue;
      const _v11 = findQualityByCode(_v268.code);
      if (!_v11) continue;
      const _v309 = {},
        _v155 = Number(_v268.size),
        _v241 = Number(_v268.bitrate);
      if (Number.isFinite(_v155) && _v155 > 0) _v309.size = _v155;
      if (Number.isFinite(_v241) && _v241 > 0) _v309.bitrate = _v241;
      if (typeof _v268.vtype === "string" && _v268.vtype) _v309.format = _v268.vtype;
      _v202[_v11.key] = _v309;
    }
  const _v113 = {
      id: String(_v233.id),
      type: "music",
      title: typeof _v233.title === "string" ? _v233.title : "",
      artist: typeof _v233.artist === "string" ? _v233.artist : "",
      album: typeof _v233.album === "string" ? _v233.album : "",
      artwork: pickCoverUrl(_v233),
    },
    _v250 = Number(_v233.duration);
  if (Number.isFinite(_v250) && _v250 >= 0) _v113.duration = _v250;
  if (Object.keys(_v202).length) _v113.qualities = _v202;
  if (typeof _v233.vid === "string" && _v233.vid)
    _v113.providerData = {
      vid: _v233.vid,
    };
  return _v113;
}
async function fetchViaGateway(_v221, _v27) {
  let _v209 = _v27;
  for (let _v108 = 0; _v108 < 4; _v108 += 1) {
    const _v214 = extractTrackId(_v209);
    if (_v214) return _v214;
    const _v60 = await _v221.http.request({
        url: _v209,
        method: "GET",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36",
        },
        responseType: "text",
        maxRedirects: 0,
        timeoutMs: 15000,
      }),
      _v172 = (_v60 && _v60.headers) || {},
      _v299 = Number(_v60 && _v60.status);
    if (_v299 >= 400) throw new Error("汽水音乐分享链接解析失败（HTTP " + _v299 + "）");
    const _v261 = _v172.location || _v172.Location;
    if (typeof _v261 === "string" && _v261) {
      const _v293 = new URL(_v261, _v209);
      if (_v293.protocol !== "http:" && _v293.protocol !== "https:") return null;
      _v209 = _v293.href;
      continue;
    }
    const _v292 = _v60 && typeof _v60.body === "string" ? _v60.body : "";
    return extractTrackId(_v292);
  }
  return null;
}
function buildManifest(_v63) {
  var _v294 = [];
  for (var _v29 = 0; _v29 < _v63.length; _v29 += 1) {
    var _v285 = _v63[_v29],
      _v131 = _v285[0];
    if (_v131 === "P") _v294.push(_v285[1]);
    else {
      if (_v131 === "D") _v294.push(pickMediaType(_v294.pop()));
      else {
        if (_v131 === "X") _v294.push(pickLinkTarget(_v294.pop(), _v285[1]));
        else {
          if (_v131 === "U") _v294.push(buildMediaList(_v294.pop()));
          else {
            if (_v131 === "J") _v294.push(JSON.parse(_v294.pop()));
            else {
              if (_v131 === "S") _v294.pop();
              else {
                if (_v131 === "C") _v294.push(_v294[_v294.length - 1]);
              }
            }
          }
        }
      }
    }
  }
  return _v294.pop();
}
function pickMediaType(_v251) {
  var _v249 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
    _v170 = "",
    _v194 = 0,
    _v149 = 0;
  for (var _v10 = 0; _v10 < _v251.length; _v10 += 1) {
    var _v91 = _v251.charAt(_v10);
    if (_v91 === "=") break;
    var _v189 = _v249.indexOf(_v91);
    if (_v189 < 0) continue;
    ((_v194 = (_v194 << 6) | _v189),
      (_v149 += 6),
      _v149 >= 8 && ((_v149 -= 8), (_v170 += String.fromCharCode((_v194 >> _v149) & 255))));
  }
  return _v170;
}
function pickLinkTarget(_v96, _v87) {
  var _v38 = "";
  for (var _v185 = 0; _v185 < _v96.length; _v185 += 1) {
    _v38 += String.fromCharCode(_v96.charCodeAt(_v185) ^ _v87.charCodeAt(_v185 % _v87.length));
  }
  return _v38;
}
function buildMediaList(_v100) {
  var _v190 = "",
    _v164 = 0;
  while (_v164 < _v100.length) {
    var _v230 = _v100.charCodeAt(_v164);
    _v164 += 1;
    if (_v230 >= 240)
      ((_v190 += String.fromCodePoint(
        ((_v230 & 7) << 18) |
          ((_v100.charCodeAt(_v164) & 63) << 12) |
          ((_v100.charCodeAt(_v164 + 1) & 63) << 6) |
          (_v100.charCodeAt(_v164 + 2) & 63),
      )),
        (_v164 += 3));
    else {
      if (_v230 >= 224)
        ((_v190 += String.fromCharCode(
          ((_v230 & 15) << 12) | ((_v100.charCodeAt(_v164) & 63) << 6) | (_v100.charCodeAt(_v164 + 1) & 63),
        )),
          (_v164 += 2));
      else
        _v230 >= 192
          ? ((_v190 += String.fromCharCode(((_v230 & 31) << 6) | (_v100.charCodeAt(_v164) & 63))),
            (_v164 += 1))
          : (_v190 += String.fromCharCode(_v230));
    }
  }
  return _v190;
}
var MANIFEST = buildManifest([
  [
    "P",
    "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",
  ],
  ["C"],
  ["S"],
  ["D"],
  ["X", "M0#nL4x@Qz"],
  ["U"],
  ["C"],
  ["S"],
  ["D"],
  ["X", "sOd!2026R"],
  ["U"],
  ["P", "3"],
  ["S"],
  ["D"],
  ["X", "Gm^7xR9$"],
  ["U"],
  ["J"],
]);
const HANDLERS = {
  async search(_v112, _v48) {
    const _v134 = _v112 && _v112.kind ? _v112.kind : "music";
    if (_v134 !== "music") throw new Error("Unsupported search kind: " + _v134);
    if (_v112.cursor != null) throw new Error("搜索游标已失效，请重新搜索");
    const _v78 = typeof _v112.query === "string" ? _v112.query.trim() : "";
    if (!_v78) throw new Error("搜索关键词不能为空");
    const _v43 = Number.isInteger(_v112.limit) && _v112.limit > 0 ? Math.min(_v112.limit, 100) : 30,
      _v319 = extractTrackId(_v78);
    if (_v319) {
      const _v128 = await gatewayRequest(_v48, _v319, null);
      return {
        items: [buildQualities(_v128)],
        nextCursor: null,
        total: 1,
      };
    }
    const _v312 = await volcengineSearch(_v48, _v78, _v43);
    return {
      items: _v312,
      nextCursor: null,
    };
  },
  entities: {
    async get(_v317, _v120) {
      const _v85 = extractEntityId(_v317 && _v317.entity);
      if (!_v85) return null;
      const _v306 = await gatewayRequest(_v120, _v85, null);
      return buildQualities(_v306);
    },
  },
  media: {
    async resolve(_v266, _v68) {
      const _v269 = extractEntityId(_v266 && _v266.entity);
      if (!_v269)
        throw Object.assign(new Error("歌曲信息不完整，请重新导入该汽水音乐歌曲"), {
          code: "track_unavailable",
        });
      const _v203 = resolveQuality(_v266 && _v266.quality),
        _v146 = await gatewayRequest(_v68, _v269, _v203.code);
      if (_v146.encrypted === true || _v146.playable !== true) {
        const _v201 =
          typeof _v146.actual_code === "string" && _v146.actual_code ? _v146.actual_code : _v203.code;
        throw Object.assign(
          new Error("汽水音乐档位 " + _v201 + " 为 CENC 加密流，当前插件无法解密；请选择明文档位"),
          {
            code: "quality_unavailable",
          },
        );
      }
      if (typeof _v146.url !== "string" || !/^https?:\/\//i.test(_v146.url))
        throw Object.assign(new Error("汽水音乐网关未返回可播放的音频地址"), {
          code: "temporary_unavailable",
        });
      const _v272 = findQualityByCode(_v146.actual_code) || _v203;
      return {
        url: _v146.url,
        quality: _v272.key,
      };
    },
  },
  lyrics: {
    async get(_v191, _v116) {
      const _v15 = extractEntityId(_v191 && _v191.entity);
      if (!_v15) return null;
      let _v314 = null;
      try {
        _v314 = await fetchLyricsFromApi(_v116, _v15);
      } catch (_v225) {
        _v314 = null;
      }
      if (_v314) return _v314;
      const _v6 = await gatewayRequest(_v116, _v15, null),
        _v245 = _v6.lyric;
      if (!_v245) return null;
      if (typeof _v245 === "string")
        return _v245.trim()
          ? {
              rawLrc: _v245,
            }
          : null;
      if (typeof _v245 !== "object") return null;
      const _v83 = typeof _v245.lrc === "string" ? _v245.lrc : "";
      if (!_v83.trim()) return null;
      const _v12 = {
        rawLrc: _v83,
      };
      return (
        typeof _v245.translated_lrc === "string" &&
          _v245.translated_lrc.trim() &&
          (_v12.translation = _v245.translated_lrc),
        _v12
      );
    },
  },
  links: {
    async resolve(_v25, _v138) {
      const _v215 = String((_v25 && _v25.url) || "").trim();
      if (!_v215) return null;
      const _v35 = extractTrackId(_v215);
      if (_v35)
        return {
          id: _v35,
          type: "music",
        };
      const _v171 = extractUrl(_v215);
      if (!_v171 || !isQishuiDomain(_v171)) return null;
      const _v240 = await fetchViaGateway(_v138, _v171);
      return _v240
        ? {
            id: _v240,
            type: "music",
          }
        : null;
    },
    share(_v28) {
      const _v75 = extractEntityId(_v28 && _v28.entity);
      if (!_v75) return null;
      return (
        "https://music.douyin.com/qishui/share/track?track_id=" +
        encodeURIComponent(_v75) +
        "&hybrid_sdk_version=bullet&auto_play_bgm=1"
      );
    },
  },
};
module.exports = {
  manifest: MANIFEST,
  handlers: HANDLERS,
};
(function () {
  "use strict";

  var _v259 = "http://molan.guoyue2010.cn/qishui2.php",
    _v122 = "molan",
    _v219 = [
      {
        code: "Q01",
        key: "master",
        names: ["master", "original", "q01", "q1", "wav"],
        encrypted: false,
      },
      {
        code: "Q02",
        key: "flac",
        names: ["flac", "lossless", "q02", "q2"],
        encrypted: false,
      },
      {
        code: "Q06",
        key: "320k",
        names: ["320k", "320", "highest", "q06", "q6"],
        encrypted: false,
      },
      {
        code: "Q08",
        key: "128k",
        names: ["128k", "128", "higher", "q08", "q8"],
        encrypted: false,
      },
      {
        code: "Q10",
        key: "96k",
        names: ["96k", "96", "medium", "q10"],
        encrypted: false,
      },
      {
        code: "Q12",
        key: "low",
        names: ["low", "q12"],
        encrypted: false,
      },
    ],
    _v92 = {
      Q04: {
        code: "Q04",
        key: "hires",
        encrypted: true,
      },
      Q05: {
        code: "spatial",
        key: "atmos",
        encrypted: true,
      },
    },
    _v228 = {
      hires: "Q04",
      hi_res: "Q04",
      "hi-res": "Q04",
      atmos: "Q05",
      spatial: "Q05",
    },
    _v157 = {
      Q03: "Q02",
      Q07: "Q06",
      Q09: "Q08",
      Q11: "Q10",
      Q13: "Q12",
      Q14: "Q12",
    },
    _v252 = /^[0-9a-f]{32}$/i,
    _v192 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function _v130(_v181) {
    var _v162 = String(_v181 || "").trim(),
      _v176 = [],
      _v141 = 0,
      _v20 = 0;
    for (var _v125 = 0; _v125 < _v162.length; _v125 += 1) {
      var _v72 = _v162.charAt(_v125);
      if (_v72 === "=") break;
      var _v169 = _v192.indexOf(_v72);
      if (_v169 < 0) continue;
      ((_v141 = (_v141 << 6) | _v169),
        (_v20 += 6),
        _v20 >= 8 && ((_v20 -= 8), _v176.push((_v141 >> _v20) & 255)));
    }
    return _v176;
  }
  function _v318(_v59) {
    var _v50 = 0,
      _v196 = _v59;
    while (_v196 > 0) {
      ((_v50 += _v196 & 1), (_v196 >>= 1));
    }
    return _v50;
  }
  function _v229(_v158) {
    if (_v158 >= 48 && _v158 <= 57) return _v158 - 48;
    if (_v158 >= 97 && _v158 <= 122) return _v158 - 97 + 10;
    return 255;
  }
  function _v300(_v211) {
    var _v273 = "";
    var _v267 = 0;
    while (_v267 < _v211.length) {
      var _v58 = _v211[_v267];
      _v267 += 1;
      if (_v58 >= 240)
        ((_v273 += String.fromCodePoint(
          ((_v58 & 7) << 18) |
            ((_v211[_v267] & 63) << 12) |
            ((_v211[_v267 + 1] & 63) << 6) |
            (_v211[_v267 + 2] & 63),
        )),
          (_v267 += 3));
      else {
        if (_v58 >= 224)
          ((_v273 += String.fromCharCode(
            ((_v58 & 15) << 12) | ((_v211[_v267] & 63) << 6) | (_v211[_v267 + 1] & 63),
          )),
            (_v267 += 2));
        else
          _v58 >= 192
            ? ((_v273 += String.fromCharCode(((_v58 & 31) << 6) | (_v211[_v267] & 63))), (_v267 += 1))
            : (_v273 += String.fromCharCode(_v58));
      }
    }
    return _v273;
  }
  function _v263(_v288) {
    var _v147 = "10|6|5|15|12|14|9|8|13|4|0|1|2|7|16|3|11".split("|"),
      _v103 = 0;
    while (true) {
      switch (_v147[_v103++]) {
        case "0":
          for (var _v166 = 0; _v166 < _v256.length; _v166 += 1) {
            var _v66 = (_v256[_v166] ^ _v121[_v166]) - _v318(_v166) - 21;
            while (_v66 < 0) _v66 += 255;
            _v257[_v166] = _v66 & 255;
          }
          continue;
        case "1":
          if (!_v257.length) return "";
          continue;
        case "2":
          var _v276 = _v229(_v257[0]);
          continue;
        case "3":
          if (_v264 > _v257.length || _v264 < 1) return "";
          continue;
        case "4":
          for (var _v132 = 0; _v132 < _v256.length; _v132 += 1) _v121[_v132 + 2] = _v256[_v132];
          continue;
        case "5":
          var _v22 = (_v45[0] ^ _v45[1] ^ _v45[2]) - 48;
          continue;
        case "6":
          if (_v45.length < 3) return "";
          continue;
        case "7":
          var _v144 = _v45.length - _v22 - 2;
          continue;
        case "8":
          _v121[0] = 250;
          continue;
        case "9":
          var _v121 = new Array(_v256.length + 2);
          continue;
        case "10":
          var _v45 = _v130(_v288);
          continue;
        case "11":
          return _v300(_v257.slice(1, _v264));
        case "12":
          var _v256 = _v45.slice(1, _v45.length - _v22);
          continue;
        case "13":
          _v121[1] = 85;
          continue;
        case "14":
          var _v257 = new Array(_v256.length);
          continue;
        case "15":
          if (_v45.length < _v22 + 2) return "";
          continue;
        case "16":
          var _v264 = 1 + _v144 - _v276;
          continue;
      }
      break;
    }
  }
  function _v283(_v94) {
    var _v286 = String(_v94 == null ? "" : _v94)
      .trim()
      .toLowerCase()
      .replace(/[ab]$/, "");
    for (var _v265 = 0; _v265 < _v219.length; _v265 += 1) {
      if (_v219[_v265].code.toLowerCase() === _v286) return _v219[_v265];
    }
    return null;
  }
  function _v1(_v284) {
    var _v163 = String(_v284 == null ? "" : _v284)
      .trim()
      .toUpperCase()
      .replace(/[AB]$/, "");
    return _v92[_v163] || null;
  }
  function _v126(_v321) {
    var _v310 = "2|0|1|7|4|6|3|5".split("|"),
      _v222 = 0;
    while (true) {
      switch (_v310[_v222++]) {
        case "0":
          if (!_v177 || _v177 === "best" || _v177 === "auto" || _v177 === "default") return _v219[0];
          continue;
        case "1":
          for (var _v124 = 0; _v124 < _v219.length; _v124 += 1) {
            var _v13 = _v219[_v124];
            if (_v13.key === _v177 || _v13.code.toLowerCase() === _v177 || _v13.names.indexOf(_v177) >= 0)
              return _v13;
          }
          continue;
        case "2":
          var _v177 = _v321 == null ? "" : String(_v321).trim().toLowerCase();
          continue;
        case "3":
          if (_v323) {
            var _v305 = "Q" + (_v323[1].length < 2 ? "0" + _v323[1] : _v323[1]);
            if (_v305 === "Q04") return _v92.Q04;
            if (_v305 === "Q05") {
              if (_v323[2])
                return {
                  code: _v305 + _v323[2],
                  key: _v92.Q05.key,
                  encrypted: true,
                };
              return _v92.Q05;
            }
            if (Object.prototype.hasOwnProperty.call(_v157, _v305)) return _v283(_v157[_v305]);
            var _v198 = _v283(_v305);
            if (_v198) return _v198;
          }
          continue;
        case "4":
          if (Object.prototype.hasOwnProperty.call(_v228, _v177)) return _v92[_v228[_v177]];
          continue;
        case "5":
          throw Object.assign(
            new Error(
              "汽水音乐不提供音质 " + _v177.slice(0, 32) + "；可用\x20master/flac/320k/128k/96k/hires/atmos",
            ),
            {
              code: "quality_unavailable",
            },
          );
          continue;
        case "6":
          var _v323 = /^q0*([0-9]{1,2})([ab])?$/.exec(_v177);
          continue;
        case "7":
          if (_v177 === "lowest") return _v283("Q12");
          continue;
      }
      break;
    }
  }
  function _v173(_v105) {
    var _v24 = "5|7|4|0|2|3|1|6|8|9".split("|");
    var _v33 = 0;
    while (true) {
      switch (_v24[_v33++]) {
        case "0":
          if (!_v174) return null;
          continue;
        case "1":
          _v223 = /(?:^|[^0-9])([0-9]{15,25})(?:[^0-9]|$)/.exec(_v174);
          continue;
        case "2":
          var _v223 =
            /(?:track_id|trackid|item_id|itemid|music_id|musicid|song_id|songid)[^0-9]{0,8}([0-9]{10,25})/i.exec(
              _v174,
            );
          continue;
        case "3":
          if (_v223) return _v223[1];
          continue;
        case "4":
          var _v174 = _v105.trim();
          continue;
        case "5":
          if (typeof _v105 === "number")
            return Number.isSafeInteger(_v105) && _v105 > 0 ? String(_v105) : null;
          continue;
        case "6":
          if (_v223) return _v223[1];
          continue;
        case "7":
          if (typeof _v105 !== "string") return null;
          continue;
        case "8":
          if (/^[0-9]{10,25}$/.test(_v174)) return _v174;
          continue;
        case "9":
          return null;
      }
      break;
    }
  }
  function _v224(_v67) {
    return _v67 && typeof _v67 === "object" ? _v173(_v67.id) : null;
  }
  function _v184(_v32) {
    var _v19 = "1|6|0|4|5|3|7|2|8".split("|"),
      _v142 = 0;
    while (true) {
      switch (_v19[_v142++]) {
        case "0":
          if (!_v226) _v226 = _v259;
          continue;
        case "1":
          var _v232 = (_v32 && _v32.settings) || {};
          continue;
        case "2":
          if (!_v271.pathname || _v271.pathname === "/") _v271.pathname = "/qishui2.php";
          continue;
        case "3":
          try {
            _v271 = new URL(_v226);
          } catch (_v178) {
            throw new Error("插件配置中的汽水音乐网关地址无效");
          }
          continue;
        case "4":
          if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(_v226)) _v226 = "http://" + _v226;
          continue;
        case "5":
          var _v271;
          continue;
        case "6":
          var _v226 = typeof _v232.baseUrl === "string" ? _v232.baseUrl.trim() : "";
          continue;
        case "7":
          if (_v271.protocol !== "http:" && _v271.protocol !== "https:")
            throw new Error("汽水音乐网关地址仅支持 HTTP 或 HTTPS");
          continue;
        case "8":
          return _v271;
      }
      break;
    }
  }
  function _v117(_v182) {
    var _v175 = (_v182 && _v182.settings) || {};
    return typeof _v175.key === "string" && _v175.key.trim() ? _v175.key.trim() : _v122;
  }
  async function _v281(_v44, _v325, _v255) {
    var _v246 = "10|8|9|0|6|11|13|3|7|12|1|2|4|5".split("|"),
      _v62 = 0;
    while (true) {
      switch (_v246[_v62++]) {
        case "0":
          var _v79;
          continue;
        case "1":
          if (_v115 === 429)
            throw Object.assign(new Error("汽水音乐网关请求过于频繁，请稍后再试"), {
              code: "rate_limited",
            });
          continue;
        case "2":
          if (_v115 >= 500)
            throw Object.assign(new Error("汽水音乐网关暂时不可用（HTTP " + _v115 + "）"), {
              code: "temporary_unavailable",
            });
          continue;
        case "3":
          if (_v79 && typeof _v79.body === "string" && _v79.body)
            try {
              _v282 = JSON.parse(_v79.body);
            } catch (_v161) {
              _v282 = null;
            }
          continue;
        case "4":
          if (_v115 < 200 || _v115 >= 300) throw new Error("汽水音乐网关请求失败：HTTP " + _v115);
          continue;
        case "5":
          throw new Error("汽水音乐网关返回了无法识别的数据");
          continue;
        case "6":
          try {
            _v79 = await _v44.http.request({
              url: _v183.href,
              method: "GET",
              headers: {
                key: _v117(_v44),
                Accept: "application/json",
              },
              responseType: "text",
              timeoutMs: 20000,
            });
          } catch (_v80) {
            throw Object.assign(new Error("汽水音乐网关请求失败，请检查网络或网关地址"), {
              code: "temporary_unavailable",
            });
          }
          continue;
        case "7":
          if (_v282 && typeof _v282 === "object" && _v282.code != null) {
            var _v54 = "5|6|1|8|0|7|4|2|9|3".split("|"),
              _v204 = 0;
            while (true) {
              switch (_v54[_v204++]) {
                case "0":
                  if (_v143 === 429)
                    throw Object.assign(new Error("汽水音乐网关请求过于频繁，请稍后再试"), {
                      code: "rate_limited",
                    });
                  continue;
                case "1":
                  if (_v143 === 0) {
                    var _v167 = _v282.data;
                    if (!_v167 || typeof _v167 !== "object") throw new Error("汽水音乐网关响应缺少歌曲数据");
                    if (typeof _v167.id !== "string" || !_v167.id)
                      throw new Error("汽水音乐网关响应缺少歌曲 ID");
                    return _v167;
                  }
                  continue;
                case "2":
                  if (_v143 === 400) {
                    if (/quality|音质|档位|码率|q0?[0-9]/i.test(_v287))
                      throw Object.assign(new Error(_v287 || "该汽水音乐档位不可用"), {
                        code: "quality_unavailable",
                      });
                    throw Object.assign(new Error(_v287 || "未找到该汽水音乐歌曲"), {
                      code: "track_unavailable",
                    });
                  }
                  continue;
                case "3":
                  throw new Error(_v287 || "汽水音乐网关返回错误");
                  continue;
                case "4":
                  if (_v143 === 404)
                    throw Object.assign(new Error("未找到该汽水音乐歌曲"), {
                      code: "track_unavailable",
                    });
                  continue;
                case "5":
                  var _v143 = Number(_v282.code);
                  continue;
                case "6":
                  var _v287 = typeof _v282.msg === "string" ? _v282.msg : "";
                  continue;
                case "7":
                  if (/ticket request failed|101001|not found|不存在|无此歌曲/i.test(_v287))
                    throw Object.assign(new Error("未找到该汽水音乐歌曲，请检查歌曲\x20ID"), {
                      code: "track_unavailable",
                    });
                  continue;
                case "8":
                  if (_v143 === 401 || _v143 === 403)
                    throw Object.assign(new Error("汽水音乐网关鉴权失败，请检查插件配置中的接口密钥"), {
                      code: "permission_denied",
                    });
                  continue;
                case "9":
                  if (_v143 >= 500)
                    throw Object.assign(new Error("汽水音乐网关暂时不可用"), {
                      code: "temporary_unavailable",
                    });
                  continue;
              }
              break;
            }
          }
          continue;
        case "8":
          _v183.searchParams.set("id", _v325);
          continue;
        case "9":
          if (_v255) _v183.searchParams.set("quality", _v255);
          continue;
        case "10":
          var _v183 = _v184(_v44);
          continue;
        case "11":
          var _v115 = Number(_v79 && _v79.status);
          continue;
        case "12":
          if (_v115 === 401 || _v115 === 403)
            throw Object.assign(new Error("汽水音乐网关鉴权失败，请检查插件配置中的接口密钥"), {
              code: "permission_denied",
            });
          continue;
        case "13":
          var _v282 = null;
          continue;
      }
      break;
    }
  }
  function _v322(_v308, _v74) {
    if (!_v308 || !Array.isArray(_v308.qualities)) return null;
    /* Q01A/Q01B 与 Q01 同属 master；原精确匹配会漏掉带后缀的源文件档。 */
    var _v320 = String(_v74 || "").toUpperCase().replace(/[AB]$/, "");
    for (var _v207 = 0; _v207 < _v308.qualities.length; _v207 += 1) {
      var _v179 = _v308.qualities[_v207];
      if (
        _v179 &&
        typeof _v179.code === "string" &&
        _v179.code.toUpperCase().replace(/[AB]$/, "") === _v320
      )
        return _v179;
    }
    return null;
  }
  function _v140(_v258) {
    var _v31 = "5|1|4|0|3|6|2".split("|"),
      _v5 = 0;
    while (true) {
      switch (_v31[_v5++]) {
        case "0":
          if (Number.isFinite(_v247) && _v247 > 0) _v220.size = _v247;
          continue;
        case "1":
          var _v247 = Number(_v258.size);
          continue;
        case "2":
          return _v220;
        case "3":
          if (Number.isFinite(_v270) && _v270 > 0) _v220.bitrate = _v270;
          continue;
        case "4":
          var _v270 = Number(_v258.bitrate);
          continue;
        case "5":
          var _v220 = {};
          continue;
        case "6":
          if (typeof _v258.vtype === "string" && _v258.vtype) _v220.format = _v258.vtype;
          continue;
      }
      break;
    }
  }
  function _v227(_v313) {
    if (typeof _v313.cover === "string" && /^https?:\/\//i.test(_v313.cover)) return _v313.cover;
    var _v73 = _v313.covers;
    if (_v73 && typeof _v73 === "object") {
      var _v197 = ["1080", "720", "1440", "360"];
      for (var _v16 = 0; _v16 < _v197.length; _v16 += 1) {
        var _v262 = _v73[_v197[_v16]];
        if (typeof _v262 === "string" && /^https?:\/\//i.test(_v262)) return _v262;
      }
    }
    return "";
  }
  function _v296(_v156) {
    var _v217 = {};
    for (var _v180 = 0; _v180 < _v219.length; _v180 += 1) {
      var _v133 = _v219[_v180];
      if (_v133.key === "low") continue;
      var _v18 = _v322(_v156, _v133.code);
      _v18 && _v18.playable === true && _v18.encrypted !== true && (_v217[_v133.key] = _v140(_v18));
    }
    var _v205 = _v322(_v156, "Q04");
    if (_v205 && _v205.encrypted === true) _v217.hires = _v140(_v205);
    var _v137 = _v322(_v156, "Q05a") || _v322(_v156, "Q05b") || _v322(_v156, "Q05");
    if (_v137 && _v137.encrypted === true) _v217.atmos = _v140(_v137);
    var _v239 = {
        id: String(_v156.id),
        type: "music",
        title: typeof _v156.title === "string" ? _v156.title : "",
        artist: typeof _v156.artist === "string" ? _v156.artist : "",
        album: typeof _v156.album === "string" ? _v156.album : "",
        artwork: _v227(_v156),
      },
      _v290 = Number(_v156.duration);
    if (Number.isFinite(_v290) && _v290 >= 0) _v239.duration = _v290;
    if (Object.keys(_v217).length) _v239.qualities = _v217;
    if (typeof _v156.vid === "string" && _v156.vid)
      _v239.providerData = {
        vid: _v156.vid,
      };
    return _v239;
  }
  var _v234 = module.exports || {},
    _v8 = _v234.handlers;
  (_v8 &&
    _v8.media &&
    (_v8.media.resolve = async function (_v9, _v109) {
      var _v135 = "7|4|8|1|0|5|6|2|3".split("|");
      var _v97 = 0;
      while (true) {
        switch (_v135[_v97++]) {
          case "0":
            var _v4 = _v159.encrypted === true || _v159.playable !== true;
            continue;
          case "1":
            var _v159 = await _v281(_v109, _v254, _v213.code);
            continue;
          case "2":
            var _v21 = _v283(_v159.actual_code) || _v213;
            continue;
          case "3":
            /* 返回实际档位的元数据，调用方不再把请求档位的格式/码率套到回退结果上。 */
            var _actualQuality = _v322(_v159, _v159.actual_code) || _v322(_v159, _v213.code) || {};
            var _actualMeta = _v140(Object.assign({}, _v159, _actualQuality));
            return {
              url: _v159.url,
              quality: _v21.key,
              actualCode: typeof _v159.actual_code === "string" && _v159.actual_code ? _v159.actual_code : _v213.code,
              size: _actualMeta.size || null,
              bitrate: _actualMeta.bitrate || null,
              format: _actualMeta.format || null,
            };
          case "4":
            if (!_v254)
              throw Object.assign(new Error("歌曲信息不完整，请重新导入该汽水音乐歌曲"), {
                code: "track_unavailable",
              });
            continue;
          case "5":
            if (_v4) {
              var _v23 = "9|0|2|3|10|8|7|6|5|4|1".split("|"),
                _v289 = 0;
              while (true) {
                switch (_v23[_v289++]) {
                  case "0":
                    if (typeof _v159.url !== "string" || !/^https?:\/\//i.test(_v159.url))
                      throw Object.assign(new Error("汽水音乐网关未返回可播放的加密音频地址"), {
                        code: "temporary_unavailable",
                      });
                    continue;
                  case "1":
                    return _v260;
                  case "2":
                    var _v253 = _v1(_v159.actual_code) || _v213;
                    continue;
                  case "3":
                    var _v3 =
                      _v322(_v159, _v253.code) || _v322(_v159, _v213.code) || _v322(_v159, _v159.actual_code);
                    continue;
                  case "4":
                    if (_v69) _v260.kid = _v69;
                    continue;
                  case "5":
                    var _v69 =
                      _v3 && typeof _v3.kid === "string"
                        ? _v3.kid
                        : typeof _v159.kid === "string"
                          ? _v159.kid
                          : "";
                    continue;
                  case "6":
                    var _v260 = {
                      url: _v159.url,
                      quality: _v253.key,
                      cek: _v148,
                      encrypted: true,
                    };
                    continue;
                  case "7":
                    if (!_v252.test(_v148))
                      throw Object.assign(new Error("无法从 spade_a 解出 CEK，该加密档暂不可用"), {
                        code: "quality_unavailable",
                      });
                    continue;
                  case "8":
                    var _v148 = _v106 ? _v263(_v106) : "";
                    continue;
                  case "9":
                    if (!_v213.encrypted)
                      throw Object.assign(new Error("请求的明文档位不可用，汽水音乐网关返回了加密流"), {
                        code: "quality_unavailable",
                      });
                    continue;
                  case "10":
                    var _v106 =
                      _v3 && typeof _v3.spade_a === "string"
                        ? _v3.spade_a
                        : typeof _v159.spade_a === "string"
                          ? _v159.spade_a
                          : "";
                    continue;
                }
                break;
              }
            }
            continue;
          case "6":
            if (typeof _v159.url !== "string" || !/^https?:\/\//i.test(_v159.url))
              throw Object.assign(new Error("汽水音乐网关未返回可播放的音频地址"), {
                code: "temporary_unavailable",
              });
            continue;
          case "7":
            var _v254 = _v224(_v9 && _v9.entity);
            continue;
          case "8":
            var _v213 = _v126(_v9 && _v9.quality);
            continue;
        }
        break;
      }
    }),
    _v8 &&
      _v8.entities &&
      (_v8.entities.get = async function (_v307, _v93) {
        var _v304 = _v224(_v307 && _v307.entity);
        if (!_v304) return null;
        var _v193 = await _v281(_v93, _v304, null);
        return _v296(_v193);
      }));
  var _v238 = _v234.manifest;
  if (_v238) {
    ((_v238.version = "1.3.0"),
      (_v238.supportedQualities = ["master", "flac", "320k", "128k", "96k", "hires", "atmos"]),
      (_v238.description =
        "汽水音乐搜索与单曲解析：支持按歌名/歌手搜索、明文 master/flac/320k/128k/96k、加密 hires/atmos（返回 cek）、逐字歌词和分享链接导入。"));
    var _v110 = Object.assign({}, _v238.hints || {});
    ((_v110.media = [
      "hires 与 atmos（spatial）使用加密档，返回 url + cek；其余档位使用明文档",
      "cek 由同一次响应的 spade_a 派生，Baka 使用 cek 解密 CENC 音频",
    ]),
      (_v238.hints = _v110));
  }
})();
