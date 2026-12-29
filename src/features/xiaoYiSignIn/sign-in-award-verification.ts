import type { QueryClient } from "@tanstack/react-query";
import { withSignInDeadline } from "./sign-in-deadline";
import { AWARD_LIST_QUERY_KEY } from "./sign-in-query-sync";

export const AWARD_LIST_FILTER = { queryKey: AWARD_LIST_QUERY_KEY, exact: true } as const;

export async function verifySignInAwardList<T>(
  client: QueryClient,
  signal: AbortSignal,
  isCurrent: () => boolean,
  timeoutMs = 15_000,
): Promise<T | undefined> {
  return withSignInDeadline(signal, timeoutMs, async boundedSignal => {
    await client.cancelQueries(AWARD_LIST_FILTER);
    boundedSignal.throwIfAborted();
    if (!isCurrent()) return undefined;

    const query = client.getQueryCache().find(AWARD_LIST_FILTER);
    const previousUpdateCount = query?.state.dataUpdateCount ?? 0;
    const refetch = client.invalidateQueries({ ...AWARD_LIST_FILTER, refetchType: "active" }, { throwOnError: true });
    const request = query?.promise;
    const cancelVerification = () => {
      // Cancel only the query launched by this verification, never a newer refetch.
      if (request && query?.promise === request && query.state.fetchStatus !== "idle") {
        void client.cancelQueries({ ...AWARD_LIST_FILTER, predicate: candidate => candidate === query });
      }
    };
    boundedSignal.addEventListener("abort", cancelVerification, { once: true });
    try {
      await refetch;
      if (query?.state.fetchStatus === "paused") cancelVerification();
      if (!isCurrent() || boundedSignal.aborted || !query || client.getQueryCache().find(AWARD_LIST_FILTER) !== query || query.state.isInvalidated ||
          query.state.dataUpdateCount <= previousUpdateCount) return undefined;
      return client.getQueryData<T>(AWARD_LIST_QUERY_KEY);
    } finally {
      boundedSignal.removeEventListener("abort", cancelVerification);
    }
  });
}
