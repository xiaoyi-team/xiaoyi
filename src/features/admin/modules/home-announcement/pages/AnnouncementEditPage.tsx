import { useAdminPageTop } from "../../../scroll/useAdminPageTop";
import { Alert, Button, Form } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ApiError } from "../../../../../api/client";
import { useAuth } from "../../../../../auth/AuthContext";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { AnnouncementFormFields, toBeijing, type Values } from "../AnnouncementFormFields";
import { announcementListKey, getAnnouncements, updateAnnouncement } from "../announcementService";
import type { Announcement, AnnouncementListResponse, UpdateAnnouncementRequest } from "../announcementTypes";

const detailPath = (id: number | string) => `/admin/home-announcement/${id}`;
const displayBeijingTime = (value: string) => {
  if (!value) return value;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date(value));
  const part = (name: string) => parts.find(p => p.type === name)?.value;
  return `${part("year")}-${part("month")}-${part("day")} ${part("hour")}:${part("minute")}:${part("second")}`;
};
const beijingInput = (value: string) => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date(value));
  const part = (name: string) => parts.find(p => p.type === name)?.value;
  return dayjs(`${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}:${part("second")}`);
};

export default function AnnouncementEditPage() {
  useAdminPageTop();
  const { id } = useParams();
  const { adminGrant, user } = useAuth();
  const userId = typeof user === "object" ? user?.user_id : undefined;
  const adminId = typeof userId === "number" && Number.isSafeInteger(userId) && userId > 0 ? userId : null;
  const validId = !!id && /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
  const query = useQuery({ queryKey: announcementListKey(adminId ?? 0), enabled: validId && adminId !== null && !!adminGrant, refetchOnMount: false,
    queryFn: ({ signal }) => { if (!adminGrant?.isCurrent()) throw new Error("管理员身份已失效，请重新登录。"); return getAnnouncements(adminGrant.isCurrent, signal); } });
  const item = query.data?.announcements.find(entry => entry.id === Number(id));
  return <div className="mx-auto max-w-3xl space-y-6">
    <AdminPageHeader title="编辑公告" description="修改公告内容与展示设置。" />
    {!validId ? <AdminEmptyState title="公告不存在" description="请返回列表选择公告。" /> : query.isPending ? <AdminLoadingState message="正在加载公告…" /> : query.isError && !query.data ? <AdminErrorState title="公告加载失败" description={query.error instanceof Error ? query.error.message : "请稍后重试。"} onRetry={() => void query.refetch()} /> : !item ? <AdminEmptyState title="公告不存在" description="请返回列表选择公告。" /> : <EditForm key={`${adminId}:${item.id}`} item={item} adminId={adminId!} isCurrent={adminGrant!.isCurrent} reload={() => query.refetch()} />}
    {(!validId || (!query.isPending && !item)) && <Link to="/admin/home-announcement" className="text-[#31578d]">返回列表</Link>}
  </div>;
}

function EditForm({ item, adminId, isCurrent, reload }: { item: Announcement; adminId: number; isCurrent: () => boolean; reload: () => Promise<unknown> }) {
  const [original, setOriginal] = useState(item);
  const [form] = Form.useForm<Values>();
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [reloading, setReloading] = useState(false);
  const busy = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  const client = useQueryClient();
  function leave() {
    if (location.state?.fromAnnouncementDetail === true) void navigate(-1);
    else void navigate(detailPath(original.id));
  }
  const mutation = useMutation({ mutationFn: (body: UpdateAnnouncementRequest) => updateAnnouncement(original.id, body, isCurrent), retry: false });
  const initial = (value: Announcement) => ({ title: value.title, content: value.content, is_popup: value.is_popup, effective_start_at: beijingInput(value.effective_start_at), effective_end_at: value.effective_end_at ? beijingInput(value.effective_end_at) : null });
  async function submit(values: Values) {
    if (busy.current || conflict || !isCurrent()) return;
    const body: UpdateAnnouncementRequest = { expected_version: original.version };
    if (values.title.trim() !== original.title) body.title = values.title.trim();
    if (values.content !== original.content) body.content = values.content;
    if (values.is_popup !== original.is_popup) body.is_popup = values.is_popup;
    if (values.effective_start_at && Date.parse(toBeijing(values.effective_start_at)) !== Date.parse(original.effective_start_at)) body.effective_start_at = toBeijing(values.effective_start_at);
    const end = values.effective_end_at ? toBeijing(values.effective_end_at) : null;
    if ((end === null) !== (original.effective_end_at === null) || (end !== null && original.effective_end_at !== null && Date.parse(end) !== Date.parse(original.effective_end_at))) body.effective_end_at = end;
    if (Object.keys(body).length === 1) { leave(); return; }
    busy.current = true; setError("");
    try {
      const result = await mutation.mutateAsync(body);
      if (!isCurrent()) return;
      await client.cancelQueries({ queryKey: announcementListKey(adminId) });
      if (!isCurrent()) return;
      client.setQueryData<AnnouncementListResponse>(announcementListKey(adminId), old => old && ({ ...old, announcements: old.announcements.map(entry => entry.id === original.id ? result.announcement : entry).sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at) || Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id) }));
      leave();
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) { setConflict(true); setError("公告内容已被其他操作修改，请返回详情或重新加载后再编辑。配置字段的并发更改不一定会触发版本冲突。"); }
      else setError(e instanceof Error ? e.message : "保存失败，请稍后重试。");
    } finally { busy.current = false; }
  }
  async function refresh() {
    setReloading(true); setError("");
    try {
      const response = await reload() as { data?: AnnouncementListResponse; isError?: boolean; error?: unknown };
      if (response.isError) throw response.error;
      const latest = response.data?.announcements.find(entry => entry.id === original.id);
      if (!latest) throw new Error("公告不存在，请返回列表。");
      setOriginal(latest); form.setFieldsValue(initial(latest)); setConflict(false);
    } catch (e) { setError(e instanceof Error ? e.message : "重新加载失败，请重试。"); }
    finally { setReloading(false); }
  }
  const fields = [["公告 ID", original.id], ["内容版本", original.version], ["创建时间", displayBeijingTime(original.created_at)], ["最后修改时间", displayBeijingTime(original.updated_at)]];
  return <>
    {error && <Alert type="error" showIcon title={error} description={conflict && <div className="mt-2 flex flex-wrap gap-3"><Button onClick={() => void refresh()} loading={reloading}>重新加载</Button><Link to={detailPath(original.id)}>返回详情</Link></div>} />}

    <Form form={form} layout="vertical" initialValues={initial(original)} onFinish={submit} disabled={mutation.isPending || conflict || reloading}>
      <div className="space-y-5"><AnnouncementFormFields form={form} editing /><section className="space-y-4 rounded-xl border border-[#dce3ed] bg-white p-4 sm:p-6"><h2 className="text-lg font-semibold text-[#263652]">系统信息</h2><dl className="grid gap-4 text-sm sm:grid-cols-2">{fields.map(([label, value]) => <div key={label}><dt className="text-[#64748b]">{label}</dt><dd className="mt-1 break-all text-[#263652]">{value}</dd></div>)}</dl></section><div className="flex flex-wrap items-center justify-end gap-3 rounded-xl border border-[#dce3ed] bg-white p-4 sm:px-6"><button type="button" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#dce3ed] px-4 text-sm text-[#31578d]" onClick={leave}>取消</button><Button type="primary" htmlType="submit" loading={mutation.isPending}>保存修改</Button></div></div>
    </Form>
  </>;
}
