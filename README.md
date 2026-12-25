# todo-w15 (V5.0)

基于 V4.0（React + TypeScript + Vite + React Router）升级的待办列表应用，对接 `/api/todos` 与 `/api/stats` Mock API，完善错误处理、请求生命周期、`AbortController` 取消竞态、防重复提交与独立统计 Hook。

## 在线预览（GitHub Pages）

- 首页：https://zaijiangtan.github.io/todo-w15/
- 待办列表：https://zaijiangtan.github.io/todo-w15/todos
- 独立演示页：https://zaijiangtan.github.io/todo-w15/archive

> GitHub Pages 为纯静态托管，构建时通过 `VITE_USE_MOCK=true` 启用浏览器端 `mockAdapter.ts` 模拟 REST 接口（支持 `?delay`、`?fail=500`、`?statsFail=500`、`Idempotency-Key` 与 `204` 响应），并通过 `public/404.html` 实现 SPA 路由刷新回落。

## 本地验证（真实 HTTP Mock API）

```bash
npm install
npm run lint
npm run typecheck
npm run build
npm run preview   # http://127.0.0.1:4175，含真实 /api/todos 与 /api/stats 接口及 200 SPA Fallback
```

## 环境变量说明

- `.env.development`：`VITE_API_URL` 留空，开发期走 Vite `server.proxy` 转发 `/api`。
- `.env.production.example`：生产环境配置公开 API 域名前缀（严禁存放密钥）。
- GitHub Pages 部署：由 `.github/workflows/deploy.yml` 注入 `VITE_BASE=/todo-w15/` 与 `VITE_USE_MOCK=true`。
