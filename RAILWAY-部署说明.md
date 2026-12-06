# Railway 公网部署说明

## 已准备好的内容
- `Dockerfile`：使用 Node.js 22 运行项目
- `railway.json`：指定构建、启动和健康检查
- 原项目代码保持不变

## 部署步骤
1. 将本目录中的项目上传到你自己的 GitHub 私有仓库（不要公开 provider 文件或任何密钥）。
2. 登录 https://railway.com/ ，选择 **New Project → Deploy from GitHub Repo**，授权并选择该仓库。
3. 在 Railway 项目 Variables 中配置：
   - `QISHUI_GATEWAY`：你有权使用的网关地址
   - `QISHUI_KEY`：该网关分配给你的访问密钥（不要提交到 GitHub）
4. 等待构建完成，在 **Settings → Networking → Generate Domain** 生成 `*.up.railway.app` 公网域名。
5. 打开域名检查页面；健康检查地址为 `/api/health`。

## 公开前的重要提醒
- 该项目会把第三方接口返回的媒体地址代理给访问者。请仅在你拥有授权的音频/接口范围内使用，并确认第三方服务条款允许。
- 原项目 API 没有用户登录、配额或速率限制。不要在未加访问控制的情况下公开分享；否则陌生人可能消耗你的网关额度或滥用代理。
- `QISHUI_KEY` 是服务端密钥，只能放在 Railway Variables，绝不能放进前端代码、GitHub 文件或聊天消息。
- Railway 的公网域名需要由你自己的 Railway 账号创建；此部署包不会自动登录或替你创建账号/项目。

## 本地检查
要求 Node.js 18 或更高版本：
```bash
npm test
npm start
```
