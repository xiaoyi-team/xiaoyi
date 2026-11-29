import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ConfigProvider, InputNumber, Select } from "antd";
import { Link, useLocation, useNavigate } from "react-router";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import {
  activityCategories, activityKinds, activityStatuses,
  type ActivityListFilters, type SupportRecordListOut,
} from "../activityList.dto";
import { normalizeActivityListFilters } from "../activityListService";
import { activityListOptions, useActivityList } from "../useActivityList";
import { useAdminQueryScope } from "../../../query/useAdminQueryScope";
import { PendingActivityDeletes } from "../ActivityDelete";
import { saveListScroll, takeListScroll } from "../activityListScroll";
import styles from "./ActivityListPage.module.css";

const statusLabels = { not_start: "未开始", ongoing: "进行中", finished: "已结束" };
const secondaryButtonClass = "min-h-11 rounded-lg border border-[#dce3ed] px-4 text-[#31578d] focus-visible:outline-2 focus-visible:outline-offset-2";
type BusinessFilter = "config-yes" | "config-no" | "active" | "timeline-yes" | "timeline-no";
type SavedFilters = { draft?: ActivityListFilters; applied?: ActivityListFilters; business?: BusinessFilter[]; appliedBusiness?: BusinessFilter[]; timeline?: "all" | "enabled" | "disabled"; noticeConfig?: "all" | "yes" | "no"; noticeActive?: "all" | "yes" | "no" };
const businessOptions = [
  { label: "公告板", options: [{ label: "配置已完成", value: "config-yes" }, { label: "配置未完成", value: "config-no" }, { label: "当前全局生效公告", value: "active" }] },
  { label: "时光轴", options: [{ label: "已开启时光轴", value: "timeline-yes" }, { label: "未开启时光轴", value: "timeline-no" }] },
];

function initialBusiness(saved?: SavedFilters): BusinessFilter[] {
  if (saved?.business) return saved.business;
  const result: BusinessFilter[] = [];
  if (saved?.noticeConfig === "yes") result.push("config-yes");
  if (saved?.noticeConfig === "no") result.push("config-no");
  if (saved?.noticeActive === "yes") result.push("active");
  if (saved?.timeline === "enabled") result.push("timeline-yes");
  if (saved?.timeline === "disabled") result.push("timeline-no");
  return result;
}

function matchesBusiness(activity: SupportRecordListOut, selected: BusinessFilter[]) {
  const configYes = selected.includes("config-yes");
  const configNo = selected.includes("config-no");
  const timelineYes = selected.includes("timeline-yes");
  const timelineNo = selected.includes("timeline-no");
  return (configYes === configNo || activity.notice_enable === configYes)
    && (!selected.includes("active") || activity.notice_is_show)
    && (timelineYes === timelineNo || activity.timeline_enable === timelineYes);
}

function FilterSelect<T extends string>({ label, choices, value, onChange, labels }: {
  label: string;
  choices: readonly T[];
  value?: T;
  onChange: (value: T | undefined) => void;
  labels?: Record<T, string>;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      <Select aria-label={label} className="w-full" classNames={{ popup: { root: styles.listPopup } }} size="large" value={value ?? ""} onChange={(selected: string) => onChange(choices.find(choice => choice === selected))}
        options={[{ value: "", label: "全部" }, ...choices.map(choice => ({ value: choice, label: labels?.[choice] ?? choice }))]} />
    </label>
  );
}

function ActivityCover({ url }: { url: string | undefined }) {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return <span className={`${styles.cover} ${styles.coverEmpty}`}><span aria-hidden="true" className={styles.coverMark}>◇</span>暂无封面</span>;
  }

  return <img src={url} alt="" loading="lazy" width={160} height={120} className={styles.cover} onError={() => setFailed(true)} />;
}

