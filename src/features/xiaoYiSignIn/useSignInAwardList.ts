import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/AuthContext";
import { getSignInAwardList, type SignInAward } from "./sign-in-award-list";
import { AWARD_LIST_QUERY_KEY, startSignInRead } from "./sign-in-query-sync";

export { AWARD_LIST_QUERY_KEY } from "./sign-in-query-sync";

export type SignInAwardListView =
  | { kind: "loading" }
  | { kind: "error"; retry: () => void }
  | { kind: "ready"; awards: SignInAward[]; retry?: () => void };

export function useSignInAwardList(): SignInAwardListView {
  const { initializing, isAuthenticated, user, isIdentityCurrent } = useAuth();
  const queryClient = useQueryClient();
  const session = useMemo(
    () => ({ initializing, isAuthenticated, user, isIdentityCurrent }),
    [initializing, isAuthenticated, user, isIdentityCurrent],
  );
  const [preparedSession, setPreparedSession] = useState<typeof session | null>(null);
  const enabled = preparedSession === session && !initializing && isAuthenticated && user !== null;
  const account = typeof user === "object" && user !== null ? user.user_id ?? user.uid : null;
  const storagePrefix = account !== undefined && account !== null && account !== ""
    ? `xiaoyi:award-verify:${JSON.stringify(account)}:` : null;
  const query = useQuery({
    queryKey: AWARD_LIST_QUERY_KEY,
    queryFn: async ({ signal }) => {
      const check = await startSignInRead(queryClient, signal, session.isIdentityCurrent);
      check();
      const markers = new Map<string, string>();
      try {
        if (storagePrefix) {
          for (let index = 0; index < localStorage.length; index++) {
            const key = localStorage.key(index);
            if (key?.startsWith(storagePrefix)) {
              const value = localStorage.getItem(key);
              if (value !== null) markers.set(key, value);
            }
          }
        }
      } catch { /* A storage failure must not prevent reading the list. */ }
      const awards = await getSignInAwardList(signal, session.isIdentityCurrent);
      check();
      return {
        awards: awards.map(award => {
          if (!storagePrefix) return award;
          const key = storagePrefix + award.award_id;
          try {
            const current = localStorage.getItem(key);
            if (current?.startsWith("confirmed:")) {
              if (award.is_get && current === markers.get(key)) localStorage.removeItem(key);
              return { ...award, is_get: true };
            }
            if (award.is_get && current !== null && current === markers.get(key)) localStorage.removeItem(key);
          } catch { /* Keep the server response if storage is unavailable. */ }
          return award;
        }),
        owner: session,
      };
    },
    enabled,
    gcTime: 0,
    retry: false,
  });

  useEffect(() => {
    let active = true;
    const filter = { queryKey: AWARD_LIST_QUERY_KEY, exact: true };
    async function prepareSession() {
      await queryClient.cancelQueries(filter);
      if (!active) return;
      await queryClient.resetQueries(filter);
      if (active) setPreparedSession(session);
    }
    void prepareSession();
    return () => {
      active = false;
      void queryClient.cancelQueries(filter);
    };
  }, [queryClient, session]);

  if (!enabled) return { kind: "loading" };
  const retry = () => { void query.refetch(); };
  if (query.data?.owner === session) {
    return { kind: "ready", awards: query.data.awards, retry: query.isError ? retry : undefined };
  }
  return query.isError && !query.isFetching ? { kind: "error", retry } : { kind: "loading" };
}
