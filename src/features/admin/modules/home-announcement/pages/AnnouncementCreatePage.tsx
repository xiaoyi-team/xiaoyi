import { useAdminPageTop } from "../../../scroll/useAdminPageTop";
import { Alert, Button, Form, Modal } from "antd";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { ApiError } from "../../../../../api/client";
import { useAuth } from "../../../../../auth/AuthContext";
import { announcementListKey, createAnnouncement, getAnnouncements } from "../announcementService";
import { beginReview, clearReview, parseReview, readReview, subscribeToReview } from "../announcementCreateReview";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";

import { AnnouncementFormFields, toBeijing, type Values } from "../AnnouncementFormFields";

export default function AnnouncementCreatePage() {
  useAdminPageTop();
  const [form] = Form.useForm<Values>();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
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
    let creationReturned = false;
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
      creationReturned = true;
      const item = result?.announcement;
      if (!adminGrant.isCurrent()) return;
      if (result?.success !== true || !item || !Number.isSafeInteger(item.id) || item.id < 1 ||
          !Number.isSafeInteger(item.version) || item.version !== 1 ||
          item.title !== values.title.trim() || item.content !== values.content ||
          item.is_popup !== values.is_popup || item.status !== values.status ||
          typeof item.effective_date !== "string" || typeof item.created_at !== "string" ||
          typeof item.updated_at !== "string" || typeof item.effective_start_at !== "string" ||
          !(typeof item.effective_end_at === "string" || item.effective_end_at === null) ||
          (values.effective_start_at && item.effective_start_at !== toBeijing(values.effective_start_at)) ||
          (values.effective_end_at ? item.effective_end_at !== toBeijing(values.effective_end_at) : item.effective_end_at !== null)) {
        setMessage("创建响应无法确认，请核实公告列表后再操作。");
        return;
      }
      if (!attempt || !clearReview(attempt)) {
        setMessage("无法清除本地待核实记录，请先核实提交结果。");
        return;
      }
      const key = announcementListKey(adminId);
      await queryClient.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
      if (!adminGrant.isCurrent()) return;
      let synced = false;
      try {
        const latest = await queryClient.fetchQuery({ queryKey: key, retry: false, staleTime: 0, queryFn: async ({ signal }) => {
          if (!adminGrant.isCurrent()) throw new Error("管理员身份已失效。");
          const data = await getAnnouncements(adminGrant.isCurrent, signal);
          if (!adminGrant.isCurrent()) throw new Error("管理员身份已失效。");
          return data;
        } });
        synced = latest.announcements.some(entry => entry.id === item.id);
      } catch {
        // Creation succeeded; leave the list available for a manual refresh.
      }
      if (!adminGrant.isCurrent()) return;
      toast[synced ? "success" : "warning"](synced ? "公告创建成功。" : "公告已创建，但列表尚未同步，请刷新列表。");
      void navigate("/admin/home-announcement");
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
        if (!creationReturned && error.responseStatus === 422) clearReview(attempt);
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
      <Form form={form} layout="vertical" initialValues={{ is_popup: false, status: true }} onFinish={submit} disabled={mutation.isPending || locked || mutation.isSuccess}>
        <div className="space-y-5">
          <AnnouncementFormFields form={form} />
          <div className="flex flex-wrap items-center justify-end gap-3 rounded-xl border border-[#dce3ed] bg-white p-4 sm:px-6">
            <Link className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#dce3ed] px-4 text-sm text-[#31578d] focus-visible:outline-2 focus-visible:outline-offset-2" to="/admin/home-announcement">取消</Link>
            <Button type="primary" htmlType="submit" loading={mutation.isPending} disabled={locked || mutation.isSuccess || bytes > 65535 || Array.from(title.trim()).length > 200}>保存公告</Button>
          </div>
        </div>
      </Form>
    </div>
  );
}
