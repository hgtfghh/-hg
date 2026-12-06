'use strict';
/* 汽水音乐 搜索/解析/下载 · Node 版前端（所有取流都在服务端完成） */

var $ = function (id) { return document.getElementById(id); };
var form = $('form'), input = $('input'), btn = $('btn');
var statusEl = $('status'), resultEl = $('result'), audio = $('audio');
var searchSection = $('searchSection'), searchList = $('searchList');
var lyricLines = [], activeIdx = -1, current = null, currentMode = '';

/* ---------------- 工具 ---------------- */
function fmtTime(sec) {
  if (typeof sec !== 'number' || !isFinite(sec)) return '--:--';
  var s = Math.max(0, Math.round(sec));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
function fmtSize(b) {
  if (!b) return '';
  if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
  if (b >= 1024) return (b / 1024).toFixed(0) + ' KB';
  return b + ' B';
}
function fmtBitrate(b) { return b ? Math.round(b / 1000) + ' kbps' : ''; }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
function setStatus(text, kind) {
  if (!text) { statusEl.hidden = true; statusEl.textContent = ''; statusEl.className = 'status'; return; }
  statusEl.hidden = false;
  statusEl.textContent = text;
  statusEl.className = 'status ' + (kind || '');
}

/* ---------------- 输入类型判定 ---------------- */
function classify(v) {
  var s = String(v || '').trim();
  if (!s) return 'empty';
  if (/^https?:\/\//i.test(s) || /[a-zA-Z0-9.-]+\.[a-z]{2,}\//.test(s)) return 'link';
  if (/^[0-9]{10,25}$/.test(s)) return 'id';
  return 'keyword';
}

/* ---------------- 歌词（LRC 行级 / KRC 词级） ---------------- */
function parseLyrics(raw) {
  if (!raw || typeof raw !== 'string') return [];
  var out = [];
  raw.replace(/\r/g, '').split('\n').forEach(function (line) {
    var t = line.trim();
    if (!t) return;
    var krc = /^\[(\d+),(\d+)\](.*)$/.exec(t);
    if (krc) {
      var start = Number(krc[1]) / 1000;
      var body = krc[3] || '';
      var text = '';
      var re = /\(([0-9]+),([0-9]+)\)/g, m;
      while ((m = re.exec(body)) !== null) {
        text += body.slice(re.lastIndex - m[0].length - 1 >= 0 ? 0 : 0, 0);
      }
      text = body.replace(/\(([0-9]+),([0-9]+)\)/g, '').trim();
      if (text) out.push({ time: start, text: text });
      return;
    }
    var lrc = /^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/.exec(t);
    if (lrc) {
      var txt = (lrc[3] || '').trim();
      if (txt) out.push({ time: Number(lrc[1]) * 60 + Number(lrc[2]), text: txt });
    }
  });
  out.sort(function (a, b) { return a.time - b.time; });
  return out;
}
function stamp(sec) {
  return String(Math.floor(sec / 60)).padStart(2, '0') + ':' +
    String(Math.floor(sec % 60)).padStart(2, '0') + '.' +
    String(Math.round((sec % 1) * 1000)).padStart(3, '0');
}

/* ---------------- 搜索 ---------------- */
function renderSearch(items, keyword) {
  searchList.innerHTML = '';
  if (!items.length) {
    searchList.innerHTML = '<div class="empty">没有搜到「' + esc(keyword) + '」相关歌曲，换个关键词试试</div>';
    $('searchNote').textContent = '';
    searchSection.hidden = false;
    return;
  }
  $('searchNote').textContent = '共 ' + items.length + ' 首';
  items.forEach(function (it) {
    var row = document.createElement('div');
    row.className = 'srow';
    row.innerHTML =
      (it.artwork ? '<img src="' + esc(it.artwork) + '" alt="" loading="lazy" />' : '<span class="sg">♫</span>') +
      '<span class="sinfo"><span class="st">' + esc(it.title || '未知曲目') + '</span>' +
      '<span class="sa">' + esc(it.artist || '未知歌手') + '</span></span>' +
      '<span class="sd">' + (it.duration ? fmtTime(it.duration) : '') + '</span>' +
      '<span class="sg">解析 ›</span>';
    row.addEventListener('click', function () { resolveTrack(it.id, it.title, it.artist); });
    searchList.appendChild(row);
  });
  searchSection.hidden = false;
}

async function doSearch(keyword) {
  setStatus('正在搜索「' + keyword + '」…', 'busy');
  resultEl.hidden = true;
  searchSection.hidden = false;
  searchList.innerHTML = '<div class="empty">搜索中…</div>';
  try {
    var res = await fetch('/api/search?q=' + encodeURIComponent(keyword) + '&limit=30');
    var json = await res.json();
    if (!json.ok) throw new Error(json.error || '搜索失败');
    var items = json.data && json.data.items ? json.data.items : [];
    renderSearch(items, keyword);
    setStatus('搜索完成：' + keyword + '（' + items.length + ' 首），点一条即可解析下载', 'ok');
  } catch (e) {
    searchList.innerHTML = '<div class="empty">搜索失败：' + esc((e && e.message) || e) + '</div>';
    setStatus('搜索失败：' + ((e && e.message) || e), 'err');
  }
}

/* ---------------- 解析 ---------------- */
function renderTrack(d) {
  current = d;
  $('title').textContent = d.title || '未知曲目';
  $('artist').textContent = d.artist || '未知歌手';
  $('album').textContent = d.album ? '专辑：' + d.album : '';
  $('chipDur').textContent = '时长 ' + fmtTime(d.duration);
  $('chipId').textContent = 'ID ' + d.id;
  $('chipVia').textContent = '通道 ' + (d.via || '直连网关');

  var img = $('cover');
  if (d.artwork) { img.src = d.artwork; img.onerror = function () { img.removeAttribute('src'); }; }
  else img.removeAttribute('src');

  var box = $('tracks');
  box.innerHTML = '';
  var list = d.tracks || [];
  var hasMaster = list.some(function (t) { return t.quality === 'master'; });
  $('qualityNote').textContent = list.length
    ? (hasMaster ? 'master 源文件已置顶 · ' : '未获取到 master，已保留其他可用音质 · ') + '共 ' + list.length + ' 个可用'
    : '暂无可下载的明文音频';

  list.forEach(function (t) {
    var name = (d.title || 'track') + (d.artist ? ' - ' + d.artist : '');
    var qualityName = t.quality === 'master' ? 'master · 源文件' : t.quality;
    var fallbackNote = t.fallbackFrom ? ' · 由 ' + t.fallbackFrom + ' 回退' : '';
    var base = '/api/audio?u=' + encodeURIComponent(t.url) +
      '&name=' + encodeURIComponent(name) +
      '&format=' + encodeURIComponent(t.format || '') +
      '&q=' + encodeURIComponent(t.quality);
    var div = document.createElement('div');
    div.className = 'track-item';
    div.innerHTML =
      '<span class="q-badge">' + esc(qualityName) + '</span>' +
      '<span class="q-info"><b>' + esc(fmtSize(t.size) + ' · ' + fmtBitrate(t.bitrate)) + '</b>' +
      '<span>' + esc((t.format || 'audio').toUpperCase() + (t.label ? ' · ' + t.label : '') + fallbackNote) + '</span></span>' +
      '<span class="q-acts">' +
      '<button type="button" class="q-act q-play">试听</button>' +
      '<a class="q-act q-dl" href="' + base + '&dl=1" download>下载</a>' +
      '</span>';
    div.querySelector('.q-play').addEventListener('click', function () {
      var rows = box.querySelectorAll('.track-item');
      for (var i = 0; i < rows.length; i++) rows[i].classList.remove('playing');
      div.classList.add('playing');
      loadAudio(base + '&dl=0', t.quality + ' · ' + name);
      audio.play().catch(function () {});
    });
    div.querySelector('.q-dl').addEventListener('click', function () {
      div.classList.add('downloading');
      setTimeout(function () { div.classList.remove('downloading'); }, 2500);
    });
    box.appendChild(div);
  });

  resultEl.hidden = false;
  resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderLyrics(raw) {
  var box = $('lyrics');
  lyricLines = parseLyrics(raw);
  activeIdx = -1;
  if (!lyricLines.length) {
    box.innerHTML = '<p class="lyrics-empty">这首歌没有获取到歌词</p>';
    $('lyricNote').textContent = '';
    return;
  }
  $('lyricNote').textContent = '共 ' + lyricLines.length + ' 行';
  box.innerHTML = lyricLines.map(function (l, i) {
    return '<p class="lyric-line" data-i="' + i + '"><span class="t">' + stamp(l.time) + '</span><span class="w">' + esc(l.text) + '</span></p>';
  }).join('');
}
function syncLyric() {
  if (!lyricLines.length) return;
  var t = audio.currentTime, idx = -1;
  for (var i = 0; i < lyricLines.length; i++) {
    if (lyricLines[i].time <= t + 0.15) idx = i; else break;
  }
  if (idx === activeIdx) return;
  activeIdx = idx;
  var items = $('lyrics').querySelectorAll('p.lyric-line');
  for (var j = 0; j < items.length; j++) items[j].classList.remove('active');
  if (idx >= 0 && items[idx]) {
    items[idx].classList.add('active');
    $('lyrics').scrollTo({ top: items[idx].offsetTop - $('lyrics').clientHeight / 3, behavior: 'smooth' });
  }
}
audio.addEventListener('timeupdate', syncLyric);

/* ---------------- 播放器 ---------------- */
var pbtn = $('pbtn'), pfill = $('pfill'), phead = $('phead'), ptrack = $('ptrack'),
    ptime = $('ptime'), pdur = $('pdur'), pname = $('pname');
function fmtClock(sec) {
  if (typeof sec !== 'number' || !isFinite(sec) || sec < 0) sec = 0;
  return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
}
function setPlaying(on) {
  pbtn.textContent = on ? '❚❚' : '▶';
  pbtn.setAttribute('aria-label', on ? '暂停' : '播放');
}
function loadAudio(src, label) {
  audio.src = src;
  try { audio.load(); } catch (e) {}
  pname.textContent = label || '';
  pfill.style.width = '0%';
  phead.style.left = '0%';
  ptime.textContent = '00:00';
  pdur.textContent = '00:00';
  setPlaying(false);
}
pbtn.addEventListener('click', function () {
  if (!audio.getAttribute('src')) return;
  if (audio.paused) audio.play().catch(function () {});
  else audio.pause();
});
audio.addEventListener('play', function () { setPlaying(true); });
audio.addEventListener('pause', function () { setPlaying(false); });
audio.addEventListener('ended', function () {
  setPlaying(false); pfill.style.width = '0%'; phead.style.left = '0%';
});
audio.addEventListener('loadedmetadata', function () { pdur.textContent = fmtClock(audio.duration); });
audio.addEventListener('timeupdate', function () {
  var d = audio.duration || 0, t = audio.currentTime || 0;
  var pct = d ? (t / d * 100) : 0;
  pfill.style.width = pct + '%';
  phead.style.left = pct + '%';
  ptime.textContent = fmtClock(t);
});
ptrack.addEventListener('click', function (e) {
  var d = audio.duration || 0;
  if (!d) return;
  var rect = ptrack.getBoundingClientRect();
  var ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  audio.currentTime = ratio * d;
});

async function resolveTrack(idOrUrl, title, artist) {
  btn.disabled = true;
  searchSection.hidden = true;
  setStatus('正在解析' + (title ? '「' + title + '」' : '') + '…', 'busy');
  resultEl.hidden = true;
  try {
    var res = await fetch('/api/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: String(idOrUrl) }),
    });
    var json = await res.json();
    if (!json.ok) throw new Error(json.error || '解析失败');
    renderTrack(json.data);
    setStatus('解析成功：' + (json.data.title || '') + ' — ' + (json.data.artist || ''), 'ok');
    try {
      var lr = await fetch('/api/lyrics?id=' + encodeURIComponent(json.data.id));
      var lj = await lr.json();
      renderLyrics(lj.data && (lj.data.rawLrc || lj.data.translation || ''));
    } catch (e) { renderLyrics(''); }
  } catch (e) {
    setStatus('解析失败：' + ((e && e.message) || e), 'err');
    resultEl.hidden = true;
  } finally {
    btn.disabled = false;
  }
}

/* ---------------- 主流程 ---------------- */
form.addEventListener('submit', function (e) {
  e.preventDefault();
  var v = input.value.trim();
  if (!v) { setStatus('请输入歌名或分享链接', 'err'); return; }
  var kind = classify(v);
  if (kind === 'keyword') doSearch(v);
  else resolveTrack(v);
});

$('copyLink').addEventListener('click', function () {
  if (!current) return;
  var url = 'https://music.douyin.com/qishui/share/track?track_id=' + encodeURIComponent(current.id);
  var b = this;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(function () {
      b.textContent = '已复制 ✓';
      setTimeout(function () { b.textContent = '复制分享链接'; }, 1600);
    }).catch(function () { window.prompt('复制下面的分享链接：', url); });
  } else {
    window.prompt('复制下面的分享链接：', url);
  }
});

/* https 页面提示改用 http 打开 */
(function () {
  if (location.protocol !== 'https:') return;
  var w = $('schemeWarn'), a = $('httpLink');
  if (!w || !a) return;
  a.href = location.href.replace(/^https:/i, 'http:');
  w.hidden = false;
})();
