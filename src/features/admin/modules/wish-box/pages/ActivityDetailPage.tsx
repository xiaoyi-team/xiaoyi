import { useLayoutEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Modal } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { toast } from "sonner";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ApiError } from "../../../../../api/client";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import type { PhotoItem } from "../activityList.dto";
import { useActivityDetail } from "../useActivityDetail";
import { validLayout } from "../activityNotice";
import { useAdminQueryScope } from "../../../query/useAdminQueryScope";
import { withActivityDeadline } from "../activityDeadline";
import { getPublicNotice, setActiveNotice } from "../globalNoticeService";
import { ActivityDelete } from "../ActivityDelete";
import { requestListScroll } from "../activityListScroll";

const panel = "space-y-4 rounded-xl border border-[#dce3ed] bg-white p-5";
const formatDateTime = (value: string | null | undefined) => value ? value.replace(/^(\d{4}-\d{2}-\d{2})T(?=\d{2}:\d{2})/, "$1 ") : "暂无";
const badge = "inline-flex rounded-full px-3 py-1 text-sm font-medium";
const blue = "bg-[#E9F0FA] text-[#385783]";
const green = "bg-[#D9F5E5] text-[#16834B]";
const gray = "bg-[#eef1f5] text-[#64748b]";
const backClass = "inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#263652] focus-visible:outline-2 focus-visible:outline-offset-2";

function Photo({ item }: { item: PhotoItem | null }) {
  const [failed, setFailed] = useState(false);
  if (!item || failed || !item.thumbnail_url) {
    return <span className="grid h-28 w-40 place-items-center rounded-lg bg-[#edf2f8] text-sm text-[#64748b]">暂无图片</span>;
  }
  return <img src={item.thumbnail_url} alt="" loading="lazy" className="h-28 w-40 rounded-lg object-cover" onError={() => setFailed(true)} />;
}

function PhotoSection({ title, photos, standalone = false }: { title: string; photos: PhotoItem[]; standalone?: boolean }) {
  return <section className={standalone ? panel : "space-y-3 rounded-lg border border-[#dce3ed] p-4"}>
    {standalone ? <h2 className="text-lg font-semibold text-[#263652]">{title}</h2> : <h3 className="font-medium">{title}</h3>}
    {photos.length ? <ul className="flex flex-wrap gap-3">{photos.map((item, index) =>
      <li key={`${item.img_key}:${index}`}><Photo item={item} /></li>)}</ul>
      : <AdminEmptyState title="暂无图片" />}
  </section>;
}

