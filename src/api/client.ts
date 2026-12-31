
const API_BASE = import.meta.env?.VITE_API_BASE_URL
  ?.trim()
  .replace(/\/+$/, "");

export function getApiBaseUrl(): string {
  if (!API_BASE) {
    throw new ApiError("暂未配置后端接口地址，请检查 .env 中的 VITE_API_BASE_URL。", 0);
  }
  if (new URL(API_BASE).origin !== API_BASE || !API_BASE.startsWith("https://")) {
    throw new ApiError("VITE_API_BASE_URL 必须是无路径的 HTTPS 域名。", 0);
  }
  return API_BASE;
}

const ACCESS_TOKEN_KEY = "access_token";
const TOKEN_TYPE_KEY = "token_type";
const REMEMBER_LOGIN_KEY = "remember_login";

export function isSharedAuthStorageChange(event: StorageEvent): boolean {
  return event.storageArea === localStorage && (
    event.key === null ||
    event.key === ACCESS_TOKEN_KEY ||
    event.key === TOKEN_TYPE_KEY ||
    event.key === REMEMBER_LOGIN_KEY
  );
}

/**
 * 当任何接口返回 401 时，
 * 通知 AuthContext 登录状态已经失效。
 */
export const AUTH_UNAUTHORIZED_EVENT =
  "auth:unauthorized";

/**
 * 统一接口错误类型
 */
export type ApiRequestPhase = "preparing" | "fetch-invoked" | "response-received" | "response-processing";

export class ApiError extends Error {
  phase?: ApiRequestPhase;
  responseStatus?: number;
  status: number;
  data: unknown;
  readonly bizCode?: string;

  constructor(
    message: string,
    status: number,
    data?: unknown,
    bizCode?: string,
    options?: ErrorOptions,
  ) {
    super(message, options);

    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.bizCode = bizCode;
  }
}

/**
 * ================================
 * Token 管理
 * ================================
 *
 * remember = true：
 *   localStorage，保持登录
 *
 * remember = false：
 *   sessionStorage，当前标签页会话
 */

/**
 * 清除所有登录凭证。
 *
 * 同时清理两种存储，防止旧 Token
 * 在切换登录方式时继续生效。
 */
export function clearAuthToken() {
  localStorage.removeItem(
    ACCESS_TOKEN_KEY
  );

  localStorage.removeItem(
    TOKEN_TYPE_KEY
  );

  localStorage.removeItem(
    REMEMBER_LOGIN_KEY
  );

  sessionStorage.removeItem(
    ACCESS_TOKEN_KEY
  );

  sessionStorage.removeItem(
    TOKEN_TYPE_KEY
  );
}

/**
 * 保存 Token
 */
export function setAuthToken(
  accessToken: string,
  tokenType = "Bearer",
  remember = false
) {
  // 清除之前的登录状态
  clearAuthToken();

  // 根据用户是否勾选保持登录，选择存储方式
  const storage = remember
    ? localStorage
    : sessionStorage;

  storage.setItem(
    ACCESS_TOKEN_KEY,
    accessToken
  );

  storage.setItem(
    TOKEN_TYPE_KEY,
    tokenType || "Bearer"
  );

  if (remember) {
    localStorage.setItem(
      REMEMBER_LOGIN_KEY,
      "1"
    );
  }
}

/**
 * 获取当前登录使用的存储位置
 */
function getAuthStorage(): Storage {
  const remember =
    localStorage.getItem(
      REMEMBER_LOGIN_KEY
    ) === "1";

  return remember
    ? localStorage
    : sessionStorage;
}

/**
 * 获取 access_token
 */
export function getAccessToken():
  | string
  | null {
  return getAuthStorage().getItem(
    ACCESS_TOKEN_KEY
  );
}

/**
 * 获取 token_type
 */
export function getTokenType(): string {
  return (
    getAuthStorage().getItem(
      TOKEN_TYPE_KEY
    ) || "Bearer"
  );
}

/**
 * 判断本地是否存在 Token
 */
export function hasAuthToken(): boolean {
  return Boolean(
    getAccessToken()
  );
}

/**
 * 获取 Authorization 请求头
 *
 * 例如：
 * Bearer eyJhbGciOi...
 */
export function getAuthorizationHeader():
  | string
  | null {
  const token =
    getAccessToken();

  if (!token) {
    return null;
  }

  return `${getTokenType()} ${token}`;
}

/**
 * ================================
 * API 请求配置
 * ================================
 */

type ResponseType =
  | "blob"
  | "json"
  | "text"
  | "auto";

export interface ApiRequestOptions
  extends RequestInit {
  /** Synchronous hook immediately before fetch. Must not return a Promise. */
  beforeFetch?: () => undefined;
  /** Internal guard for requests tied to a particular identity session. */
  isAuthSessionCurrent?: () => boolean;
  /**
   * 是否携带 Token
   *
   * 默认 true
   */
  auth?: boolean;

  /**
   * 返回数据解析方式
   */
  responseType?: ResponseType;

  /** Use an explicit base URL, or an empty string for a same-origin path. */
  baseUrl?: string;
  onUnauthorizedResponse?: () => void;
}

/**
 * ================================
 * 从后端返回值中提取错误信息
 * ================================
 */
