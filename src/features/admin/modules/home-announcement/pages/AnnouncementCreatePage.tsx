import { Alert, Button, DatePicker, Form, Input, Modal, Switch } from "antd";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { ApiError } from "../../../../../api/client";
import { useAuth } from "../../../../../auth/AuthContext";
import { announcementListKey, createAnnouncement } from "../announcementService";
import { beginReview, clearReview, parseReview, readReview, subscribeToReview } from "../announcementCreateReview";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";

type DateValue = { format: (format: string) => string; year: () => number };
type Values = { title: string; content: string; is_popup: boolean; status: boolean; effective_start_at?: DateValue | null; effective_end_at?: DateValue | null };
const noteClass = "mt-1.5 text-[13px] leading-5 text-[#8a96a8]";
const toBeijing = (value: DateValue) => `${value.format("YYYY-MM-DDTHH:mm:ss")}+08:00`;

export default function AnnouncementCreatePage() {
  const [form] = Form.useForm<Values>();
  const queryClient = useQueryClient();
  const { adminGrant, user } = useAuth();
  const userId = typeof user === "object" ? user?.user_id : undefined;
  const adminId = typeof userId === "number" && Number.isSafeInteger(userId) && userId > 0 ? userId : null;
  const rawReview = useSyncExternalStore(subscribeToReview, () => readReview(adminId));
  const review = typeof rawReview === "string" && adminId !== null ? parseReview(rawReview, adminId) : null;
  const [storageWriteFailed, setStorageWriteFailed] = useState(false);
  const locked = rawReview !== null || storageWriteFailed;
  const content = Form.useWatch("content", form) || "";
  const title = Form.useWatch("title", form) || "";
  const bytes = new TextEncoder().encode(content).length;
  const [message, setMessage] = useState("");
  const [confirmReview, setConfirmReview] = useState<typeof review>(null);
  const inFlight = useRef(false);
  const mutation = useMutation({ mutationFn: ({ values, beforeFetch }: { values: Values; beforeFetch: () => undefined }) => {
    if (!adminGrant?.isCurrent()) throw new ApiError("管理员身份已失效，请重新登录。", 401);
    return createAnnouncement({ title: values.title.trim(), content: values.content, is_popup: values.is_popup, status: values.status,
      ...(values.effective_start_at ? { effective_start_at: toBeijing(values.effective_start_at) } : {}),
      ...(values.effective_end_at ? { effective_end_at: toBeijing(values.effective_end_at) } : {}) }, adminGrant.isCurrent, beforeFetch);
  }, retry: false });

  async function submit(values: Values) {
    if (inFlight.current || locked || mutation.isSuccess || adminId === null || !adminGrant?.isCurrent()) return;
    let attempt: ReturnType<typeof beginReview> = null;
    inFlight.current = true;
    setMessage("");
    try {
      const result = await mutation.mutateAsync({ values, beforeFetch: () => {
        if (!adminGrant.isCurrent()) throw new Error("管理员身份已失效，请重新登录。");
        try {
          attempt = beginReview(adminId);
        } catch {
          setStorageWriteFailed(true);
          throw new Error("无法保存待核实状态，创建请求未发送。");
        }
        if (!attempt) throw new Error("无法建立待核实记录，创建请求未发送。");
        return undefined;
      } });
      if (!result?.success || typeof result.announcement?.id !== "number") return;
      void queryClient.invalidateQueries({ queryKey: announcementListKey(adminId) });
      if (!attempt || !clearReview(attempt)) setMessage("无法清除本地待核实记录，请先核实提交结果。");
    } catch (error) {
      if (!attempt) {
        setMessage(error instanceof Error ? `创建请求未发送：${error.message}` : "创建请求未发送，请检查后重试。");
        return;
      }
      if (error instanceof Error && "phase" in error && error.phase === "preparing") {
        if (!clearReview(attempt)) setMessage("请求未发送，但无法清除对应待核实记录。");
        else setMessage("创建请求未发送，请检查后重试。");
        return;
      }
      if (!(error instanceof ApiError)) return;
      if (error.status === 422) {
        const detail = (error.data as { detail?: unknown } | undefined)?.detail;
        if (Array.isArray(detail)) {
          const fields = ["title", "content", "is_popup", "effective_start_at", "effective_end_at", "status"];
          const mapped: { name: keyof Values; errors: string[] }[] = [];
          const other: string[] = [];
          for (const item of detail) {
            const field = Array.isArray(item?.loc) ? item.loc.find((v: unknown) => typeof v === "string" && fields.includes(v)) : undefined;
            const msg = typeof item?.msg === "string" ? item.msg : "字段校验失败";
            if (field) mapped.push({ name: field as keyof Values, errors: [msg] }); else other.push(msg);
          }
          form.setFields(mapped);
          setMessage(other.join("；") || (mapped.length ? "请检查标出的字段。" : "提交内容校验失败。"));
        } else setMessage(typeof detail === "string" ? detail : "提交内容校验失败。");
      } else setMessage(({ 401: "登录状态已失效，请重新登录。", 403: "无管理员权限。", 500: "服务器响应异常，请核实创建结果。", 502: "登录服务响应异常，请核实创建结果。", 503: "登录服务暂不可用，请核实创建结果。" } as Record<number, string>)[error.status] || error.message);
    } finally { inFlight.current = false; }
  }

  function releaseReview() {
    if (confirmReview?.adminId !== adminId || !adminGrant?.isCurrent() || inFlight.current) return;
    if (!clearReview(confirmReview)) {
      setMessage("无法解除待核实状态，请检查浏览器存储或其他标签页。");
      setConfirmReview(null);
      return;
    }
    mutation.reset();
    setMessage("");
    setConfirmReview(null);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <AdminPageHeader title="新建公告" description="填写公告内容与展示设置。" />
      {message && <Alert type="error" showIcon title={message} />}
      {locked && !mutation.isPending && (review ? (
        <Alert type="warning" showIcon title="公告创建结果待核实"
          description={<div className="space-y-2">
            <p>此前提交结果无法确认。请通过其他方式核实原请求结果，核实前请勿重复提交。</p>
            <Button onClick={() => setConfirmReview(review)}>解除待核实状态</Button>
          </div>} />
      ) : <Alert type="error" showIcon title={adminId === null
        ? "无法确认当前管理员的账号 ID，暂时无法创建公告。"
        : "无法安全读取本地待核实状态，创建已锁定。"} />)}
      <Modal open={confirmReview !== null} title="确认解除待核实状态？"
        okText="已核实，解除锁定" cancelText="继续锁定"
        onOk={releaseReview} onCancel={() => setConfirmReview(null)}>
        请确认已通过其他方式核实原请求结果。解除后可以重新创建，如果此前请求已创建公告，再次提交可能产生重复公告。
      </Modal>
      {mutation.isSuccess && mutation.data?.success && typeof mutation.data.announcement?.id === "number" && <Alert type="success" showIcon title={`公告创建成功，ID：${mutation.data.announcement.id}`} description="可返回公告管理查看。" />}
      <Form form={form} layout="vertical" initialValues={{ is_popup: false, status: true }} onFinish={submit} disabled={mutation.isPending || locked || mutation.isSuccess}>
        <div className="space-y-5">
          <section aria-labelledby="announcement-content" className="space-y-4 rounded-xl border border-[#dce3ed] bg-white p-4 sm:p-6">
            <h2 id="announcement-content" className="text-lg font-semibold text-[#263652]">公告内容</h2>
            <Form.Item label="公告标题" name="title" required className="!mb-0" extra={`${Array.from(title.trim()).length} / 200 字符`} rules={[{ validator: (_, value: string | undefined) => { const count = Array.from((value || "").trim()).length; return count >= 1 && count <= 200 ? Promise.resolve() : Promise.reject(new Error("标题去除首尾空白后须为 1～200 个字符。")); } }]}><Input aria-label="公告标题" placeholder="请输入公告标题" /></Form.Item>
            <Form.Item label="公告正文" name="content" required className="!mb-0" extra={`${bytes} / 65535 UTF-8 字节`} rules={[{ validator: (_, value: string | undefined) => !value?.trim() ? Promise.reject(new Error("请输入公告正文。")) : new TextEncoder().encode(value).length > 65535 ? Promise.reject(new Error("正文不能超过 65535 UTF-8 字节。")) : Promise.resolve() }]}><Input.TextArea aria-label="公告正文" rows={8} placeholder="请输入公告正文" /></Form.Item>
          </section>
          <section aria-labelledby="announcement-settings" className="space-y-4 rounded-xl border border-[#dce3ed] bg-white p-4 sm:p-6">
            <h2 id="announcement-settings" className="text-lg font-semibold text-[#263652]">展示设置</h2>
            <Form.Item label="弹窗候选" className="!mb-0"><Form.Item name="is_popup" valuePropName="checked" noStyle><Switch aria-label="弹窗候选" /></Form.Item><p className={noteClass}>开启后，生效公告可作为首页弹窗候选。</p></Form.Item>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2" onKeyDown={(event) => {
              // The picker handles Enter first. Cancel only its native form submission.
              if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
            }}>
              <Form.Item label="生效开始时间" name="effective_start_at" className="!mb-0 min-w-0" extra={<span className={noteClass}>留空表示立即生效。</span>} rules={[{ validator: (_, value: DateValue | null) => !value || (value.year() >= 1000 && value.year() <= 9999) ? Promise.resolve() : Promise.reject(new Error("年份须在 1000～9999 之间。")) }]}><DatePicker aria-label="生效开始时间（北京时间）" showTime className="w-full" /></Form.Item>
              <Form.Item label="生效结束时间" name="effective_end_at" dependencies={["effective_start_at"]} className="!mb-0 min-w-0" extra={<span className={noteClass}>留空表示长期有效。</span>} rules={[({ getFieldValue }) => ({ validator: (_, value: DateValue | null) => { const start = getFieldValue("effective_start_at") as DateValue | null; if (value && (value.year() < 1000 || value.year() > 9999)) return Promise.reject(new Error("年份须在 1000～9999 之间。")); return value && start && Date.parse(toBeijing(value)) <= Date.parse(toBeijing(start)) ? Promise.reject(new Error("结束时间必须晚于开始时间。")) : Promise.resolve(); } })]}><DatePicker aria-label="生效结束时间（北京时间）" showTime className="w-full" /></Form.Item>
            </div>
            <Form.Item label="启用状态" className="!mb-0"><Form.Item name="status" valuePropName="checked" noStyle><Switch aria-label="启用状态" /></Form.Item><p className={noteClass}>停用的公告不会进入前台展示列表。</p></Form.Item>
          </section>
          <div className="flex flex-wrap items-center justify-end gap-3 rounded-xl border border-[#dce3ed] bg-white p-4 sm:px-6">
            <Link className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#dce3ed] px-4 text-sm text-[#31578d] focus-visible:outline-2 focus-visible:outline-offset-2" to="/admin/home-announcement">取消</Link>
            <Button type="primary" htmlType="submit" loading={mutation.isPending} disabled={locked || mutation.isSuccess || bytes > 65535 || Array.from(title.trim()).length > 200}>保存公告</Button>
          </div>
        </div>
      </Form>
    </div>
  );
}
