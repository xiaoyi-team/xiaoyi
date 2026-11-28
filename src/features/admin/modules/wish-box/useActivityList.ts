import { CancelledError, useQuery } from "@tanstack/react-query";
import { ApiError } from "../../../../api/client";
import { useAdminQueryScope } from "../../query/useAdminQueryScope";
import type { AdminQueryScope } from "../../query/adminQueryScope";
import type { ActivityListFilters } from "./activityList.dto";
import { listActivities, normalizeActivityListFilters } from "./activityListService";

export function activityListOptions(scope: AdminQueryScope, filters: ActivityListFilters) {
  const normalizedFilters = normalizeActivityListFilters(filters);

  return {
    queryKey: scope.key("wish-box", "activities", "list", normalizedFilters),
    staleTime: 30_000,
    queryFn: async ({ signal }: { signal: AbortSignal }) => {
      try {
        return await scope.query(signal, (requestSignal) => listActivities(normalizedFilters, {
          signal: requestSignal,
          isAuthSessionCurrent: scope.isCurrent,
        }));
      } catch (error) {
        if (signal.aborted || !scope.isCurrent()) throw new CancelledError();
        throw error;
      }
    },
    retry: (failureCount: number, error: Error) =>
      failureCount < 1 && error instanceof ApiError
      && (error.status === 0 || (error.status >= 500 && error.status < 600)),
  };
}

export function useActivityList(filters: ActivityListFilters) {
  const scope = useAdminQueryScope();
  return useQuery(activityListOptions(scope, filters));
}
