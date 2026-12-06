# 汽水音乐分享链接解析下载站

一个输入框同时干两件事：

- **输入歌名 / 歌手** → 走汽水搜索接口列出候选，点一条即解析下载；
- **粘贴分享链接 / 短链 / 歌曲 ID** → 直接解析曲目信息、拉取各音质直链、下载 / 试听。

界面为**汽水音乐风格**（深墨黑底 + 汽水绿高亮），带自绘播放器与逐行歌词高亮。

业务逻辑**直接复用**上一阶段去混淆还原出来的 provider（`provider/qishui-molan-v1.3.0-解混淆.js`），
本项目只负责 HTTP 路由、静态页面和音频代理。

---

## 一、运行

零依赖（只用 Node 内置模块），**Node >= 18** 即可：

```bash
cd qishui-dl-site
node server.js                 # 或 npm start
# PORT=9000 HOST=127.0.0.1 node server.js
npm test                       # 运行无网络单元测试（Node 内置 node:test）
```

打开 `http://<host>:8080`。

| 环境变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `8080` | 监听端口 |
| `HOST` | `0.0.0.0` | 监听地址 |
| `QISHUI_PROVIDER` | `provider/qishui-molan-v1.3.0-解混淆.js` | provider 文件路径 |
| `QISHUI_GATEWAY` | `http://molan.guoyue2010.cn/qishui2.php` | 汽水网关地址 |
| `QISHUI_KEY` | `molan` | 网关鉴权 key（请求头 `key:`） |

> 站点自带 provider 副本，整个目录可直接拷走运行。

---

## 二、支持的输入

| 输入 | 例子 |
|---|---|
| 标准分享链接 | `https://music.douyin.com/qishui/share/track?track_id=7679293758169237554` |
| **汽水短链** | `https://qishui.douyin.com/s/iX7WJ2W2/` → 302 → `music.douyin.com/qishui/share/track?track_id=7512772704484722704` |
| 带文案的分享内容 | `【汽水音乐】稻香 … https://music.douyin.com/qishui/share/track?track_id=… 复制打开` |
| 其它短链 | `https://v.douyin.com/xxxxxx/`（服务端跟随重定向抽 track_id） |
| 纯歌曲 ID | `7679293758169237554`（10~25 位数字） |
| **歌名 / 歌手关键词** | `稻香`、`周杰伦`（非链接非纯数字即按关键词走搜索） |

> **短链为什么要服务端展开**：`qishui.douyin.com/s/<code>` 的 302 **没有 CORS 头**，
> 浏览器无法跨域读取，只能由服务端跟随重定向。本站的 `/api/expand` 就是干这个的。

前端按输入内容自动分流（`classify()`）：

```
含 http(s):// 或 xxx.yyy/  ->  link   -> links.resolve -> 解析流程
10~25 位纯数字              ->  id     -> 直接取该 track
其余                        ->  keyword -> handlers.search -> 候选列表 -> 点选即解析
```

解析链路：

```
links.resolve({url})        ->  { id }          抽 track_id / 跟随短链重定向
entities.get({entity:{id}}) ->  { title, artist, album, artwork, duration, qualities }
media.resolve({entity,quality}) -> { url, quality }   逐个音质取直链
lyrics.get({entity:{id}})  ->  { rawLrc }      KRC 词级歌词
```

---