function ActivityList({ activities, scrollKey }: { activities: SupportRecordListOut[]; scrollKey: string }) {
  return (
    <ul aria-label="历史活动列表" className={styles.list}>
      {activities.map((activity) => {
        const thumbnail = activity.cover_img?.thumbnail_url;

        return (
          <li key={activity.id}>
            <Link className={styles.card} to={`/admin/wish-box/activities/${activity.id}`} state={{ fromActivityList: true, scrollKey }} onClick={() => { const container = document.querySelector<HTMLElement>("main.overflow-y-auto"); if (container) saveListScroll(scrollKey, container.scrollTop); }}>
              <ActivityCover key={thumbnail} url={thumbnail} />
              <div className={styles.main}>
                <div className={styles.heading}><h3 className={styles.title}>{activity.title}</h3><p className={styles.tags}><span>{activity.act_category}</span><span>{activity.act_kind}</span></p></div>
                <dl className={styles.dates}>
                  <div><dt>地点</dt><dd>{activity.location || "暂无"}</dd></div>
                  {[["开始", activity.start_time], ["结束", activity.end_time]].map(([label, time]) => <div key={label}><dt>{label}</dt><dd><time dateTime={time}>{time.replace(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}):\d{2}.*$/, "$1 $2")}</time></dd></div>)}
                </dl>
                <div className={styles.business}>
                  <div className={styles.businessGroup}><span className={styles.businessLabel}>公告板</span><span className={`${styles.badge} ${activity.notice_enable ? styles.blue : styles.gray}`}>配置{activity.notice_enable ? "已完成" : "未完成"}</span><span className={`${styles.badge} ${activity.notice_is_show ? styles.green : styles.gray}`}>{activity.notice_is_show ? "已生效" : "未生效"}</span></div>
                  <div className={styles.businessGroup}><span className={styles.businessLabel}>时光轴</span><span className={`${styles.badge} ${activity.timeline_enable ? styles.green : styles.gray}`}>{activity.timeline_enable ? "已开启" : "未开启"}</span></div>
                </div>
              </div>
              <span className={styles.arrow} aria-hidden="true">→</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function ActivityListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const scope = useAdminQueryScope();
  const saved = location.state?.wishBoxFilters as SavedFilters | undefined;
  const [initialScrollKey] = useState<string>(() => location.state?.scrollKey ?? crypto.randomUUID());
  const scrollKey = typeof location.state?.scrollKey === "string" ? location.state.scrollKey : initialScrollKey;
  const [draft, setDraft] = useState<ActivityListFilters>(() => saved?.draft ?? {});
  const [business, setBusiness] = useState<BusinessFilter[]>(() => initialBusiness(saved));
  const [snapshot, setSnapshot] = useState(() => ({ basic: saved?.applied ?? {}, business: saved?.appliedBusiness ?? initialBusiness(saved) }));
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const operation = useRef(0);
  const pending = useRef(false);
  const pendingKey = useRef<readonly unknown[] | null>(null);
  const applied = snapshot.basic;
  useEffect(() => {
    void navigate("/admin/wish-box", { replace: true, state: { scrollKey, wishBoxFilters: { draft, applied, business, appliedBusiness: snapshot.business } } });
  }, [draft, applied, business, snapshot.business, navigate, scrollKey]);
  useEffect(() => () => { operation.current++; }, []);
  const { data, error, isFetching, isPending, refetch } = useActivityList(applied);
  const hasFilters = Object.keys(applied).length > 0 || snapshot.business.length > 0;
  const visibleActivities = data?.filter(activity => matchesBusiness(activity, snapshot.business));
  useLayoutEffect(() => {
    if (location.state?.resetAdminContentScroll === true) {
      document.querySelector<HTMLElement>("main.overflow-y-auto")?.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (data === undefined) return;
    const top = takeListScroll(scrollKey);
    if (top === undefined) return;
    document.querySelector<HTMLElement>("main.overflow-y-auto")?.scrollTo({ top, behavior: "instant" });
  }, [data, scrollKey, location.state?.resetAdminContentScroll]);

  async function commitFilters(basic: ActivityListFilters, selected: BusinessFilter[]) {
    const version = ++operation.current;
    pending.current = true;
    setApplying(true);
    setApplyError(null);
    try {
      if (JSON.stringify(basic) !== JSON.stringify(normalizeActivityListFilters(applied)) || data === undefined) {
        const options = activityListOptions(scope, basic);
        pendingKey.current = options.queryKey;
        await client.fetchQuery(options);
      }
      if (version === operation.current && scope.isCurrent()) setSnapshot({ basic, business: selected });
    } catch (reason) {
      if (version === operation.current && scope.isCurrent()) setApplyError(reason instanceof Error ? reason.message : "无法加载历史活动");
    } finally {
      if (version === operation.current) { pendingKey.current = null; pending.current = false; setApplying(false); }
    }
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    void commitFilters(normalizeActivityListFilters(draft), [...business]);
  }

  function clearFilters() {
    if (pendingKey.current) void client.cancelQueries({ queryKey: pendingKey.current, exact: true });
    setDraft({});
    setBusiness([]);
    void commitFilters({}, []);
  }

  function retry() {
    void refetch({ cancelRefetch: false });
  }

  return (
    <section className="space-y-8">
      <AdminPageHeader
        title="历史活动"
        description="查看和管理心愿盒中的历史活动内容。"
        actions={<Link className="rounded-lg bg-[#344f7d] px-4 py-2.5 font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2" to="/admin/wish-box/activities/new" state={{ fromActivityFormEntry: true }}>新增活动</Link>}
      />
      <PendingActivityDeletes />
      <ConfigProvider theme={{ components: { Select: { optionSelectedBg: "#EAF0FA", optionSelectedColor: "#365783", optionActiveBg: "#F0F3F8" } } }}>
      <form aria-label="筛选历史活动" className={styles.filters} onSubmit={applyFilters}>
        <div className={styles.filterSection}><h2 className={styles.filterHeading}>基础筛选</h2><div className={styles.basicFilters}>
        <label className="grid gap-1.5 text-sm font-medium">
          年份
          <InputNumber aria-label="年份" className="w-full" size="large" controls={false} precision={0} min={1} max={9999} value={draft.year ? Number(draft.year) : null} onChange={value => setDraft(current => ({ ...current, year: value === null ? undefined : String(value) }))} />
        </label>
        <FilterSelect label="活动分类" choices={activityCategories} value={draft.act_category} onChange={(act_category) => setDraft((current) => ({ ...current, act_category }))} />
        <FilterSelect label="活动种类" choices={activityKinds} value={draft.act_kind} onChange={(act_kind) => setDraft((current) => ({ ...current, act_kind }))} />
        <FilterSelect label="活动状态" choices={activityStatuses} value={draft.act_status} labels={statusLabels} onChange={(act_status) => setDraft((current) => ({ ...current, act_status }))} />
        </div></div>
        <div className={styles.filterSection}><h2 className={styles.filterHeading}>业务筛选</h2>
          <Select<BusinessFilter[]> aria-label="业务状态" mode="multiple" size="large" className={styles.businessSelect}
            placeholder="全部业务状态" value={business} options={businessOptions} onChange={setBusiness} allowClear
            classNames={{ popup: { root: styles.listPopup } }} showSearch={false} />
        </div>
        <div className={styles.filterActions}>
          <button type="submit" disabled={applying} className="min-h-10 rounded-lg bg-[#344f7d] px-4 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2">应用筛选</button>
          <button type="button" className={secondaryButtonClass} onClick={clearFilters}>清除筛选</button>
        </div>
      </form>
      </ConfigProvider>

      <div className="space-y-3">
        {applying && <p role="status" className="text-sm text-[#64748b]">正在应用筛选…</p>}
        {applyError && <p role="alert" className="text-sm text-[#713b3b]">筛选失败：{applyError}</p>}
        {isPending && <AdminLoadingState message="正在加载历史活动…" />}
        {data === undefined && error && (
          <AdminErrorState title="无法加载历史活动" description={error.message} onRetry={retry} />
        )}
        {data !== undefined && (
          <>
            {isFetching && <p role="status" className="text-sm text-[#64748b]">正在刷新历史活动…</p>}
            {error && !isFetching && (
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#713b3b]">
                <p role="alert">刷新失败：{error.message}</p>
                <button type="button" className={secondaryButtonClass} onClick={retry}>重试</button>
              </div>
            )}
            <h2 className="text-base font-semibold text-[#263652]">活动列表 <span className="font-normal text-[#64748b]">· 共 {visibleActivities?.length ?? 0} 条</span></h2>
            {visibleActivities && visibleActivities.length > 0 ? <ActivityList activities={visibleActivities} scrollKey={scrollKey} /> : (
              <AdminEmptyState
                title={hasFilters ? "当前筛选条件没有匹配活动" : "暂无历史活动"}
                action={hasFilters ? <button type="button" className={secondaryButtonClass} onClick={clearFilters}>清除筛选</button> : undefined}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
