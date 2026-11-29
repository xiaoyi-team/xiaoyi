import { Tag } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { useAuth } from "../../../../../auth/AuthContext";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { announcementListKey, getAnnouncements } from "../announcementService";

const time = (value: string) => value.replace("T", " ").replace(/\+08:00$/, "");
const section = "space-y-4 p-5 sm:p-6";
const mintTagStyle = {
  color: "#16834b",
  backgroundColor: "#d9f5e5",
  borderColor: "transparent",
};

export default function AnnouncementDetailPage() {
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
  const back = (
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
        actions={item && <div className="flex flex-wrap gap-3"><Link className="inline-flex min-h-11 items-center rounded-lg bg-[#344f7d] px-4 text-sm font-medium text-white" to={`/admin/home-announcement/${item.id}/edit`}>编辑</Link></div>}
      />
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
