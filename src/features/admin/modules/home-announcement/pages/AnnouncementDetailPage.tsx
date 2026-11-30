import { useAdminPageTop } from "../../../scroll/useAdminPageTop";
import { Alert, Button, Modal, Tag } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useRef, useState } from "react";
import { ApiError } from "../../../../../api/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useAuth } from "../../../../../auth/AuthContext";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { announcementListKey, getAnnouncements, updateAnnouncementStatus } from "../announcementService";
import type { AnnouncementListResponse } from "../announcementTypes";

const time = (value: string) => value.replace("T", " ").replace(/\+08:00$/, "");
const section = "space-y-4 p-5 sm:p-6";
const mintTagStyle = {
  color: "#16834b",
  backgroundColor: "#d9f5e5",
  borderColor: "transparent",
};

export default function AnnouncementDetailPage() {
  useAdminPageTop();
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const { adminGrant, user } = useAuth();
  const userId = typeof user === "object" ? user?.user_id : undefined;
  const adminId =
    typeof userId === "number" && Number.isSafeInteger(userId) && userId > 0
      ? userId
      : null;
  const validId =
    !!id && /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
  const query = useQuery({
    queryKey: announcementListKey(adminId ?? 0),
    enabled: validId && adminId !== null && !!adminGrant,
    refetchOnMount: false,
    queryFn: ({ signal }) => {
      if (!adminGrant?.isCurrent())
        throw new Error("管理员身份已失效，请重新登录。");
      return getAnnouncements(adminGrant.isCurrent, signal);
    },
  });
  const item = query.data?.announcements.find(
    (announcement) => announcement.id === Number(id),
  );
  const client = useQueryClient();
  const busy = useRef(false);
  const [confirm, setConfirm] = useState<{ id: number; status: boolean } | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | "info" | "warning"; text: string } | null>(null);
  const mutation = useMutation({ mutationFn: ({ id, status, isCurrent }: { id: number; status: boolean; isCurrent: () => boolean }) => updateAnnouncementStatus(id, { status }, isCurrent), retry: false });
  async function changeStatus() {
    if (busy.current || !confirm || adminId === null || !adminGrant?.isCurrent()) return;
    busy.current = true;
    const { id: targetId, status } = confirm;
    const isCurrent = adminGrant.isCurrent;
    const key = announcementListKey(adminId);
    setFeedback(null);
    try {
      const result = await mutation.mutateAsync({ id: targetId, status, isCurrent });
      if (!isCurrent()) return;
      await client.cancelQueries({ queryKey: key });
      if (!isCurrent()) return;
      let replaced = false;
      client.setQueryData<AnnouncementListResponse>(key, old => {
        if (!old?.announcements.some(entry => entry.id === targetId)) return old;
        replaced = true;
        return { ...old, announcements: old.announcements.map(entry => entry.id === targetId ? result.announcement : entry).sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at) || Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id) };
      });
      setConfirm(null);
      if (!replaced) {
        setFeedback({ type: "info", text: "操作已成功，正在刷新公告列表。" });
        try {
          await client.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
          const latest = await client.fetchQuery({ queryKey: key, queryFn: async ({ signal }) => {
            if (!isCurrent()) throw new Error("管理员身份已失效。");
            const data = await getAnnouncements(isCurrent, signal);
            if (!isCurrent()) throw new Error("管理员身份已失效。");
            return data;
          }, staleTime: 0 });
          if (!isCurrent()) return;
          if (!latest.announcements.some(entry => entry.id === targetId)) throw new Error("公告未出现在刷新后的列表中。");
        } catch {
          if (isCurrent()) setFeedback({ type: "warning", text: "操作已成功，但列表尚未同步，请刷新核实。" });
          return;
        }
      }
      setFeedback({ type: "success", text: result.updated ? "公告状态已更新。" : "公告状态未发生变化，已同步最新数据。" });
    } catch (e) {
      if (!isCurrent()) return;
      let text = "操作结果可能未知，请刷新后核实。";
      if (e instanceof ApiError) {
        if (e.status === 403) text = "没有管理员权限。";
        else if (e.status === 404) text = "公告不存在，请刷新列表。";
        else if (e.status === 409) text = "公告状态可能已变化，请刷新后核实。";
        else if (e.status === 422) { const detail = (e.data as { detail?: unknown } | undefined)?.detail; text = typeof detail === "string" ? detail : Array.isArray(detail) ? detail.map(x => x?.msg).filter(Boolean).join("；") || "参数校验失败。" : "参数校验失败。"; }
        else if (e.status === 401) text = "登录状态已失效，请重新登录。";
        else if ([500, 502, 503].includes(e.status)) text = "操作失败，请刷新后核实结果。";
      }
      setConfirm(null); setFeedback({ type: "error", text });
      void client.invalidateQueries({ queryKey: key });
    } finally { busy.current = false; }
  }
  const back = location.state?.fromAnnouncementList ? (
    <button type="button" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#263652]" onClick={() => void navigate(-1)}>
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8edf4]"><ArrowLeftOutlined /></span>
      返回公告列表
    </button>
  ) : (
    <Link
      className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#263652]"
      to="/admin/home-announcement"
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8edf4]"><ArrowLeftOutlined /></span>
      返回公告列表
    </Link>
  );
  return (
    <div className="space-y-6">
      {back}
      <AdminPageHeader
        title="公告详情"
        description={item?.title}
        actions={item && <div className="flex flex-wrap gap-3"><Link className="inline-flex min-h-11 items-center rounded-lg bg-[#344f7d] px-4 text-sm font-medium text-white" to={`/admin/home-announcement/${item.id}/edit`} state={{ fromAnnouncementDetail: true }}>编辑</Link><Button type="primary" danger={item.status} className="!h-11 !rounded-lg" disabled={mutation.isPending || !adminGrant} onClick={() => setConfirm({ id: item.id, status: !item.status })}>{item.status ? "停用公告" : "启用公告"}</Button></div>}
      />
      {feedback && <Alert type={feedback.type} showIcon title={feedback.text} />}
      <Modal open={confirm !== null} title={confirm?.status ? "确认启用公告？" : "确认停用公告？"} okText={confirm?.status ? "确认启用" : "确认停用"} cancelText="取消" confirmLoading={mutation.isPending} okButtonProps={{ danger: !confirm?.status }} cancelButtonProps={{ disabled: mutation.isPending }} closable={!mutation.isPending} mask={{ closable: !mutation.isPending }} onOk={() => void changeStatus()} onCancel={() => { if (!busy.current) setConfirm(null); }}>
        {confirm?.status ? "启用后，该公告将在符合生效时间条件时参与前台展示。" : "停用后，该公告将不再参与前台展示。"}
      </Modal>
      {!validId ? (
        <AdminEmptyState
          title="公告不存在"
          description="请返回列表选择公告。"
        />
      ) : query.isPending ? (
        <AdminLoadingState message="正在加载公告…" />
      ) : query.isError && !query.data ? (
        <AdminErrorState
          title="公告加载失败"
          description={
            query.error instanceof Error ? query.error.message : "请稍后重试。"
          }
          onRetry={() => void query.refetch()}
        />
      ) : !item ? (
        <AdminEmptyState
          title="公告不存在"
          description="请返回列表选择公告。"
        />
      ) : (
        <>
          <div className="divide-y divide-[#e8edf4] overflow-hidden rounded-xl border border-[#dce3ed] bg-white">
            <section
              className={section}
              aria-labelledby="announcement-basic-info"
            >
              <h2
                id="announcement-basic-info"
                className="text-lg font-semibold text-[#263652]"
              >
                基本信息
              </h2>
              <dl className="grid min-w-0 grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div className="min-w-0 sm:col-span-2">
                  <dt className="text-[#64748b]">公告标题</dt>
                  <dd className="mt-1 break-words text-[#263652]">
                    {item.title}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[#64748b]">公告 ID</dt>
                  <dd className="mt-1 break-words text-[#263652]">{item.id}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[#64748b]">版本</dt>
                  <dd className="mt-1 break-words text-[#263652]">
                    {item.version}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[#64748b]">启用状态</dt>
                  <dd className="mt-1">
                    <Tag
                      color={item.status ? undefined : "default"}
                      style={item.status ? mintTagStyle : undefined}
                    >
                      {item.status ? "已启用" : "已停用"}
                    </Tag>
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[#64748b]">弹窗配置</dt>
                  <dd className="mt-1">
                    <Tag color={item.is_popup ? "processing" : "default"}>
                      {item.is_popup ? "弹窗候选" : "非弹窗"}
                    </Tag>
                  </dd>
                </div>
              </dl>
            </section>
            <section className={section} aria-labelledby="announcement-content">
              <h2
                id="announcement-content"
                className="text-lg font-semibold text-[#263652]"
              >
                公告正文
              </h2>
              <p
                style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                className="font-medium leading-7 text-[#263652]"
              >
                {item.content}
              </p>
            </section>
            <section
              className={section}
              aria-labelledby="announcement-effective-time"
            >
              <h2
                id="announcement-effective-time"
                className="text-lg font-semibold text-[#263652]"
              >
                生效时间
              </h2>
              <dl className="grid min-w-0 grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-[#64748b]">生效开始时间</dt>
                  <dd className="mt-1 break-words [overflow-wrap:anywhere] text-[#263652]">
                    {time(item.effective_start_at)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[#64748b]">生效结束时间</dt>
                  <dd className="mt-1 break-words [overflow-wrap:anywhere] text-[#263652]">
                    {item.effective_end_at
                      ? time(item.effective_end_at)
                      : "长期有效"}
                  </dd>
                </div>
              </dl>
              <p className="text-sm text-[#64748b]">
                生效日期：
                <span className="font-medium text-[#263652]">
                  {item.effective_date}
                </span>
              </p>
            </section>
            <section
              className={section}
              aria-labelledby="announcement-system-info"
            >
              <h2
                id="announcement-system-info"
                className="text-lg font-semibold text-[#263652]"
              >
                系统信息
              </h2>
              <dl className="grid min-w-0 grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-[#64748b]">创建时间</dt>
                  <dd className="mt-1 break-words [overflow-wrap:anywhere] text-[#263652]">
                    {time(item.created_at)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[#64748b]">最后修改</dt>
                  <dd className="mt-1 break-words [overflow-wrap:anywhere] text-[#263652]">
                    {time(item.updated_at)}
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
