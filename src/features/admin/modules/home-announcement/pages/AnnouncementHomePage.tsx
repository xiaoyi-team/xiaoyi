import { Button, Tag } from "antd";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { useAuth } from "../../../../../auth/AuthContext";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { announcementListKey, getAnnouncements } from "../announcementService";

const createPath = "/admin/home-announcement/new";
const primary = "inline-flex min-h-11 items-center justify-center rounded-lg bg-[#344f7d] px-4 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4168a1]";
const time = (value: string) => value.replace("T", " ").replace(/\+08:00$/, "");
const mintTagStyle = { color: "#16834b", backgroundColor: "#d9f5e5", borderColor: "transparent" };

export default function AnnouncementHomePage() {
  const { adminGrant, user } = useAuth();
  const userId = typeof user === "object" ? user?.user_id : undefined;
  const adminId = typeof userId === "number" && Number.isSafeInteger(userId) && userId > 0 ? userId : null;
  const query = useQuery({
    queryKey: announcementListKey(adminId ?? 0),
    enabled: adminId !== null && !!adminGrant,
    refetchOnMount: false,
    queryFn: ({ signal }) => {
      if (!adminGrant?.isCurrent()) throw new Error("管理员身份已失效，请重新登录。");
      return getAnnouncements(adminGrant.isCurrent, signal);
    },
  });

  return <div className="space-y-6">
    <AdminPageHeader title="首页公告" description={query.data ? `共 ${query.data.total} 条公告` : "管理首页展示的公告内容及展示设置。"} actions={<div className="flex flex-wrap gap-3"><Button onClick={() => void query.refetch()} loading={query.isFetching} disabled={!adminGrant}>刷新</Button><Link className={primary} to={createPath}>新建公告</Link></div>} />
    {query.isPending ? <AdminLoadingState message="正在加载公告…" /> : query.isError ? <AdminErrorState title="公告加载失败" description={query.error instanceof Error ? query.error.message : "请稍后重试。"} onRetry={() => void query.refetch()} /> : query.data.announcements.length === 0 ? <AdminEmptyState title="暂无公告" description="创建公告后将在这里显示。" action={<Link className={primary} to={createPath}>新建公告</Link>} /> : <section aria-label="公告列表" className="overflow-hidden rounded-xl border border-[#dce3ed] bg-white">
      <ul className="divide-y divide-[#e8edf4]">{query.data.announcements.map(item => <li key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0 space-y-2"><div className="flex flex-wrap items-center gap-2"><h2 className="break-all text-base font-semibold text-[#263652]">{item.title}</h2><Tag color={item.status ? undefined : "default"} style={item.status ? mintTagStyle : undefined}>{item.status ? "已启用" : "已停用"}</Tag><Tag color={item.is_popup ? "processing" : "default"}>{item.is_popup ? "弹窗候选" : "非弹窗"}</Tag></div><p className="text-sm text-[#64748b]">生效时间：{time(item.effective_start_at)} 至 {item.effective_end_at ? time(item.effective_end_at) : "长期有效"}</p></div>
        <Link to={`/admin/home-announcement/${item.id}`}><Button>查看详情</Button></Link>
      </li>)}</ul>
    </section>}
  </div>;
}
