export async function withActivityDeadline<T>(
  controller: AbortController,
  milliseconds: number,
  run: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const { signal } = controller;
  signal.throwIfAborted();
  let onAbort: () => void = () => {};
  const cancelled = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  const timer = setTimeout(() => {
    controller.abort(new DOMException("活动请求等待超时。", "TimeoutError"));
  }, milliseconds);
  try {
    const task = Promise.resolve().then(() => {
      signal.throwIfAborted();
      return run(signal);
    });
    return await Promise.race([task, cancelled]);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onAbort);
  }
}
