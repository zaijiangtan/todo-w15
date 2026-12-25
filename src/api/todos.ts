import {
  isTodo,
  isTodoArray,
  isTodoStats,
  type Filter,
  type Todo,
  type TodoStats,
} from '../core/todo';
import { mockFetch } from './mockAdapter';

export const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export type ApiErrorKind = 'network' | 'http' | 'business' | 'parse';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const labelMap: Record<ApiErrorKind, string> = {
      network: '网络错误',
      http: `HTTP 错误${error.status ? ` (${error.status})` : ''}`,
      business: '业务错误',
      parse: '数据格式错误',
    };
    return `${labelMap[error.kind]}：${error.message}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return '发生未知错误，请稍后重试';
}

interface RequestOptions {
  readonly signal?: AbortSignal;
  readonly method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  readonly body?: unknown;
  readonly headers?: Record<string, string>;
}

async function requestJson(
  path: string,
  options: RequestOptions = {},
): Promise<unknown> {
  const url = `${API_BASE}${path}`;
  let response: Response;
  try {
    response = USE_MOCK
      ? await mockFetch(path, options)
      : await fetch(url, {
          method: options.method ?? 'GET',
          signal: options.signal,
          headers: {
            ...(options.body !== undefined
              ? { 'Content-Type': 'application/json' }
              : {}),
            ...options.headers,
          },
          body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        });
  } catch (err: unknown) {
    if (isAbortError(err)) throw err;
    throw new ApiError('network', '无法连接服务器，请检查网络或服务状态');
  }

  if (!response.ok) {
    let detail = `请求失败 (${response.status})`;
    try {
      const payload: unknown = await response.json();
      if (
        typeof payload === 'object' &&
        payload !== null &&
        'message' in payload &&
        typeof (payload as Record<string, unknown>).message === 'string'
      ) {
        detail = (payload as Record<string, unknown>).message as string;
      }
    } catch {
      // ignore non-json error body
    }
    throw new ApiError('http', detail, response.status);
  }

  if (response.status === 204) {
    return undefined;
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ApiError('parse', '响应不是合法 JSON');
  }

  if (
    typeof data === 'object' &&
    data !== null &&
    !Array.isArray(data) &&
    'code' in data &&
    typeof (data as Record<string, unknown>).code === 'number' &&
    (data as Record<string, unknown>).code !== 0
  ) {
    const rec = data as Record<string, unknown>;
    const msg = typeof rec.message === 'string' ? rec.message : '业务处理失败';
    throw new ApiError('business', msg, response.status);
  }

  return data;
}

export async function fetchTodos(
  options: {
    readonly filter?: Filter;
    readonly signal?: AbortSignal;
    readonly query?: string;
  } = {},
): Promise<Todo[]> {
  const params = new URLSearchParams();
  if (options.filter && options.filter !== 'all') {
    params.set('filter', options.filter);
  }
  if (options.query) {
    const extra = new URLSearchParams(options.query);
    extra.forEach((value, key) => params.set(key, value));
  }
  const qs = params.toString();
  const data = await requestJson(`/api/todos${qs ? `?${qs}` : ''}`, {
    signal: options.signal,
  });
  if (!Array.isArray(data) || !isTodoArray(data)) {
    throw new ApiError('parse', '接口返回的待办列表结构不符合约定');
  }
  return data;
}

export async function fetchStats(
  options: { readonly signal?: AbortSignal; readonly query?: string } = {},
): Promise<TodoStats> {
  const qs = options.query ? `?${options.query}` : '';
  const data = await requestJson(`/api/stats${qs}`, {
    signal: options.signal,
  });
  if (!isTodoStats(data)) {
    throw new ApiError('parse', '接口返回的统计数据结构不符合约定');
  }
  return data;
}

export async function createTodo(
  text: string,
  idempotencyKey?: string,
): Promise<Todo> {
  const data = await requestJson('/api/todos', {
    method: 'POST',
    body: { text },
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
  });
  if (!isTodo(data)) {
    throw new ApiError('parse', '创建任务返回的数据结构不符合约定');
  }
  return data;
}

export async function updateTodo(
  id: number,
  completed: boolean,
): Promise<Todo> {
  const data = await requestJson(`/api/todos/${id}`, {
    method: 'PUT',
    body: { completed },
  });
  if (!isTodo(data)) {
    throw new ApiError('parse', '更新任务返回的数据结构不符合约定');
  }
  return data;
}

export async function deleteTodo(id: number): Promise<void> {
  await requestJson(`/api/todos/${id}`, {
    method: 'DELETE',
  });
}
