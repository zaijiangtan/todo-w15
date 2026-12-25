import { isTodo, type Todo } from '../core/todo';

const MOCK_STORAGE_KEY = 'w15-mock-api-todos';

const DEFAULT_TODOS: readonly Todo[] = [
  { id: 1, text: '完成 Mock API 接口封装', completed: true },
  { id: 2, text: '验证 AbortController 取消竞态', completed: false },
  { id: 3, text: '执行 Lighthouse 性能实测', completed: false },
];

const idempotencyCache = new Map<string, Todo>();

function readStore(): Todo[] {
  try {
    const raw = window.localStorage.getItem(MOCK_STORAGE_KEY);
    if (!raw) return DEFAULT_TODOS.map((item) => ({ ...item }));
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(isTodo)) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_TODOS.map((item) => ({ ...item }));
}

function writeStore(todos: readonly Todo[]): void {
  try {
    window.localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(todos));
  } catch {
    // ignore storage errors
  }
}

function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) {
    if (signal?.aborted) {
      return Promise.reject(new DOMException('The operation was aborted.', 'AbortError'));
    }
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      cleanup();
      reject(new DOMException('The operation was aborted.', 'AbortError'));
    };
    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
    };
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function jsonResponse(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export async function mockFetch(
  path: string,
  options: {
    readonly method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    readonly signal?: AbortSignal;
    readonly body?: unknown;
    readonly headers?: Record<string, string>;
  } = {},
): Promise<Response> {
  const method = options.method ?? 'GET';
  const url = new URL(path, 'https://mock.local');
  const delay = Math.min(Number(url.searchParams.get('delay') || 120), 3000);
  await waitWithSignal(delay, options.signal);

  const fail = url.searchParams.get('fail');
  if (fail === '404') {
    return jsonResponse(404, { code: 'NOT_FOUND', message: '接口资源不存在 (404)' });
  }
  if (fail === '500') {
    return jsonResponse(500, { code: 'SERVER_ERROR', message: '服务器内部错误 (500)' });
  }
  if (fail === 'biz') {
    return jsonResponse(200, { code: 4001, message: '业务错误：参数校验未通过', data: null });
  }
  if (fail === 'bad-json') {
    return new Response('{invalid-json', {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  let todos = readStore();

  if (url.pathname === '/api/stats' && method === 'GET') {
    const total = todos.length;
    const completed = todos.filter((item) => item.completed).length;
    return jsonResponse(200, { total, completed, active: total - completed });
  }

  if (url.pathname === '/api/todos' && method === 'GET') {
    const filter = url.searchParams.get('filter') || 'all';
    const data =
      filter === 'active'
        ? todos.filter((item) => !item.completed)
        : filter === 'completed'
          ? todos.filter((item) => item.completed)
          : todos;
    return jsonResponse(200, data);
  }

  if (url.pathname === '/api/todos' && method === 'POST') {
    const idemKey = options.headers?.['Idempotency-Key'];
    if (idemKey && idempotencyCache.has(idemKey)) {
      return jsonResponse(200, idempotencyCache.get(idemKey));
    }
    const body = options.body as { text?: unknown } | undefined;
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) {
      return jsonResponse(400, { code: 'INVALID_TEXT', message: '待办内容不能为空' });
    }
    if (text.length > 50) {
      return jsonResponse(400, { code: 'INVALID_TEXT', message: '待办内容最多 50 字' });
    }
    const nextId = todos.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const created: Todo = { id: nextId, text, completed: false };
    todos = [...todos, created];
    writeStore(todos);
    if (idemKey) idempotencyCache.set(idemKey, created);
    return jsonResponse(201, created);
  }

  const match = /^\/api\/todos\/(\d+)$/.exec(url.pathname);
  if (match) {
    const id = Number(match[1]);
    const current = todos.find((item) => item.id === id);
    if (!current) {
      return jsonResponse(404, { code: 'NOT_FOUND', message: `任务 #${id} 不存在` });
    }
    if (method === 'PUT') {
      const body = options.body as { completed?: unknown; text?: unknown } | undefined;
      const updated: Todo = {
        ...current,
        completed: typeof body?.completed === 'boolean' ? body.completed : current.completed,
        text:
          typeof body?.text === 'string' && body.text.trim()
            ? body.text.trim().slice(0, 50)
            : current.text,
      };
      todos = todos.map((item) => (item.id === id ? updated : item));
      writeStore(todos);
      return jsonResponse(200, updated);
    }
    if (method === 'DELETE') {
      todos = todos.filter((item) => item.id !== id);
      writeStore(todos);
      return new Response(null, { status: 204 });
    }
  }

  return jsonResponse(404, { code: 'NOT_FOUND', message: `API 路由不存在: ${url.pathname}` });
}