function extractErrorMessage(
  data: unknown
): string | null {
  if (typeof data === "string") {
    return data;
  }

  if (
    !data ||
    typeof data !== "object"
  ) {
    return null;
  }

  const object =
    data as Record<
      string,
      unknown
    >;

  /**
   * FastAPI 普通错误：
   *
   * {
   *   detail: "用户名或密码错误"
   * }
   */
  if (
    typeof object.detail ===
    "string"
  ) {
    return object.detail;
  }

  /**
   * FastAPI 422 校验错误：
   *
   * {
   *   detail: [
   *     {
   *       msg: "Field required"
   *     }
   *   ]
   * }
   */
  if (
    Array.isArray(
      object.detail
    )
  ) {
    const messages =
      object.detail
        .map((item) => {
          if (
            item &&
            typeof item ===
              "object" &&
            "msg" in item
          ) {
            const msg = (
              item as {
                msg?: unknown;
              }
            ).msg;

            return typeof msg ===
              "string"
              ? msg
              : "";
          }

          return "";
        })
        .filter(Boolean);

    if (
      messages.length > 0
    ) {
      return messages.join(
        "；"
      );
    }
  }

  /**
   * 兼容某些后端：
   *
   * {
   *   message: "..."
   * }
   */
  if (
    typeof object.message ===
    "string"
  ) {
    return object.message;
  }

  return null;
}

/**
 * ================================
 * 统一解析 Response
 * ================================
 */
async function parseResponse(
  response: Response,
  responseType: ResponseType
): Promise<unknown> {
  /**
   * 无返回内容
   */
  if (
    response.status === 204
  ) {
    return undefined;
  }

  if (responseType === "blob") return response.blob();

  const text =
    await response.text();

  if (!text) {
    return undefined;
  }

  /**
   * 明确要求文本
   */
  if (
    responseType === "text"
  ) {
    return text;
  }

  /**
   * 明确要求 JSON
   */
  if (
    responseType === "json"
  ) {
    try {
      return JSON.parse(text);
    } catch {
      throw new ApiError(
        "服务器返回的数据格式不正确。",
        response.status,
        text
      );
    }
  }

  /**
   * auto：
   * 自动判断 JSON / 文本
   */
  const contentType =
    response.headers.get(
      "content-type"
    ) || "";

  if (
    contentType.includes(
      "application/json"
    )
  ) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  /**
   * 有些后端虽然返回 JSON，
   * 但 Content-Type 设置不规范，
   * 所以这里再次尝试 JSON.parse。
   */
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * ================================
 * 全项目统一请求入口
 * ================================
 */
/** Adds lifecycle details without changing the error's existing type or message. */
function markPhase(error: unknown, phase: ApiRequestPhase, status?: number): Error {
  const result = error instanceof Error ? error : new Error(String(error), { cause: error });
  const properties: { phase: ApiRequestPhase; responseStatus?: number } = { phase };
  if (status !== undefined) properties.responseStatus = status;
  try {
    Object.defineProperties(result, {
      phase: { value: phase, configurable: true },
      ...(status !== undefined ? { responseStatus: { value: status, configurable: true } } : {}),
    });
    return result;
  } catch {
    if (error instanceof ApiError) {
      const wrapped = new ApiError(error.message, error.status, error.data, error.bizCode, { cause: error });
      wrapped.phase = phase;
      wrapped.responseStatus = status;
      return wrapped;
    }
    const wrapped = new Error(result.message, { cause: error });
    Object.assign(wrapped, properties);
    return wrapped;
  }
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  let phase: ApiRequestPhase = "preparing";
  let response: Response | undefined;
  try {
    const {
      auth = true,
      responseType = "auto",
      baseUrl,
      isAuthSessionCurrent,
      beforeFetch,
      onUnauthorizedResponse,
      ...fetchOptions
    } = options;
    const requestBaseUrl = baseUrl === "" ? "" : baseUrl?.trim().replace(/\/$/, "") || getApiBaseUrl();
    const headers = new Headers(fetchOptions.headers);
    if (auth) {
      const authorization = getAuthorizationHeader();
      if (authorization) headers.set("Authorization", authorization);
    }
    const url = `${requestBaseUrl}${path}`;
    // Validate the URL before the business hook; preserve the original fetch URL.
    new URL(url, window.location.href);
    const requestOptions = { ...fetchOptions, headers };
    const requestAuthorization = headers.get("Authorization");
    const isCurrentRequest = () =>
      !fetchOptions.signal?.aborted &&
      (isAuthSessionCurrent?.() ?? true) &&
      (!auth || requestAuthorization === getAuthorizationHeader());
    // Reject asynchronous hooks: a pending Promise cannot establish a synchronous boundary.
    const hookResult: unknown = beforeFetch?.();
    if (hookResult !== undefined) {
      if (hookResult instanceof Promise) void hookResult.catch(() => {});
      throw new TypeError("beforeFetch must return undefined synchronously.");
    }
    phase = "fetch-invoked";
    try {
      response = await fetch(url, requestOptions);
    } catch (error) {
      if (fetchOptions.signal?.aborted) throw error;
      throw new ApiError("无法连接服务器，请检查后端地址、网络连接或跨域配置。", 0);
    }
    phase = "response-received";
    if (response.status === 401 && isCurrentRequest()) {
      onUnauthorizedResponse?.();
      if (auth && requestAuthorization && isCurrentRequest()) {
        clearAuthToken();
        window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
      }
    }
    phase = "response-processing";
    const data = await parseResponse(response, response.ok ? responseType : "auto");
    phase = "response-received";
    if (!response.ok) {
      const message = response.status >= 500
        ? `服务器暂时无法处理请求（${response.status}），请稍后重试或联系后端排查。`
        : extractErrorMessage(data) || `请求失败：${response.status}`;
      throw new ApiError(message, response.status, data, response.headers.get("X-Biz-Code") ?? undefined);
    }
    return data as T;
  } catch (error) {
    throw markPhase(error, phase, response?.status);
  }
}
