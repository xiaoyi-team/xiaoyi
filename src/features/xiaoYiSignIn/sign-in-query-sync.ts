import { CancelledError, type QueryClient, type QueryKey } from "@tanstack/react-query";

export const STAT_QUERY_KEY = ["xiaoYiSignIn", "stat"] as const;
export const CALENDAR_QUERY_PREFIX = ["xiaoYiSignIn", "calendar"] as const;
export const AWARD_LIST_QUERY_KEY = ["xiaoYiSignIn", "awardList"] as const;

type WriteBatch = {
  count: number;
  done: Promise<void>;
  release: () => void;
  interrupted: Map<string, QueryKey>;
  confirmedKeys: Set<string>;
};
type SyncState = {
  version: number;
  writes?: WriteBatch;
  refreshes: Map<string, { owner: object | undefined; promise: Promise<void> }>;
};
const byClient = new WeakMap<QueryClient, SyncState>();

function stateFor(client: QueryClient) {
  let state = byClient.get(client);
  if (!state) {
    state = { version: 0, refreshes: new Map() };
    byClient.set(client, state);
  }
  return state;
}

function isSignInData(key: QueryKey) {
  return key[0] === STAT_QUERY_KEY[0] &&
    (key[1] === STAT_QUERY_KEY[1] || key[1] === CALENDAR_QUERY_PREFIX[1] || key[1] === AWARD_LIST_QUERY_KEY[1]);
}

export function beginSignInWrite(client: QueryClient) {
  const state = stateFor(client);
  if (!state.writes) {
    let release!: () => void;
    const done = new Promise<void>(resolve => { release = resolve; });
    state.writes = { count: 0, done, release, interrupted: new Map(), confirmedKeys: new Set() };
  }
  const writes = state.writes;
  state.version++;
  state.refreshes.clear();
  writes.count++;
  // Keep canceled active queries recoverable even when the POST fails.
  const filter = { predicate: (query: { queryKey: QueryKey; state: { fetchStatus: string } }) =>
    isSignInData(query.queryKey) && query.state.fetchStatus !== "idle" };
  for (const query of client.getQueryCache().findAll(filter)) writes.interrupted.set(query.queryHash, query.queryKey);
  void client.cancelQueries(filter);

  let settled = false;
  return (confirmedMonth?: string, resumeReads = true) => {
    if (settled) return;
    settled = true;
    if (confirmedMonth) {
      state.version++;
      for (const key of [STAT_QUERY_KEY, AWARD_LIST_QUERY_KEY, [...CALENDAR_QUERY_PREFIX, confirmedMonth]]) {
        writes.confirmedKeys.add(JSON.stringify(key));
      }
    }
    if (--writes.count !== 0) return;
    state.writes = undefined;
    writes.release();
    if (!resumeReads) return;
    void client.refetchQueries({
      type: "active",
      predicate: query => {
        const key = writes.interrupted.get(query.queryHash);
        return key !== undefined && !writes.confirmedKeys.has(JSON.stringify(key));
      },
    }, { cancelRefetch: false });
  };
}

export async function startSignInRead(client: QueryClient, signal: AbortSignal, isCurrent: () => boolean) {
  const state = stateFor(client);
  while (state.writes) await state.writes.done;
  const version = state.version;
  return () => {
    if (signal.aborted || !isCurrent() || state.writes || version !== state.version) throw new CancelledError({ revert: true });
  };
}

export async function shareSignInRefresh(
  client: QueryClient,
  key: QueryKey,
  isCurrent: () => boolean,
  refresh: () => Promise<void>,
  { owner, signal }: { owner?: object; signal?: AbortSignal } = {},
) {
  const state = stateFor(client);
  while (state.writes) await state.writes.done;
  signal?.throwIfAborted();
  if (!isCurrent()) return;
  const id = JSON.stringify(key);
  let work = state.refreshes.get(id);
  if (!work || work.owner !== owner) {
    const task = {
      owner,
      promise: Promise.resolve().then(async () => {
        signal?.throwIfAborted();
        if (!isCurrent() || state.refreshes.get(id) !== task) return;
        const pending = refresh();
        if (!signal) return pending;

        const filter = { queryKey: key, exact: true } as const;
        const query = client.getQueryCache().find(filter);
        const request = query?.promise;
        const cancel = () => {
          if (state.refreshes.get(id) !== task) return;
          state.refreshes.delete(id);
          if (isCurrent() && request) {
            // The same query key can already be fetching for a newer read or session.
            void client.cancelQueries({ ...filter, predicate: candidate =>
              candidate === query && candidate.promise === request && candidate.state.fetchStatus !== "idle",
            });
          }
        };
        signal.addEventListener("abort", cancel, { once: true });
        try {
          await pending;
          signal.throwIfAborted();
        } finally {
          signal.removeEventListener("abort", cancel);
        }
      }),
    };
    work = task;
    state.refreshes.set(id, work);
  }
  try {
    await work.promise;
  } finally {
    if (state.refreshes.get(id) === work) state.refreshes.delete(id);
  }
}
