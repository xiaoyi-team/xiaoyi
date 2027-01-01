import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isCancelledError, matchQuery, useQueryClient, type Query } from "@tanstack/react-query";
import { Button, Modal } from "antd";
import { useLocation } from "react-router";
import { toast } from "sonner";
import { ApiError } from "../../../../api/client";
import { useAdminQueryScope } from "../../query/useAdminQueryScope";
import { withActivityDeadline } from "./activityDeadline";
import { getActivityDetail } from "./activityDetailService";
import { deleteActivity } from "./activityDeleteService";
import { activityListOptions } from "./useActivityList";

type State = { status: "pending" | "unknown" | "verifying" | "error" | "success"; message: string; id: number; title: string; scopeId: string };
const states = new Map<string, State>();
const listeners = new Set<() => void>();
let snapshot: readonly State[] = [];
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
function publish(key: string, state: State) { states.set(key, state); snapshot = [...states.values()]; listeners.forEach(listener => listener()); }
const protectedMessage = "当前活动为前台全局公告，请先将其他符合条件的活动设置为全局公告，再删除此活动。";

export function PendingActivityDeletes() {
  const scope = useAdminQueryScope();
  const all = useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
  const pending = all.filter(item => item.scopeId === scope.id && ["pending", "unknown", "verifying"].includes(item.status));
  if (!pending.length) return null;
  return <section aria-label="待核实的删除操作" className="rounded-lg border border-[#dce3ed] bg-white p-4">
    <h2 className="font-medium">待处理的删除操作</h2>
    {pending.map(item => <div key={item.id} className="mt-2 flex flex-wrap items-center gap-2"><span>{item.title}（ID：{item.id}）</span><ActivityDelete id={item.id} title={item.title} verificationOnly /></div>)}
  </section>;
}

