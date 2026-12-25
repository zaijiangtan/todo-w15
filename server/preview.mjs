import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT || 4175);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

/** @type {{id: number, text: string, completed: boolean}[]} */
let todos = [
  { id: 1, text: '完成 Mock API 接口封装', completed: true },
  { id: 2, text: '验证 AbortController 取消竞态', completed: false },
  { id: 3, text: '执行 Lighthouse 性能实测', completed: false },
];
let nextId = 4;
const idempotencyCache = new Map();

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) reject(new Error('Body too large'));
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function handleApi(req, res, url) {
  const delay = Math.min(Number(url.searchParams.get('delay') || 0), 3000);
  if (delay > 0) await sleep(delay);

  const fail = url.searchParams.get('fail');
  if (fail === '404') {
    return sendJson(res, 404, { code: 'NOT_FOUND', message: '接口资源不存在 (404)' });
  }
  if (fail === '500') {
    return sendJson(res, 500, { code: 'SERVER_ERROR', message: '服务器内部错误 (500)' });
  }
  if (fail === 'biz') {
    return sendJson(res, 200, { code: 4001, message: '业务错误：参数校验未通过', data: null });
  }
  if (fail === 'bad-json') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end('{invalid-json');
    return;
  }

  // GET /api/stats
  if (url.pathname === '/api/stats' && req.method === 'GET') {
    const total = todos.length;
    const completed = todos.filter((t) => t.completed).length;
    return sendJson(res, 200, {
      total,
      completed,
      active: total - completed,
    });
  }

  // GET /api/todos
  if (url.pathname === '/api/todos' && req.method === 'GET') {
    const filter = url.searchParams.get('filter') || 'all';
    const data =
      filter === 'active'
        ? todos.filter((t) => !t.completed)
        : filter === 'completed'
          ? todos.filter((t) => t.completed)
          : todos;
    return sendJson(res, 200, data);
  }

  // POST /api/todos
  if (url.pathname === '/api/todos' && req.method === 'POST') {
    const idemKey = req.headers['idempotency-key'];
    if (typeof idemKey === 'string' && idempotencyCache.has(idemKey)) {
      return sendJson(res, 200, idempotencyCache.get(idemKey));
    }
    let body;
    try {
      body = JSON.parse(await readBody(req));
    } catch {
      return sendJson(res, 400, { code: 'BAD_JSON', message: '请求体 JSON 非法' });
    }
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) {
      return sendJson(res, 400, { code: 'INVALID_TEXT', message: '待办内容不能为空' });
    }
    if (text.length > 50) {
      return sendJson(res, 400, { code: 'INVALID_TEXT', message: '待办内容最多 50 字' });
    }
    const created = { id: nextId++, text, completed: false };
    todos = [...todos, created];
    if (typeof idemKey === 'string' && idemKey) {
      idempotencyCache.set(idemKey, created);
    }
    return sendJson(res, 201, created);
  }

  // PUT / DELETE /api/todos/:id
  const match = /^\/api\/todos\/(\d+)$/.exec(url.pathname);
  if (match) {
    const id = Number(match[1]);
    const idx = todos.findIndex((t) => t.id === id);
    if (idx === -1) {
      return sendJson(res, 404, { code: 'NOT_FOUND', message: `任务 #${id} 不存在` });
    }
    if (req.method === 'PUT') {
      let body;
      try {
        body = JSON.parse(await readBody(req));
      } catch {
        return sendJson(res, 400, { code: 'BAD_JSON', message: '请求体 JSON 非法' });
      }
      const current = todos[idx];
      const updated = {
        ...current,
        completed:
          typeof body?.completed === 'boolean' ? body.completed : current.completed,
        text:
          typeof body?.text === 'string' && body.text.trim()
            ? body.text.trim().slice(0, 50)
            : current.text,
      };
      todos = todos.map((t) => (t.id === id ? updated : t));
      return sendJson(res, 200, updated);
    }
    if (req.method === 'DELETE') {
      todos = todos.filter((t) => t.id !== id);
      res.writeHead(204);
      res.end();
      return;
    }
  }

  // Reset helper for automated testing
  if (url.pathname === '/api/__reset' && req.method === 'POST') {
    todos = [
      { id: 1, text: '完成 Mock API 接口封装', completed: true },
      { id: 2, text: '验证 AbortController 取消竞态', completed: false },
      { id: 3, text: '执行 Lighthouse 性能实测', completed: false },
    ];
    nextId = 4;
    idempotencyCache.clear();
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { code: 'NOT_FOUND', message: `API 路由不存在: ${url.pathname}` });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  if (url.pathname.startsWith('/api/')) {
    try {
      await handleApi(req, res, url);
    } catch (err) {
      sendJson(res, 500, {
        code: 'INTERNAL',
        message: err instanceof Error ? err.message : '未知服务异常',
      });
    }
    return;
  }

  const safePath = path.normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(distDir, safePath === '/' ? 'index.html' : safePath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA History Fallback
    filePath = path.join(distDir, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`todo-w15 preview server listening at http://127.0.0.1:${PORT}`);
});