## 三、HTTP 接口

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/api/health` | 运行状态：provider 路径、网关地址、manifest 名称 |
| `GET` | `/api/search?q=<关键词>&limit=30` | **搜索歌曲**：返回 `{id,title,artist,artwork,duration}` 候选列表 |
| `GET` | `/api/expand?url=<分享链接或短链>` | **展开短链**：服务端跟随重定向，返回 `{ id, finalUrl }` |
| `POST` | `/api/resolve` | body `{"url":"<链接或ID>"}` → 曲目信息 + 各音质直链 |
| `GET` | `/api/audio?u=<直链>&name=<文件名>&format=mp3&q=master&dl=1` | 音频代理：`dl=1` 附件下载，`dl=0` 内联播放 |

`/api/resolve` 响应示例：

```json
{
  "ok": true,
  "data": {
    "id": "7679293758169237554",
    "title": "稻香 (杰伦版)",
    "artist": "山石小子",
    "album": "稻香 (杰伦版)",
    "artwork": "https://p3-luna.douyinpic.com/...1080.image",
    "duration": 223.945,
    "shareUrl": "https://music.douyin.com/qishui/share/track?track_id=...",
    "tracks": [
      { "quality": "master", "url": "https://sf6-cdn-tos.douyinstatic.com/...",
        "size": 7166208, "bitrate": 256000, "format": "mp3", "ext": "mp3" }
    ]
  }
}
```

---

## 四、目录结构

```
qishui-dl-site/
├── server.js                 # 零依赖 HTTP 服务：路由 / 静态资源 / 音频代理
├── lib/provider-host.js      # 把还原版 provider 装进真实网络宿主（实现 ctx.http.request）
├── lib/quality-resolver.js   # master 优先探测、实际档位校验、去重与回退排序
├── test/                     # 无网络单元测试（node:test）
├── provider/                 # 去混淆还原版 provider（自包含副本）
│   └── qishui-molan-v1.3.0-解混淆.js
├── public/
│   ├── index.html
│   ├── app.js                # 输入分流 / 搜索 / 解析 / 自绘播放器 / KRC·LRC 歌词逐行高亮
│   └── style.css             # 汽水绿主题（深墨黑底 + #00e5a0 高亮）
├── package.json
└── README.md
```

---

## 五、实现要点

0. **搜索（`/api/search`）**
   - 直接复用还原版 provider 的 `handlers.search`，走汽水搜索接口
     （`api-vehicle.volcengine.com/v2/search/type`），返回 30 条真实候选；
   - 字段映射：`item_id`→`id`、`author_info.name`→`artist`、`cover_url`→`artwork`、`duration`→秒；
   - 因为走服务端代理，**不受浏览器 CORS 限制**，比纯静态版可靠得多。

1. **短链展开（`/api/expand`）**
   - `qishui.douyin.com/s/<code>/` → 302 → `music.douyin.com/qishui/share/track?track_id=<19位>`；
   - 302 **没有 CORS 头**，浏览器端读不到，必须服务端跟随；
   - 实现与 provider 的 `fetchViaGateway` 同款：`maxRedirects:0` 手动读 `Location`，
     最多跟 6 跳；必要时从最终页 HTML 里抽 `track_id`；
   - **注意**：汽水网关（`qishui2.php?id=<短码>`）虽然不报错，但会解析成**另一首歌**，不可用。

2. **provider 契约适配**
   还原版要求 `ctx.http.request(cfg)` 返回 `{status, headers, body}`，且 body 是**字符串**；
   `cfg.maxRedirects = 0` 时必须**不自动跟随重定向**（短链解析靠手动读 `Location`），
   这一点用 `fetch(url, { redirect: "manual" })` 实现。

3. **网关鉴权**
   网关要求请求头携带 `key: molan`（否则 HTTP 401 `unauthorized`）。
   该 key 来自还原版代码里的 `GATEWAY_KEY`，可用环境变量 `QISHUI_KEY` 覆盖。

4. **音频代理**
   - 直链来自 `sf6-cdn-tos.douyinstatic.com`，虽然 `Access-Control-Allow-Origin: *`，
     但仍走代理，方便统一加 `Referer`、正确的中文文件名，并避免浏览器直连被拦；
   - 透传 `Range`，支持播放器拖动进度条（实测 `206 Partial Content` 正常）；
   - `Content-Disposition` 按 RFC 6266 处理：ASCII 回退名 + `filename*=UTF-8''` 中文名；
     （只把中文塞进 `filename="..."` 会被 Node 直接拒绝，报 `Invalid character in header content`）。

5. **SSRF 防护**
   `/api/audio` 只放行 http/https 且拒绝内网地址（127./10./192.168./172.16-31./169.254./localhost），
   避免站点被当成开放代理。

6. **歌词**
   还原版返回的是 KRC 词级格式 `[9573,4999]冰(9573,293)在(9893,287)…`（毫秒 + 绝对偏移），
   前端解析成行并支持随播放进度高亮；也兼容普通 LRC `[mm:ss.mmm]文本`。

---

## 六、实测记录

（2026-12-06，沙箱内真实网络 + 真实 Chromium 浏览器）

| 项目 | 结果 |
|---|---|
| **关键词搜索** | ✅ `稻香` → 30 条真实候选（`/api/search`），封面图全部加载成功 |
| **输入自动分流** | ✅ 关键词→搜索 / 短链→解析 / 纯 ID→解析，三种输入在浏览器里分别命中正确分支 |
| 分享链接解析 | ✅ 稻香 (杰伦版) / 山石小子 / 时长 03:44 |
| **短链解析** | ✅ `https://qishui.douyin.com/s/iX7WJ2W2/` → 山水一程（6 档 + 47 行歌词） |
| 可用音质 | ✅ 4~7 档：master(MP3) / flac / 320k / 128k / 96k(M4A) / low |
| **加密档过滤** | ✅ `atmos`/`hires`（CENC）已剔除，不再出现「点了播不了」的死档 |
| 下载 | ✅ 经代理下载 7 166 208 B，MD5 与源 CDN **完全一致** |
| 断点续传 | ✅ `Range: bytes=1000-2999` → `206` + `Content-Range` 正确 |
| 试听播放 | ✅ `readyState=4`、`duration=223.94s` 与曲目一致、进度正常推进 |
| **自绘播放器** | ✅ 播放/暂停图标切换、进度条随播放推进、点击进度条可定位、音质标签正确 |
| 歌词 | ✅ 77 行，文本与时间轴正确，随播放逐行高亮 |
| 封面 | ✅ 1080p 图加载成功 |
| 浏览器控制台 | ✅ 无报错（`pageerror` 为空） |

