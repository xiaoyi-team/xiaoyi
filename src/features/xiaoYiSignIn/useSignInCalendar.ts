import { useEffect, useMemo, useState } from "react";
import { queryOptions, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/AuthContext";
import { getSignInCalendar, isValidSignCalendarMonth, type SignCalendarResponse } from "./sign-in-calendar";

import { CALENDAR_QUERY_PREFIX, startSignInRead } from "./sign-in-query-sync";

type CalendarOwner = Pick<ReturnType<typeof useAuth>, "user" | "isIdentityCurrent">;

export function signInCalendarOptions(client: QueryClient, yearMonth: string, owner: CalendarOwner) {
  return queryOptions({
    queryKey: [...CALENDAR_QUERY_PREFIX, yearMonth] as const,
    queryFn: async ({ signal }) => {
      const check = await startSignInRead(client, signal, owner.isIdentityCurrent);
      check();
      const calendar = await getSignInCalendar({ yearMonth }, signal, owner.isIdentityCurrent);
      check();
      return { calendar, owner };
    },
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: false,
  });
}

export type SignInCalendarView =
  | { kind: "initializing" }
  | { kind: "guest" }
  | { kind: "invalid-month" }
  | { kind: "loading" }
  | { kind: "error"; retry: () => void }
  | { kind: "ready"; data: SignCalendarResponse; refreshing: boolean };

// Mount once in the formal page. DEV components do not call this hook.
export function useSignInCalendar(yearMonth: string): SignInCalendarView {
  const { initializing, isAuthenticated, user, isIdentityCurrent } = useAuth();
  const queryClient = useQueryClient();
  // Includes observable auth transitions, not an assumed uid or session-id field.
  const session = useMemo(
    () => ({ initializing, isAuthenticated, user, isIdentityCurrent }),
    [initializing, isAuthenticated, user, isIdentityCurrent],
  );
  const [preparedSession, setPreparedSession] = useState<typeof session | null>(null);
  const validMonth = isValidSignCalendarMonth(yearMonth);
  const enabled = preparedSession === session && !initializing && isAuthenticated && user !== null && validMonth;
  const query = useQuery({
    ...signInCalendarOptions(queryClient, yearMonth, session),
    enabled,
  });

  useEffect(() => {
    let active = true;
    async function prepareSession() {
      await queryClient.cancelQueries({ queryKey: CALENDAR_QUERY_PREFIX });
      if (!active) return;
      queryClient.removeQueries({ queryKey: CALENDAR_QUERY_PREFIX });
      if (active) setPreparedSession(session);
    }
    void prepareSession();
    return () => {
      active = false;
      // Identity change or page unmount clears every month, but not stat/other queries.
      void queryClient.cancelQueries({ queryKey: CALENDAR_QUERY_PREFIX });
      queryClient.removeQueries({ queryKey: CALENDAR_QUERY_PREFIX });
    };
  }, [queryClient, session]);

  if (initializing) return { kind: "initializing" };
  if (!isAuthenticated) return { kind: "guest" };
  if (!validMonth) return { kind: "invalid-month" };
  // AuthContext has no session id: unknown profiles must wait rather than share data.
  if (!enabled) return { kind: "loading" };
  if (query.isError) return { kind: "error", retry: () => { void query.refetch(); } };
  if (!query.data || query.data.owner.user !== user || query.data.owner.isIdentityCurrent !== isIdentityCurrent) {
    return { kind: "loading" };
  }
  return { kind: "ready", data: query.data.calendar, refreshing: query.isFetching };
}
