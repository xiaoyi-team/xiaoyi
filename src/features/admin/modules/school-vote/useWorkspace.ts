import { useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "../../../../api/client";
import { useAdminQueryScope } from "../../query/useAdminQueryScope";

export function errorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 403)
    return "没有此操作的管理员权限，请联系管理员。";
  if (error instanceof ApiError && error.status === 409) return error.message;
  if (
    error instanceof ApiError &&
    error.status === 422 &&
    error.data &&
    typeof error.data === "object" &&
    "detail" in error.data &&
    Array.isArray(error.data.detail)
  ) {
    return error.data.detail
      .map(
        (item: { loc?: unknown[]; msg?: string }) =>
          `${item.loc?.join(".") ?? "字段"}：${item.msg ?? "校验失败"}`,
      )
      .join("；");
  }
  return error instanceof Error ? error.message : "操作失败，请稍后重试。";
}

export function useSave<T>(
  resource: string,
  save: (input: T, signal: AbortSignal, isCurrent: () => boolean) => Promise<unknown>,
  done: () => void,
) {
  const scope = useAdminQueryScope();
  const client = useQueryClient();
  const requests = useRef(new Set<AbortController>());
  useEffect(() => {
    const active = requests.current;
    return () => {
      for (const request of active) request.abort();
    };
  }, []);
  return useMutation({
    mutationFn: async (input: T) => {
      const controller = new AbortController();
      requests.current.add(controller);
      try {
        return await scope.query(controller.signal, (signal) =>
          save(input, signal, scope.isCurrent),
        );
      } finally {
        requests.current.delete(controller);
      }
    },
    onMutate: () => ({ scope, key: scope.key("school-vote", resource) }),
    onSuccess: async (_data, _input, context) => {
      if (!context.scope.isCurrent()) return;
      await client.invalidateQueries({ queryKey: context.key });
      if (!context.scope.isCurrent()) return;
      toast.success("操作成功，列表已刷新");
      done();
    },
    onError: (error) => {
      if (scope.isCurrent()) toast.error(errorMessage(error));
    },
    retry: false,
  });
}