export default function ActivityDetailPage() {
  const { recordId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { query, valid } = useActivityDetail(recordId);
  const scope = useAdminQueryScope();
  const client = useQueryClient();
  const attempt = useRef<AbortController | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [switchMessage, setSwitchMessage] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const handledMissing = useRef<string | null>(null);
  const missing = query.error instanceof ApiError && query.error.status === 404
    && typeof query.error.data === "object" && query.error.data !== null
    && "detail" in query.error.data && query.error.data.detail === "记录不存在";
  useLayoutEffect(() => () => { attempt.current?.abort(); attempt.current = null; }, [scope.id, recordId]);

  useLayoutEffect(() => {
    if (!missing || !recordId || !scope.isCurrent() || handledMissing.current === `${scope.id}:${recordId}`) return;
    handledMissing.current = `${scope.id}:${recordId}`;
    void client.invalidateQueries({ queryKey: scope.key("wish-box", "activities", "list"), refetchType: "none" });
    client.removeQueries({ queryKey: scope.key("wish-box", "activities", "detail", recordId), exact: true });
    toast.info("该活动已被删除，已返回活动列表。");
    if (location.state?.fromActivityList) void navigate(-1);
    else void navigate("/admin/wish-box", { replace: true });
    // An active observer can recreate the removed query before the route unmounts.
    window.setTimeout(() => {
      const key = scope.key("wish-box", "activities", "detail", recordId);
      const cached = client.getQueryCache().find({ queryKey: key, exact: true });
      if (cached && cached.getObserversCount() === 0 && cached.state.data === undefined) {
        client.removeQueries({ queryKey: key, exact: true });
      }
    }, 0);
  }, [missing, recordId, scope, client, location.state, navigate]);

  useLayoutEffect(() => {
    if (location.state?.resetAdminContentScroll !== true) return;
    document.querySelector<HTMLElement>("main.overflow-y-auto")?.scrollTo({ top: 0 });
  }, [location.key, location.state]);
  const back = location.state?.fromActivityList
    ? <button type="button" className={backClass} onClick={() => { requestListScroll(location.state?.scrollKey); void navigate(-1); }}><span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8edf4]"><ArrowLeftOutlined aria-hidden="true" /></span>返回活动列表</button>
    : <Link className={backClass} to="/admin/wish-box"><span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8edf4]"><ArrowLeftOutlined aria-hidden="true" /></span>返回活动列表</Link>;
  const detail = missing ? undefined : query.data;
  const layout = detail?.notice_layout_config;
  const layoutValid = validLayout(layout);

  async function activate() {
    if (!detail || !detail.notice_enable || detail.notice_is_show || attempt.current || !scope.isCurrent()) return;
    const controller = new AbortController();
    attempt.current = controller;
    setSwitching(true);
    setSwitchMessage("");
    const current = () => attempt.current === controller && scope.isCurrent();
    let sent = false;
    try {
      const previous = await withActivityDeadline(controller, 15000, signal => scope.query(signal, getPublicNotice));
      if (!current()) return;
      sent = true;
      await withActivityDeadline(controller, 30000, signal => setActiveNotice(detail.id, signal, () => current() && !signal.aborted));
      if (!current()) return;
      const active = await withActivityDeadline(controller, 15000, signal => scope.query(signal, getPublicNotice));
      if (!current()) return;
      if (active?.id !== detail.id || !active.notice_is_show) throw new Error("前台公告回读与目标活动不一致。");
      await client.cancelQueries({ queryKey: scope.key("wish-box", "activities") });
      await Promise.all([
        client.invalidateQueries({ queryKey: scope.key("wish-box", "activities", "list") }),
        client.invalidateQueries({ queryKey: scope.key("wish-box", "activities", "detail", String(detail.id)) }),
        ...(previous && previous.id !== detail.id ? [client.invalidateQueries({ queryKey: scope.key("wish-box", "activities", "detail", String(previous.id)) })] : []),
      ]);
      if (!current()) return;
      setConfirmOpen(false);
      toast.success("全局公告切换成功");
    } catch (error) {
      if (!current()) return;
      const definiteFailure = error instanceof ApiError && error.status >= 400 && error.status < 500;
      if (sent && !definiteFailure) {
        setUncertain(true);
        setSwitchMessage("切换结果待核实，请刷新页面并检查前台当前公告，避免重复提交。");
        await client.cancelQueries({ queryKey: scope.key("wish-box", "activities") });
        void client.invalidateQueries({ queryKey: scope.key("wish-box", "activities") });
      } else if (error instanceof ApiError && error.status === 403) setSwitchMessage("无权切换全局公告。");
      else setSwitchMessage(error instanceof Error ? error.message : "无法读取当前公告，请稍后重试。");
      setConfirmOpen(false);
    } finally {
      if (attempt.current === controller) { attempt.current = null; if (scope.isCurrent()) setSwitching(false); }
    }
  }

  return <section className="space-y-6">
    <header className="flex flex-col gap-2">
      <div className="-ml-3">{back}</div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="break-words text-2xl font-semibold tracking-tight text-[#263652] sm:text-3xl">活动详情</h1>
        {detail?.title && <p className="mt-3 break-words text-base leading-7 text-[#64748b]">{detail.title}</p>}
      </div>
      {detail && valid && <div className="flex flex-wrap items-start gap-2">
        <Link className="inline-flex h-11 w-28 items-center justify-center rounded-lg bg-[#344f7d] text-sm font-medium text-white hover:bg-[#405f91] active:bg-[#293f66] focus-visible:outline-2 focus-visible:outline-offset-2"
          to={`/admin/wish-box/activities/${recordId}/edit`} state={{ fromActivityFormEntry: true }}>编辑活动</Link>
        <ActivityDelete id={detail.id} title={detail.title} buttonClassName="!h-11 !w-28 !rounded-lg !text-sm !font-medium" onSuccess={() => { if (location.state?.fromActivityList) void navigate(-1); else void navigate("/admin/wish-box"); }} />
      </div>}
      </div>
    </header>
    {!valid && <AdminErrorState title="活动编号无效" back={back} />}
    {valid && query.isPending && <AdminLoadingState message="正在加载活动详情…" />}
    {valid && !detail && query.error && <AdminErrorState
      title={query.error instanceof ApiError && query.error.status === 404 ? "活动不存在" : query.error instanceof ApiError && query.error.status === 403 ? "无权查看活动详情" : "无法加载活动详情"}
      description={query.error.message}
      onRetry={query.error instanceof ApiError && query.error.status === 404 ? undefined : () => void query.refetch()}
      back={back}
    />}
    {valid && detail && <>
      {query.isFetching && <p role="status" className="text-sm text-[#64748b]">正在刷新活动详情…</p>}
      {query.error && !query.isFetching && <div role="alert" className="text-sm text-[#713b3b]">刷新失败：{query.error.message} <button type="button" className={backClass} onClick={() => void query.refetch()}>重试</button></div>}
      <section className={panel} aria-labelledby="detail-basics">
        <h2 id="detail-basics" className="text-lg font-semibold text-[#263652]">活动基础信息</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          {[
            ["活动标题", detail.title], ["活动分类", detail.act_category], ["活动种类", detail.act_kind],
            ["活动地点 / 坐标", detail.location], ["开始时间", formatDateTime(detail.start_time)], ["结束时间", formatDateTime(detail.end_time)],
          ].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-sm text-[#64748b]">{label}</dt><dd className="mt-1 break-all whitespace-pre-wrap">{value || "暂无"}</dd></div>)}
        </dl>
      </section>
      <section className={panel}><h2 className="text-lg font-semibold text-[#263652]">活动简介</h2><p className="whitespace-pre-wrap break-words">{detail.content || "暂无正文"}</p></section>
      <PhotoSection title="活动内容图片" photos={detail.content_photo_list} standalone />
      <section className={panel}>
        <h2 className="text-lg font-semibold text-[#263652]">公告板信息</h2>
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap items-center gap-3"><span>前台全局公告</span><span className={`${badge} ${detail.notice_is_show ? green : gray}`}>{detail.notice_is_show ? "已生效" : "未生效"}</span></div>
          {!detail.notice_is_show && <Button type="primary" size="small" disabled={!detail.notice_enable || switching || uncertain} onClick={() => setConfirmOpen(true)}>设为全局公告</Button>}
        </div>
        <div className="flex flex-wrap items-center gap-3"><span>公告配置</span><span className={`${badge} ${detail.notice_enable ? blue : gray}`}>{detail.notice_enable ? "已完成" : "未完成"}</span></div>
        {!detail.notice_enable && !detail.notice_is_show && <p className="text-sm text-[#64748b]">请先完成公告配置，再设置全局公告。</p>}
        {switchMessage && <p role="alert" className="text-sm text-red-600">{switchMessage}</p>}
        <Modal title="设为全局公告" open={confirmOpen} onCancel={() => { if (!switching) setConfirmOpen(false); }} onOk={() => void activate()} confirmLoading={switching} closable={!switching} mask={{ closable: !switching }} cancelButtonProps={{ disabled: switching }} okText="确认切换" cancelText="取消">
          <p>确认将此活动设为前台全局公告？切换后原全局公告将被替换。</p>
        </Modal>
        <p>布局比例：{!layout ? "使用默认布局" : layoutValid ? `${layout.left_ratio} / ${layout.right_ratio}` : "布局配置无效"}</p>
        {!layoutValid && layout && <pre className="overflow-auto whitespace-pre-wrap break-all text-sm">{JSON.stringify(layout, null, 2)}</pre>}
        <h3 className="font-medium">公告子块</h3>
        {detail.block_list.length ? <ol className="space-y-4">{detail.block_list.map((block, index) =>
          <li key={`${block.id}:${index}`} className="rounded-lg border border-[#dce3ed] p-4">
            {block.title && <h3 className="font-semibold whitespace-pre-wrap break-words">{block.title}</h3>}
            {block.content && <p className="mt-2 whitespace-pre-wrap break-words">{block.content}</p>}
            <p className="mt-2 break-all text-sm text-[#64748b]">字号：{block.font_size || "默认"} / 颜色：{block.font_color || "默认"} / 字重：{block.font_weight || "默认"}</p>
          </li>)}</ol> : <AdminEmptyState title="暂无公告区块" />}
      </section>
      <section className={panel} aria-labelledby="detail-timeline">
        <div className="flex flex-wrap items-center gap-3"><h2 id="detail-timeline" className="text-lg font-semibold text-[#263652]">时光轴信息</h2><span className={`${badge} ${detail.timeline_enable ? green : gray}`}>{detail.timeline_enable ? "已开启" : "未开启"}</span></div>
        <section className="space-y-3 rounded-lg border border-[#dce3ed] p-4"><h3 className="font-medium">时光轴卡片封面</h3><Photo item={detail.cover_img} /></section>
        <PhotoSection title="时光轴内容图片" photos={detail.timeline_photo_list} />
        <div className="rounded-lg border border-[#dce3ed] p-4"><h3 className="font-medium">时光轴外部链接</h3><p className="mt-2 break-all whitespace-pre-wrap">{detail.timeline_link || "暂无"}</p></div>
      </section>
      <section className={panel} aria-labelledby="detail-metadata">
        <h2 id="detail-metadata" className="font-semibold">系统信息</h2>
        <dl className="grid gap-3 sm:grid-cols-2">{[["创建时间", formatDateTime(detail.created_at)], ["更新时间", formatDateTime(detail.updated_at)]].map(([label, value]) => <div key={label}><dt className="text-sm text-[#64748b]">{label}</dt><dd className="mt-1 break-all">{value || "暂无"}</dd></div>)}</dl>
      </section>
    </>}
  </section>;
}
