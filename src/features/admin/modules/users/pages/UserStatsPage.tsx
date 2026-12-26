import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ConfigProvider, Select, Table, type TableProps } from "antd";
import { ApiError } from "../../../../../api/client";
import { useAdminQueryScope } from "../../../query/useAdminQueryScope";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import {
  listUserStats,
  type AdminUserStatItem,
  type UserStatsQuery,
  type UserStatsSortBy,
} from "../userStatsService";

const sortOptions: { label: string; value: UserStatsSortBy }[] = [
  { label: "注册时间从新到旧", value: "register_time" },
  { label: "累计签到天数从高到低", value: "sign_day" },
];

const columns: TableProps<AdminUserStatItem>["columns"] = [
  { title: "用户ID", dataIndex: "user_id" },
  { title: "登录UID", dataIndex: "uid" },
  {
    title: "注册时间",
    dataIndex: "register_time",
    render: (value: AdminUserStatItem["register_time"]) =>
      value === null ? "—" : value.replace(/^(\d{4}-\d{2}-\d{2})T(?=\d{2}:\d{2})/, "$1 "),
  },
  { title: "累计签到天数", dataIndex: "sign_day" },
  { title: "已领取徽章数量", dataIndex: "badge_count" },
  { title: "谷子收藏数量", dataIndex: "collect_count" },
];

export default function UserStatsPage() {
  const [params, setParams] = useState<UserStatsQuery>({
    page: 1,
    page_size: 20,
    sortBy: "register_time",
  });
  const scope = useAdminQueryScope();
  const query = useQuery({
    queryKey: scope.key("users", "stats", params),
    queryFn: ({ signal }) =>
      scope.query(signal, (requestSignal) => listUserStats(params, requestSignal, scope.isCurrent)),
    retry: false,
  });

  const status = query.error instanceof ApiError ? query.error.status : undefined;
  const errorTitle = status === 400 ? "请求参数错误"
    : status === 403 ? "没有查看用户统计的权限"
    : "用户统计加载失败";
  const retry = status === 400 || status === 401 || status === 403
    ? undefined
    : () => { void query.refetch(); };

  return (
    <section className="space-y-5">
      <AdminPageHeader
        title="用户统计"
        actions={
          <ConfigProvider theme={{ components: { Select: {
            optionSelectedBg: "#EAF0FA",
            optionSelectedColor: "#365783",
            optionActiveBg: "#F0F3F8",
          } } }}>
            <Select<UserStatsSortBy>
              aria-label="排序方式"
              className="w-full sm:w-60"
              classNames={{ popup: { root: "[&_.ant-select-item-option-selected.ant-select-item-option-active]:bg-[#dce7f6]!" } }}
              value={params.sortBy}
              options={sortOptions}
              onChange={(sortBy) => setParams((current) => ({ ...current, page: 1, sortBy }))}
            />
          </ConfigProvider>
        }
      />
      {query.isPending ? (
        <AdminLoadingState message="正在加载用户统计…" />
      ) : query.isError ? (
        <AdminErrorState title={errorTitle} description={query.error.message} onRetry={retry} />
      ) : (
        <Table<AdminUserStatItem>
          rowKey="user_id"
          columns={columns}
          dataSource={query.data.list}
          scroll={{ x: 850 }}
          pagination={query.data.pages > 0 ? {
            current: query.data.page,
            pageSize: query.data.page_size,
            total: query.data.total,
            showSizeChanger: false,
            onChange: (page) => setParams((current) => ({ ...current, page })),
            showTotal: (total) => `共 ${total} 人`,
          } : false}
          locale={{ emptyText: <AdminEmptyState title="暂无用户统计" /> }}
        />
      )}
    </section>
  );
}
