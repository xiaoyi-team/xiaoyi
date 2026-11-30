import { useState } from "react";
import { Button, ConfigProvider, Input, Select, Tag } from "antd";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { useAuth } from "../../../../../auth/AuthContext";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { announcementListKey, getAnnouncements } from "../announcementService";
import { filterAnnouncements, type EffectiveFilter, type PopupFilter, type StatusFilter } from "../announcementFilters";
import { useAdminListScroll } from "../../../scroll/useAdminListScroll";
import styles from "./AnnouncementHomePage.module.css";

const createPath = "/admin/home-announcement/new";
const primary = "inline-flex min-h-11 items-center justify-center rounded-lg bg-[#344f7d] px-4 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4168a1]";
const time = (value: string) => value.replace("T", " ").replace(/\+08:00$/, "");
const mintTagStyle = { color: "#16834b", backgroundColor: "#d9f5e5", borderColor: "transparent" };

const statusOptions = [
  { value: "all", label: "全部" },
  { value: "enabled", label: "已启用" },
  { value: "disabled", label: "已停用" },
];
const effectiveOptions = [
  { value: "all", label: "全部" },
  { value: "active", label: "生效中" },
  { value: "not-started", label: "未开始" },
  { value: "expired", label: "已过期" },
  { value: "inactive-in-range", label: "已停用（时间范围内）" },
];
const popupOptions = [
  { value: "all", label: "全部" },
  { value: "popup", label: "弹窗候选" },
  { value: "not-popup", label: "非弹窗" },
];

export default function AnnouncementHomePage() {
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [effectiveFilter, setEffectiveFilter] = useState<EffectiveFilter>("all");
  const [popupFilter, setPopupFilter] = useState<PopupFilter>("all");
  const [now, setNow] = useState(0);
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
  useAdminListScroll(query.data !== undefined);
  const filters = { status: statusFilter, effective: effectiveFilter, popup: popupFilter, keyword };
  const announcements = query.data?.announcements ?? [];
  const visibleAnnouncements = filterAnnouncements(announcements, filters, now);
  const hasFilters = keyword.trim() !== "" || statusFilter !== "all" || effectiveFilter !== "all" || popupFilter !== "all";

  function clearFilters() {
    setNow(Date.now());
    setKeyword("");
    setStatusFilter("all");
    setEffectiveFilter("all");
    setPopupFilter("all");
  }

  return <div className="space-y-6">
    <AdminPageHeader title="首页公告" description={query.data ? `共 ${query.data.total} 条公告` : "管理首页展示的公告内容及展示设置。"} actions={<div className="flex flex-wrap gap-3"><Button onClick={() => void query.refetch()} loading={query.isFetching} disabled={!adminGrant}>刷新</Button><Link className={primary} to={createPath}>新建公告</Link></div>} />
    {query.isPending ? <AdminLoadingState message="正在加载公告…" /> : query.isError ? <AdminErrorState title="公告加载失败" description={query.error instanceof Error ? query.error.message : "请稍后重试。"} onRetry={() => void query.refetch()} /> : <>
      <ConfigProvider theme={{ components: { Select: { optionSelectedBg: "#EAF0FA", optionSelectedColor: "#365783", optionActiveBg: "#F0F3F8" } } }}>
        <section aria-label="公告筛选" className={styles.filters}>
          <label className={styles.searchField}>
            标题关键词
            <Input aria-label="标题关键词" placeholder="搜索公告标题" size="large" allowClear value={keyword} onChange={event => { setNow(Date.now()); setKeyword(event.target.value); }} />
          </label>
          <div className={styles.filterGrid}>
            <label className={styles.filterField}>启用状态
              <Select<StatusFilter> aria-label="启用状态" className={styles.filterSelect} classNames={{ popup: { root: styles.listPopup } }} size="large" value={statusFilter} options={statusOptions} onChange={value => { setNow(Date.now()); setStatusFilter(value); }} />
            </label>
            <label className={styles.filterField}>生效时间状态
              <Select<EffectiveFilter> aria-label="生效时间状态" className={styles.filterSelect} classNames={{ popup: { root: styles.listPopup } }} size="large" value={effectiveFilter} options={effectiveOptions} onChange={value => { setNow(Date.now()); setEffectiveFilter(value); }} />
            </label>
            <label className={styles.filterField}>弹窗设置
              <Select<PopupFilter> aria-label="弹窗设置" className={styles.filterSelect} classNames={{ popup: { root: styles.listPopup } }} size="large" value={popupFilter} options={popupOptions} onChange={value => { setNow(Date.now()); setPopupFilter(value); }} />
            </label>
            <Button className={styles.clearButton} size="large" disabled={!hasFilters} onClick={clearFilters}>清空筛选</Button>
          </div>
        </section>
      </ConfigProvider>
      {announcements.length === 0 ? <AdminEmptyState title="暂无公告" description="创建公告后将在这里显示。" action={<Link className={primary} to={createPath}>新建公告</Link>} /> : visibleAnnouncements.length === 0 ? <AdminEmptyState title="当前筛选条件没有匹配公告" action={<Button className={styles.clearButton} onClick={clearFilters}>清空筛选</Button>} /> : <section aria-label="公告列表" className="overflow-hidden rounded-xl border border-[#dce3ed] bg-white">
      <ul className="divide-y divide-[#e8edf4]">{visibleAnnouncements.map(item => <li key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0 space-y-2"><div className="flex flex-wrap items-center gap-2"><h2 className="break-all text-base font-semibold text-[#263652]">{item.title}</h2><Tag color={item.status ? undefined : "default"} style={item.status ? mintTagStyle : undefined}>{item.status ? "已启用" : "已停用"}</Tag><Tag color={item.is_popup ? "processing" : "default"}>{item.is_popup ? "弹窗候选" : "非弹窗"}</Tag></div><p className="text-sm text-[#64748b]">生效时间：{time(item.effective_start_at)} 至 {item.effective_end_at ? time(item.effective_end_at) : "长期有效"}</p></div>
        <Link to={`/admin/home-announcement/${item.id}`} state={{ fromAnnouncementList: true }}><Button>查看详情</Button></Link>
      </li>)}</ul>
    </section>}
    </>}
  </div>;
}
