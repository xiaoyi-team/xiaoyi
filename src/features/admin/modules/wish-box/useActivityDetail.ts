import { CancelledError, useQuery } from "@tanstack/react-query";
import { ApiError } from "../../../../api/client";
import { useAdminQueryScope } from "../../query/useAdminQueryScope";
import { getActivityDetail } from "./activityDetailService";

export function useActivityDetail(recordId: string | undefined) {
  const scope = useAdminQueryScope();
  const valid = recordId !== undefined && /^-?\d+$/.test(recordId);
  const query = useQuery({
    queryKey: scope.key("wish-box", "activities", "detail", recordId),
    enabled: valid,
    queryFn: async ({ signal }) => {
      if (!valid) throw new Error("活动编号无效。");
      try {
        return await scope.query(signal, (requestSignal) => getActivityDetail(recordId, requestSignal));
      } catch (error) {
        if (signal.aborted || !scope.isCurrent()) throw new CancelledError();
        throw error;
      }
    },
    retry: (count, error) => count < 1 && error instanceof ApiError
      && (error.status === 0 || (error.status >= 500 && error.status < 600)),
  });
  return { query, valid };
}