7. **master 源文件优先与实际档位校验（本次改进）**
   - 原逻辑只遍历 `entity.qualities`，元数据漏列 Q01 时不会请求 master；现在始终先独立请求 Q01。
   - `Q01A` / `Q01B` 与 Q01 一样识别为 master，避免带后缀的源文件档被漏掉。
   - 以网关 `actual_code` 对应的实际音质为准；Q01 回退到 Q06 时显示 320k，不再冒称 master。
   - 同一实际档位去重，精确请求结果优先；列表顺序固定为 master → flac → 320k → 128k → 96k，不再按文件大小把 master 挤到后面。
   - 音频格式、码率与大小优先使用实际返回档位的元数据；master 不可用、加密或回退时，不影响其他明文音质下载。
   - `POST /api/resolve` 新增 `masterAvailable` 与 `qualityErrors` 字段；`tracks` 只包含实际可下载的音频。

---

## 七、限制与合规

- **master 取决于接口实际返回**：本站会对每首歌先探测 master，但接口没有该档位、仅返回加密流或回退其他档位时，无法凭空生成源文件。master 是源文件档位标识，不等于必然为无损格式，扩展名按实际返回格式确定。
- **加密档不提供**：`hires`(Q04) / `atmos`(Q05) 是 CENC 加密流（provider 的
  `media.resolve` 会回传 `cek`），浏览器无法解码、下载也只是密文。
  还原版 provider 会把这两档一并列进 `entity.qualities`，本站**主动过滤掉**
  （`if (r.encrypted === true) continue;`），只暴露明文档位
  （master / flac / 320k / 128k / 96k / low）。
- **依赖第三方网关**：直链由 `molan.guoyue2010.cn` 网关解析，该服务是个人/第三方服务，
  可用性不由本项目保证；网关失效时本站会返回明确的错误文案。
- **版权**：本项目仅做链接解析与转发，不存储、不分发音频。请遵守版权规定，
  仅供个人学习与试听使用。
