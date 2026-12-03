import { useAdminPageTop } from "../../../scroll/useAdminPageTop";
import "./ActivityFormDatePicker.css";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { Button, Switch, DatePicker, Form, Input, Select, ConfigProvider } from "antd";
import styles from "./ActivityListPage.module.css";
import dayjs from "dayjs";
import { useAdminQueryScope } from "../../../query/useAdminQueryScope";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import type { ActivityDetail } from "../activityDetail.dto";
import { withActivityDeadline } from "../activityDeadline";
import { getActivityDetail } from "../activityDetailService";
import { fields, makeDraft, mapActivityForm, matchesActivityUpdate, type Field, type FieldErrors, type Media } from "../activityForm";
import { activityCategories, activityKinds } from "../activityList.dto";
import { ActivityNotice } from "../NoticeEditor";
import { blockMissingField, effectiveNoticeBlocks, makeNotice, matchesNotice, matchesNoticeBlockSnapshot, noticeBlocksChanged, validLayout } from "../activityNotice";
import { ActivityImages, type DraftPhoto } from "../ActivityImages";
import { isUncertainWrite, writeActivity } from "../activityWriteService";
import { useActivityDetail } from "../useActivityDetail";
import { NOTICE_TITLE_MAX_CHARACTERS, noticeTitleLength } from "../../../../wishBox/noticeTitleRule";

const WRITE_TIMEOUT_MS = 30_000;
const READBACK_TIMEOUT_MS = 15_000;
const NOTICE_CHECK_TIMEOUT_MS = 15_000;

const listPath = "/admin/wish-box";
const secondary = "rounded-lg px-3 py-2.5 font-medium text-[#31578d] hover:bg-[#edf2f8] focus-visible:outline-2";
const labels: Record<Field, string> = {
  title: "活动标题", act_category: "活动分类", act_kind: "活动种类",
  start_time: "开始时间", end_time: "结束时间", location: "活动地点 / 坐标", content: "活动简介", timeline_link: "时光轴外部链接",
};

export default function ActivityFormPage() {
  useAdminPageTop();
  const { recordId } = useParams();
  return recordId === undefined ? <ActivityForm /> : <EditActivity key={recordId} recordId={recordId} />;
}

function EditActivity({ recordId }: { recordId: string }) {
  const { query, valid } = useActivityDetail(recordId);
  if (valid && query.data) return <ActivityForm detail={query.data} recordId={recordId} />;
  const back = <Link className={secondary} to={valid ? `${listPath}/activities/${recordId}` : listPath}>返回{valid ? "详情" : "历史活动"}</Link>;
  return <div className="space-y-6">
    <AdminPageHeader title="编辑活动" actions={back} />
    {valid && query.isPending ? <AdminLoadingState message="正在读取活动详情…" /> :
      <AdminErrorState title={valid ? "无法读取活动详情" : "活动编号无效"} description={valid ? query.error?.message : undefined}
        onRetry={valid ? () => void query.refetch() : undefined} />}
  </div>;
}