export function ActivityDelete({ id, title, onSuccess, verificationOnly = false, buttonClassName }: { id: number; title: string; onSuccess?: () => void; verificationOnly?: boolean; buttonClassName?: string }) {
  const scope = useAdminQueryScope();
  const client = useQueryClient();
  const location = useLocation();
  const key = `${scope.id}:${id}`;
  const update = (value: Pick<State, "status" | "message">) => publish(key, { ...value, id, title, scopeId: scope.id });
  const state = useSyncExternalStore(subscribe, () => states.get(key), () => undefined);
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("");
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const locked = state?.status === "pending" || state?.status === "unknown" || state?.status === "verifying" || state?.status === "success";
  const readLatest = async () => {
    const controller = new AbortController();
    return withActivityDeadline(controller, 15000, signal => scope.query(signal, requestSignal => getActivityDetail(String(id), requestSignal, { cache: "no-store", isAuthSessionCurrent: scope.isCurrent })));
  };
  const check = async () => {
    const detail = await readLatest();
    if (detail.id !== id) throw new Error("无法确认活动信息，请重新获取。");
    if (detail.notice_is_show) throw new Error(protectedMessage);
  };
  const listKey = scope.key("wish-box", "activities", "list");
  const detailKey = scope.key("wish-box", "activities", "detail", String(id));
  const invalidate = async (success: boolean) => {
    await Promise.all([client.cancelQueries({ queryKey: listKey }), client.cancelQueries({ queryKey: detailKey, exact: true })]);
    if (success) client.removeQueries({ queryKey: detailKey, exact: true });
    else await client.invalidateQueries({ queryKey: detailKey, exact: true, refetchType: "none" });
    await client.invalidateQueries({ queryKey: listKey });
  };
  const canNotify = (error?: unknown) => mounted.current && scope.isCurrent() && !(error instanceof ApiError && error.status === 401);
  const notifyDeleted = () => {
    if (!canNotify()) return;
    let visible = true;
    const hide = () => { visible = false; };
    const toastId = toast.success("活动删除成功", { onDismiss: hide, onAutoClose: hide });
    let target: Query | undefined;
    // Allow navigation, two reads at the detail read budget, and the default retry delay.
    const timer = window.setTimeout(stop, 2000 + 2 * 15000 + 1000);
    function stop() {
      window.clearTimeout(timer);
      unsubscribe();
    }
    const unsubscribe = client.getQueryCache().subscribe(event => {
      if (!scope.isCurrent()) return stop();
      if (!target) {
        if (event.type !== "updated" || event.action.type !== "fetch" || !event.query.getObserversCount()) return;
        // BrowserRouter restores the list entry only after leaving the detail route.
        if (window.location.pathname !== "/admin/wish-box") return;
        const state = window.history.state?.usr;
        if (location.state?.fromActivityList && state?.scrollKey !== location.state.scrollKey) return;
        const { queryKey } = activityListOptions(scope, state?.wishBoxFilters?.applied ?? {});
        if (matchQuery({ queryKey, exact: true }, event.query)) target = event.query;
        return;
      }
      if (event.query !== target) return;
      if (event.type === "removed") return stop();
      if (event.type !== "updated") return;
      const { action } = event;
      if (action.type === "success" && !action.manual) return stop();
      if (action.type === "setState" && target.state.fetchStatus === "idle") {
        // StrictMode can cancel and immediately restart the first observed fetch.
        queueMicrotask(() => { if (target?.state.fetchStatus === "idle") stop(); });
      }
      if (action.type === "error") {
        stop();
        if (isCancelledError(action.error) || (action.error instanceof ApiError && action.error.status === 401)) return;
        toast.warning("活动已删除，请刷新列表核实", visible ? { id: toastId } : {});
      }
    });
  };
  const verify = async () => {
    if (states.get(key)?.status !== "unknown") return;
    update({ status: "verifying", message: "正在核实删除结果…" });
    try {
      const detail = await readLatest();
      if (detail.id !== id || !scope.isCurrent()) throw new Error("无法确认活动信息。");
      client.setQueryData(detailKey, detail);
      update({ status: "error", message: "活动仍存在；未自动重试删除。" });
      if (canNotify()) toast.warning("活动仍存在，未自动重试删除");
    } catch (error) {
      if (error instanceof ApiError && error.status === 404 && scope.isCurrent()) {
        try {
          await invalidate(true);
          update({ status: "success", message: "已核实活动不存在。" });
          if (canNotify()) toast.success("已核实活动不存在");
          if (mounted.current) { setOpen(false); onSuccess?.(); }
        } catch (cacheError) {
          update({ status: "unknown", message: "活动不存在，但缓存同步未完成，请重新核实。" });
          if (canNotify(cacheError)) toast.warning("活动不存在，但缓存同步未完成，请重新核实。");
        }
      } else {
        update({ status: "unknown", message: "核实失败，删除结果仍未知，请稍后重新核实。" });
        if (canNotify(error)) toast.warning("核实失败，删除结果仍未知，请稍后重新核实。");
      }
    }
  };
  const start = async () => {
    if (locked || checking) return;
    setChecking(true); setMessage("");
    try { await check(); if (scope.isCurrent()) setOpen(true); }
    catch (error) { setMessage(error instanceof Error ? error.message : "无法确认活动信息，请重新获取。"); }
    finally { setChecking(false); }
  };
  const confirm = async () => {
    if (["pending", "unknown", "verifying", "success"].includes(states.get(key)?.status ?? "")) return;
    update({ status: "pending", message: "正在核实并删除活动…" });
    let sent = false;
    let confirmed = false;
    try {
      await check();
      if (!scope.isCurrent()) throw new Error("当前会话已失效，请重新获取活动信息。");
      sent = true;
      await withActivityDeadline(new AbortController(), 30000, signal => deleteActivity(id, signal, scope.isCurrent));
      confirmed = true;
      await invalidate(true);
      update({ status: "success", message: "活动已删除。" });
      notifyDeleted();
      if (mounted.current) { setOpen(false); onSuccess?.(); }
    } catch (error) {
      if (confirmed) {
        update({ status: "success", message: "活动已删除，列表刷新失败，请手动刷新核实。" });
        if (canNotify(error)) toast.warning("活动已删除，请刷新列表核实");
        if (mounted.current) { setOpen(false); onSuccess?.(); }
        return;
      }
      const unknown = sent && !(error instanceof ApiError && error.status >= 400 && error.status < 500);
      if (unknown) { try { await invalidate(false); } catch { /* Preserve the unknown lock even if cache work fails. */ } }
      update({ status: unknown ? "unknown" : "error", message: unknown ? "删除结果待核实，活动可能已删除。请查看活动详情或刷新列表，勿重复提交。" : error instanceof Error ? error.message : "删除失败，请重新获取活动信息。" });
      if (!canNotify(error)) return;
      if (unknown) toast.warning("删除结果待核实，请勿重复提交");
      else toast.error(`活动删除失败：${error instanceof Error && error.message.trim() || "请重新获取活动信息。"}`);
    }
  };
  return <>
    {!verificationOnly && <Button type="primary" danger size="small" className={buttonClassName} disabled={locked} loading={checking || state?.status === "pending"} onClick={() => void start()}>删除活动</Button>}
    {(message || state?.message) && <span role="status" className="text-sm text-[#713b3b]">{message || state?.message}</span>}
    {(state?.status === "unknown" || state?.status === "verifying") && <Button size="small" loading={state.status === "verifying"} onClick={() => void verify()}>核实删除结果</Button>}
    <Modal title="删除活动" open={open} onCancel={() => { if (state?.status !== "pending") { setOpen(false); if (state?.status === "success") onSuccess?.(); } }} onOk={() => void confirm()} confirmLoading={state?.status === "pending"} okButtonProps={{ danger: true, disabled: locked }} cancelButtonProps={{ disabled: state?.status === "pending" }} okText="确认删除" cancelText="关闭">
      <p>确认删除“{title}”？删除后无法通过当前 CMS 撤销。</p>
      {state?.message && <p role="status">{state.message}</p>}
      {(state?.status === "unknown" || state?.status === "verifying") && <Button loading={state.status === "verifying"} onClick={() => void verify()}>核实删除结果</Button>}
      {state?.status === "success" && <Button onClick={() => { setOpen(false); onSuccess?.(); }}>完成</Button>}
    </Modal>
  </>;
}
