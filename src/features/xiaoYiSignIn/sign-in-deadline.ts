export async function withSignInDeadline<T>(
  signal: AbortSignal,
  timeoutMs: number,
  request: (boundedSignal: AbortSignal) => Promise<T>,
): Promise<T> {
  signal.throwIfAborted();
  const controller = new AbortController();
  let rejectRequest!: (reason: unknown) => void;
  const interrupted = new Promise<never>((_, reject) => { rejectRequest = reject; });
  const abort = (reason: unknown) => {
    rejectRequest(reason);
    controller.abort(reason);
  };
  const onAbort = () => abort(signal.reason);
  signal.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(() => abort(new DOMException("请求超时", "TimeoutError")), timeoutMs);
  try {
    return await Promise.race([interrupted, request(controller.signal)]);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onAbort);
  }
}