function ActivityForm({ detail, recordId }: { detail?: ActivityDetail; recordId?: string }) {
  const scope = useAdminQueryScope();
  const client = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const [initial] = useState(() => detail ? makeDraft(detail) : undefined);
  const [draft, setDraft] = useState(() => makeDraft(detail));
  const [notice, setNotice] = useState(() => makeNotice(detail));
  const [noticeOpen, setNoticeOpen] = useState(true);
  const [timelineOpen, setTimelineOpen] = useState(true);
  const [originalNoticeBlocks] = useState(() => detail?.block_list.map(block => ({ ...block })));
  const [noticeError, setNoticeError] = useState("");
  const [validateBlocks, setValidateBlocks] = useState(false);
  const [originalMedia] = useState<Media | undefined>(() => detail ? { cover_img: detail.cover_img, content_photo_list: detail.content_photo_list, timeline_photo_list: detail.timeline_photo_list } : undefined);
  const [media, setMedia] = useState<{ cover_img: DraftPhoto | null; content_photo_list: DraftPhoto[]; timeline_photo_list: DraftPhoto[] }>(() => originalMedia ?? { cover_img: null, content_photo_list: [], timeline_photo_list: [] });
  const ownedUrls = useRef(new Set<string>());
  useEffect(() => {
    const active = new Set([media.cover_img, ...media.content_photo_list, ...media.timeline_photo_list].filter(item => item?.localFile).map(item => item!.img_url));
    for (const url of ownedUrls.current) if (!active.has(url)) { URL.revokeObjectURL(url); ownedUrls.current.delete(url); }
    for (const url of active) ownedUrls.current.add(url);
  }, [media]);
  useEffect(() => { const owned = ownedUrls.current; return () => { for (const url of owned) URL.revokeObjectURL(url); owned.clear(); }; }, []);
  const [contentPhotosOpen, setContentPhotosOpen] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [coverError, setCoverError] = useState("");
  const [uploads, setUploads] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [outcome, setOutcome] = useState<"uncertain" | "readbackFailed" | "readbackMismatch" | null>(null);
  const [savingScope, setSavingScope] = useState<string | null>(null);
  const saving = savingScope === scope.id;
  const busy = useRef<AbortController | null>(null);
  useLayoutEffect(() => () => {
    const attempt = busy.current;
    busy.current = null;
    attempt?.abort();
  }, [scope.id]);
  const form = useRef<HTMLFormElement>(null);
  const detailPath = recordId === undefined ? listPath : `${listPath}/activities/${recordId}`;

  function leave() {
    if (recordId !== undefined && location.state?.fromActivityFormEntry === true) {
      void navigate(-1);
    } else {
      void navigate(detailPath, { replace: recordId === undefined, state: { resetAdminContentScroll: true } });
    }
  }

  function finishSave() {
    toast.success(`活动${recordId === undefined ? "创建" : "修改"}成功`);
    if (recordId === undefined) void navigate(listPath, { replace: true, state: { resetAdminContentScroll: true } });
    else leave();
  }

  function change(field: Field, value: string) {
    setDraft(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || outcome || !scope.isCurrent()) return;
    if (uploads || [media.cover_img, ...media.content_photo_list, ...media.timeline_photo_list].some(item => item?.localFile)) {
      setTimelineOpen(true);
      setContentPhotosOpen(true);
      setMediaError("请先上传或移除所有尚未上传的图片。");
      return;
    }
    const { errors: validation, patch, create } = mapActivityForm(draft, initial, media, originalMedia);
    const cover = media.cover_img;
    const validCover = !!cover && !cover.localFile && !cover.uploadError && !!cover.img_key.trim() && !!cover.img_url.trim() && !!cover.thumbnail_url.trim();
    const coverValidation = validCover ? "" : "请上传有效的活动封面图片。";
    const imageError = media.timeline_photo_list.length > 6 ? "时光轴图片最多 6 张。" : draft.timeline_enable && media.timeline_photo_list.length < 1 ? "开启时光轴需要至少 1 张图片。" : "";
    if (coverValidation || imageError) setTimelineOpen(true);
    setCoverError(coverValidation);
    setMediaError(imageError);
    setErrors(validation);
    const firstError = fields.find(field => validation[field]);
    if (firstError) {
      const control = form.current?.querySelector<HTMLElement>(`#${firstError}`);
      const container = form.current?.closest<HTMLElement>("main.overflow-y-auto");
      if (control && container) {
        const target = control.closest<HTMLElement>(".ant-form-item") ?? control;
        const top = target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 16;
        container.scrollTo({ top: Math.max(0, top) });
      }
      control?.focus({ preventScroll: true });
      return;
    }
    const effectiveBlocks = effectiveNoticeBlocks(notice.blocks);
    const meaningfulDraft = notice.blocks.filter(block => block.id !== undefined || !!block.title?.trim() || !!block.content?.trim());
    const rawChanged = !detail || !!originalNoticeBlocks && noticeBlocksChanged(originalNoticeBlocks, meaningfulDraft);
    const submitBlocks = !detail || !!originalNoticeBlocks && rawChanged && noticeBlocksChanged(originalNoticeBlocks, effectiveBlocks);
    const invalidIndex = submitBlocks ? notice.blocks.findIndex(block => blockMissingField(block)) : -1;
    setValidateBlocks(submitBlocks);
    if (invalidIndex >= 0) {
      setNoticeOpen(true);
      const missing = blockMissingField(notice.blocks[invalidIndex]);
      requestAnimationFrame(() => {
        const control = form.current?.querySelector<HTMLElement>(`#notice-block-${invalidIndex}-${missing}`);
        const container = form.current?.closest<HTMLElement>("main.overflow-y-auto");
        if (control && container) {
          const target = control.closest<HTMLElement>(".ant-form-item") ?? control;
          container.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 16) });
        }
        control?.focus({ preventScroll: true });
      });
      return;
    }
    if (submitBlocks) {
      const tooLong = effectiveBlocks.findIndex(block => noticeTitleLength(block.title ?? "") > NOTICE_TITLE_MAX_CHARACTERS);
      if (tooLong >= 0) { setNoticeOpen(true); setNoticeError(`子块标题不能超过 ${NOTICE_TITLE_MAX_CHARACTERS} 个字符，请修改后再保存。`); return; }
    }
    if (coverValidation) {
      requestAnimationFrame(() => {
        const target = form.current?.querySelector<HTMLElement>("#activity-cover-field");
        const container = form.current?.closest<HTMLElement>("main.overflow-y-auto");
        if (target && container) container.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 16) });
        target?.focus({ preventScroll: true });
      });
      return;
    }
    if (imageError) return;
    if (notice.layoutChanged && notice.layout !== null && !validLayout(notice.layout)) { setNoticeOpen(true); setNoticeError("左右栏权重均须为0.1～0.9的有效数字。"); return; }
    setNoticeError("");
    const originalLayout = detail?.notice_layout_config ?? null;
    const layoutDiffers = notice.layout === null ? originalLayout !== null :
      !validLayout(originalLayout) || notice.layout.left_ratio !== originalLayout.left_ratio || notice.layout.right_ratio !== originalLayout.right_ratio;
    const noticePatch = {
      ...(!detail || notice.enabled !== detail.notice_enable ? { notice_enable: notice.enabled } : {}),
      ...(notice.layoutChanged && layoutDiffers ? { notice_layout_config: notice.layout } : {}),
      ...(submitBlocks ? { block_list: effectiveBlocks } : {}),
    };
    Object.assign(patch, noticePatch);
    if (create) Object.assign(create, noticePatch);
    const input = recordId === undefined ? (create && { body: create }) :
      (Object.keys(patch).length ? { recordId, body: patch } : undefined);
    if (!input) {
      if (recordId !== undefined) finishSave();
      else toast.error("无法创建活动，请检查表单信息后重试。");
      return;
    }
    const attempt = new AbortController();
    busy.current = attempt;
    setSavingScope(scope.id);
    const isCurrent = () => busy.current === attempt && scope.isCurrent();
    const action = recordId === undefined ? "创建" : "修改";
    let writeConfirmed = false;
    let checkingNotice = false;
    let writeStarted = false;
    const invalidateActivity = async (id?: string) => {
      const listKey = scope.key("wish-box", "activities", "list");
      const detailKey = id ? scope.key("wish-box", "activities", "detail", id) : scope.key("wish-box", "activities", "detail");
      await Promise.all([client.cancelQueries({ queryKey: listKey }), client.cancelQueries({ queryKey: detailKey })]);
      await Promise.all([
        client.invalidateQueries({ queryKey: listKey, refetchType: "none" }),
        client.invalidateQueries({ queryKey: detailKey, refetchType: "none" }),
      ]);
    };
    try {
      if (recordId !== undefined && input.body.block_list !== undefined) {
        checkingNotice = true;
        const latest = await withActivityDeadline(attempt, NOTICE_CHECK_TIMEOUT_MS, signal =>
          scope.query(signal, requestSignal => getActivityDetail(recordId, requestSignal, {
            auth: true,
            cache: "no-store",
            isAuthSessionCurrent: () => !requestSignal.aborted && isCurrent(),
          })),
        );
        if (!isCurrent()) return;
        if (!originalNoticeBlocks || latest.id !== Number(recordId)) {
          throw new Error("无法确认活动公告的原始数据。");
        }
        if (!matchesNoticeBlockSnapshot(originalNoticeBlocks, latest.block_list)) {
          setNoticeOpen(true);
          setNoticeError("公告内容已被其他操作修改，为避免覆盖他人更新，本次保存已取消。请刷新页面后重新编辑。");
          return;
        }
        checkingNotice = false;
      }
      writeStarted = true;
      const saved = await withActivityDeadline(attempt, WRITE_TIMEOUT_MS, signal => writeActivity(input, isCurrent, signal));
      if (!isCurrent()) return;
      writeConfirmed = true;
      const id = recordId ?? String(saved.id);
      const queryKey = scope.key("wish-box", "activities", "detail", id);
      const readback = await withActivityDeadline(attempt, READBACK_TIMEOUT_MS, async signal => {
        await invalidateActivity(id);
        signal.throwIfAborted();
        // Verify with a fresh GET independent of any paused or in-flight cache query.
        return scope.query(signal, requestSignal => getActivityDetail(id, requestSignal));
      });
      if (!isCurrent()) return;
      const activityPatch = Object.fromEntries(
        Object.entries(patch).filter(([key]) => !["notice_enable", "notice_layout_config", "block_list"].includes(key)),
      );
      const expectedNotice = { ...noticePatch, notice_enable: notice.enabled };
      const oldIds = detail?.block_list.map(block => block.id) ?? [];
      if (readback.id !== saved.id ||
        (patch.timeline_link !== undefined && readback.timeline_link !== patch.timeline_link) ||
        ("recordId" in input && !matchesActivityUpdate(readback, activityPatch)) ||
        !matchesNotice(readback, expectedNotice, oldIds)) {
        setOutcome("readbackMismatch");
        toast.warning(`活动${action}结果待核实`);
        return;
      }

      // Cancel a competing detail query before publishing the verified result.
      void client.cancelQueries({ queryKey, exact: true });
      client.setQueryData(queryKey, readback);
      finishSave();
    } catch (error) {
      if (writeStarted && !writeConfirmed && isUncertainWrite(error) && scope.isCurrent()) await invalidateActivity(recordId);
      if (!isCurrent()) return;
      if (checkingNotice) {
        setNoticeOpen(true);
        setNoticeError("无法检查最新公告内容，本次保存已取消。编辑内容已保留，请稍后重试。");
      } else if (writeConfirmed) {
        setOutcome("readbackFailed");
        toast.warning("活动可能已保存，请检查活动详情");
      } else if (isUncertainWrite(error)) {
        setOutcome("uncertain");
        toast.warning(`活动${action}结果待核实`);
      } else {
        toast.error(`活动${action}失败：${error instanceof Error ? error.message : "请稍后重试。"}`);
      }
    } finally {
      if (busy.current === attempt) {
        busy.current = null;
        if (scope.isCurrent()) setSavingScope(null);
      }
    }
  }

  function field(name: Field, type: "text" | "datetime-local" | "textarea" | readonly string[] = "text") {
    const disabled = saving || !!outcome;
    const common = { id: name, "aria-invalid": !!errors[name], disabled };
    return <Form.Item label={<>{["title", "act_category", "act_kind", "start_time", "end_time"].includes(name) && <span className="mr-1 text-[#ff4d4f]">*</span>}{labels[name]}</>} htmlFor={name} validateStatus={errors[name] ? "error" : undefined} help={errors[name]} className="!mb-2 min-w-0">
      {typeof type !== "string" ? <Select {...common} className="w-full" classNames={{ popup: { root: styles.listPopup } }} value={draft[name] || undefined} placeholder="请选择"
        options={[...(draft[name] && !type.includes(draft[name]) ? [{ value: draft[name], label: `${draft[name]}（历史值）`, disabled: true }] : []), ...type.map(value => ({ value, label: value }))]}
        onChange={value => change(name, value)} /> : type === "datetime-local" ? <DatePicker {...common} name={name} className="w-full" popupClassName="wish-box-datetime-popup" showTime={{ format: "HH:mm:ss" }} format="YYYY-MM-DD HH:mm:ss"
        value={draft[name] && dayjs(draft[name]).isValid() ? dayjs(draft[name]) : null}
        onChange={value => change(name, value ? value.format("YYYY-MM-DDTHH:mm:ss") : "")} /> : type === "textarea" ? <Input.TextArea {...common} name={name} rows={6} value={draft[name]} onChange={event => change(name, event.currentTarget.value)} /> :
        <Input {...common} name={name} value={draft[name]} onChange={event => change(name, event.currentTarget.value)} />}
    </Form.Item>;
  }

  return <ConfigProvider theme={{ components: { Select: { optionSelectedBg: "#EAF0FA", optionSelectedColor: "#365783", optionActiveBg: "#F0F3F8" } } }}><div className="mx-auto max-w-3xl space-y-6">
    <AdminPageHeader title={detail ? "编辑活动" : "新增活动"} description={detail?.title} />
    {outcome && <div role="alert" className="space-y-2 rounded-lg border border-[#cbd5e1] bg-[#edf2f8] p-4 text-[#263652]">
      <p className="font-semibold">{outcome === "readbackFailed" ? "活动可能已保存，请检查活动详情" : (recordId === undefined ? "活动创建结果待核实" : "活动修改结果待核实")}</p>
      <p>{outcome === "uncertain" ? "请求可能已经写入。请先核对活动记录，避免重复提交。" :
        outcome === "readbackMismatch" ? "回读结果与提交内容不一致，请返回详情核对。" : "请返回详情重新查看保存后的记录。"}</p>
      {recordId && <button type="button" className={secondary} onClick={leave}>返回详情</button>}
      <Link className={secondary} to={listPath}>返回历史活动</Link>
    </div>}
    <form ref={form} noValidate onSubmit={event => void submit(event)} className="space-y-5">
      <Form component={false} layout="vertical"><fieldset disabled={saving || !!outcome} className="min-w-0 space-y-5">
        <section aria-labelledby="form-basics" className="space-y-5 rounded-xl border border-[#dce3ed] bg-white p-4 sm:p-6">
          <div><h2 id="form-basics" className="text-lg font-semibold text-[#263652]">活动基础信息</h2><p className="mt-1 text-sm text-[#536781]">公告板和时光轴共用的活动信息</p></div>
          {field("title")}
          <div className="grid gap-4 sm:grid-cols-2">{field("act_category", activityCategories)}{field("act_kind", activityKinds)}</div>
          <p className="text-sm text-[#536781]">活动时间使用北京时间（UTC+8）。</p>
          <div className="grid gap-4 sm:grid-cols-2">{field("start_time", "datetime-local")}{field("end_time", "datetime-local")}</div>
          {field("location")}
          <div className="border-t border-[#dce3ed] pt-1" />
          {field("content", "textarea")}
          <section className="rounded-lg border border-[#dce3ed] bg-[#f8fafc] p-4">
            <button type="button" aria-expanded={contentPhotosOpen} aria-controls="activity-content-photos" onClick={() => setContentPhotosOpen(open => !open)} className="flex w-full items-center justify-between gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4168a1]">
              <span className="font-medium text-[#263652]">活动内容图片（{media.content_photo_list.length}张）</span>
              <span className="flex shrink-0 items-center gap-3"><span className="rounded-full bg-[#E9F0FA] px-2.5 py-1 text-xs font-medium text-[#385783]">可选配置</span><span aria-hidden="true" className="text-lg text-[#536781]">{contentPhotosOpen ? "⌃" : "⌄"}</span></span>
            </button>
            <p className="mt-2 text-sm text-[#536781]">当前前台页面设计暂未提供展示位置，上传的图片仅保存在后台，供后续功能使用。</p>
            <div id="activity-content-photos" hidden={!contentPhotosOpen} className="mt-4"><ActivityImages title="活动内容图片" photos={media.content_photo_list} isCurrent={scope.isCurrent} disabled={saving || !!outcome || uploads > 0} onUploading={delta => setUploads(value => value + delta)} onChange={photos => setMedia(current => ({ ...current, content_photo_list: photos }))} /></div>
          </section>
        </section>
        <section aria-labelledby="notice-heading" className="overflow-hidden rounded-xl border border-[#cbd8e8] bg-white">
          <button type="button" aria-expanded={noticeOpen} aria-controls="notice-panel" onClick={() => setNoticeOpen(open => !open)} className="flex w-full flex-wrap items-center justify-between gap-3 bg-[#f2f6fc] px-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4168a1] sm:px-6">
            <span><span id="notice-heading" className="block text-lg font-semibold text-[#263652]">公告板管理</span><span className="mt-1 block text-sm text-[#536781]">配置公告布局与子块</span></span>
            <span className="flex flex-wrap items-center gap-2 text-sm"><span className={`rounded-full px-3 py-1 ${notice.enabled ? "bg-[#E9F0FA] text-[#385783]" : "bg-[#eef1f5] text-[#64748b]"}`}>{notice.enabled ? "配置完成" : "未完成"}</span><span aria-hidden="true">{noticeOpen ? "⌃" : "⌄"}</span></span>
          </button>
          <div id="notice-panel" hidden={!noticeOpen} className="space-y-3 p-4 sm:p-6"><ActivityNotice validateBlocks={validateBlocks} value={notice} onChange={next => { setNotice(next); if (effectiveNoticeBlocks(next.blocks).every(block => noticeTitleLength(block.title ?? "") <= NOTICE_TITLE_MAX_CHARACTERS)) setNoticeError(error => error === `子块标题不能超过 ${NOTICE_TITLE_MAX_CHARACTERS} 个字符，请修改后再保存。` ? "" : error); }} disabled={saving || !!outcome} historicalLayoutInvalid={!!detail && detail.notice_layout_config !== null && !validLayout(detail.notice_layout_config)} />{noticeError && <p role="alert" className="text-sm text-red-600">{noticeError}</p>}</div>
        </section>
        <section aria-labelledby="timeline-heading" className="overflow-hidden rounded-xl border border-[#cbd8e8] bg-white">
          <button type="button" aria-expanded={timelineOpen} aria-controls="timeline-panel" onClick={() => setTimelineOpen(open => !open)} className="flex w-full flex-wrap items-center justify-between gap-3 bg-[#f2f6fc] px-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4168a1] sm:px-6">
            <span><span id="timeline-heading" className="block text-lg font-semibold text-[#263652]">时光轴管理</span><span className="mt-1 block text-sm text-[#536781]">管理前台展示与时光轴图片</span></span>
            <span className="flex flex-wrap items-center gap-2 text-sm"><span className={`rounded-full px-3 py-1 ${draft.timeline_enable ? "bg-[#D9F5E5] text-[#16834B]" : "bg-[#eef1f5] text-[#64748b]"}`}>{draft.timeline_enable ? "已开启" : "未开启"}</span><span aria-hidden="true">{timelineOpen ? "⌃" : "⌄"}</span></span>
          </button>
          <div id="timeline-panel" hidden={!timelineOpen} className="space-y-3 p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-3"><Switch aria-label="开启时光轴" checked={draft.timeline_enable} disabled={saving || !!outcome || uploads > 0} onChange={checked => setDraft(current => ({ ...current, timeline_enable: checked }))} /><span>开启时光轴</span></div>
            <div id="activity-cover-field" tabIndex={-1}><Form.Item validateStatus={coverError ? "error" : undefined} help={coverError || undefined} className="!mb-2 min-w-0"><ActivityImages title="时光轴卡片封面" required description="" countLabel="" photos={media.cover_img ? [media.cover_img] : []} cover isCurrent={scope.isCurrent} disabled={saving || !!outcome || uploads > 0} onUploading={delta => setUploads(value => value + delta)} onChange={photos => { const photo = photos[0]; setMedia(current => ({ ...current, cover_img: photo ?? null })); if (photo && !photo.localFile && !photo.uploadError && photo.img_key.trim() && photo.img_url.trim() && photo.thumbnail_url.trim()) setCoverError(""); }} /></Form.Item></div>
            <div><ActivityImages title="时光轴内容图片" required={draft.timeline_enable} countLabel={`（${media.timeline_photo_list.length} / 6）`} description="开启时需1～6张，关闭时可留空；支持调整顺序和显示位置。" photos={media.timeline_photo_list} isCurrent={scope.isCurrent} disabled={saving || !!outcome || uploads > 0} onUploading={delta => setUploads(value => value + delta)} onChange={photos => setMedia(current => ({ ...current, timeline_photo_list: photos }))} />{mediaError && <p role="alert" className="mt-2 text-sm font-normal leading-5 text-[#ff4d4f]">{mediaError}</p>}</div>
            <details className="rounded-lg border border-[#dce3ed] p-4"><summary className="cursor-pointer font-medium text-[#263652]">时光轴外部链接（选填）</summary><div className="mt-3">{field("timeline_link")}<p className="text-sm text-[#536781]">当前前台页面设计未包含此链接入口，填写内容仅保存在后台，供后续功能使用。</p></div></details>
          </div>
        </section>
      </fieldset></Form>
      <div className="flex flex-wrap items-center justify-end gap-3 rounded-xl border border-[#dce3ed] bg-white px-4 py-4 sm:px-6"><span className="mr-auto text-sm text-[#536781]">保存全部活动信息与业务配置</span>
        <Button disabled={saving} onClick={leave}>取消</Button>
        <Button htmlType="submit" type="primary" disabled={saving || !!outcome}>
          {saving ? "正在保存…" : detail ? "保存修改" : "创建活动"}
        </Button>
      </div>
    </form>
  </div></ConfigProvider>;
}
