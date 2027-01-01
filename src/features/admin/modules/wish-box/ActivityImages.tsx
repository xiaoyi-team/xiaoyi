import { useRef, useState, type ChangeEvent } from "react";
import { Button, Image, Modal } from "antd";
import { toast } from "sonner";
import type { PhotoItem } from "./activityList.dto";
import { uploadActivityImage } from "./activityImageService";
import { ImageFocusEditor } from "./ImageFocusEditor";

export type DraftPhoto = PhotoItem & { localFile?: File; uploadError?: string };

const cardActionClass = "!h-8 !rounded-full !px-3 !text-xs !font-medium disabled:!border-0 disabled:!bg-[#EEF0F3] disabled:!text-[#9AA3AF] disabled:!opacity-100";
const neutralActionClass = `${cardActionClass} !border-0 !bg-[#E9F0FA] !text-[#385783] hover:!bg-[#d8e4f5]`;
const uploadActionClass = `${cardActionClass} !border-0 !bg-[#D9F5E5] !text-[#16834B] hover:!bg-[#bcebd0]`;
const removeActionClass = `${cardActionClass} !border-0 !bg-[#FDE2E2] !text-[#E5484D] hover:!bg-[#f8caca]`;

export function ActivityImages({ title, description, photos, onChange, isCurrent, disabled, cover = false, onUploading, countLabel, maxCount, required = false }: {
  description?: string;
  title: string; photos: DraftPhoto[]; onChange: (photos: DraftPhoto[]) => void; isCurrent: () => boolean;
  disabled: boolean; cover?: boolean; onUploading: (delta: number) => void; countLabel?: string; maxCount?: number; required?: boolean;
}) {
  const [editing, setEditing] = useState<{ index: number; photo: DraftPhoto } | null>(null);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);

  async function upload(index: number) {
    const item = photos[index];
    if (!item.localFile || inFlight.current) return;
    inFlight.current = true;
    setUploadingIndex(index);
    onUploading(1);
    try {
      const result = await uploadActivityImage(item.localFile, isCurrent);
      if (isCurrent()) onChange(photos.map((photo, i) => i === index ? { ...result, pos_x: item.pos_x ?? 50, pos_y: item.pos_y ?? 50 } : photo));
    } catch (error) {
      if (isCurrent()) onChange(photos.map((photo, i) => i === index ? { ...photo, uploadError: error instanceof Error ? error.message : "上传失败" } : photo));
    } finally {
      inFlight.current = false;
      if (isCurrent()) { setUploadingIndex(null); onUploading(-1); }
    }
  }
  function select(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (maxCount !== undefined && files.length > maxCount - photos.length) {
      toast.error(`${title}最多 ${maxCount} 张，本次未添加图片。`);
      return;
    }
    const additions = files.map(file => {
      const url = URL.createObjectURL(file);
      return { img_key: url, img_url: url, thumbnail_url: url, localFile: file, pos_x: 50, pos_y: 50 };
    });
    onChange(cover ? additions.slice(0, 1) : [...photos, ...additions]);
  }
  function move(index: number, delta: number) {
    const next = [...photos];
    const other = index + delta;
    [next[index], next[other]] = [next[other], next[index]];
    onChange(next);
  }
  const locked = disabled || uploadingIndex !== null;
  const selectionDisabled = locked || (!cover && photos.length >= (maxCount ?? 6));
  return <section className="relative min-w-0 space-y-3 rounded-lg border border-[#dce3ed] p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="font-medium text-[#263652]">{required && <><span className="mr-1 text-[#ff4d4f]">*</span></>}{title}{countLabel ?? `（${photos.length}张）`}</h3>
        {(description ?? (cover ? "封面展示比例 322:153" : "按选择顺序追加，可调整顺序和显示位置。")) && <p className="mt-1 whitespace-pre-line text-xs text-[#536781]">{description ?? (cover ? "封面展示比例 322:153" : "按选择顺序追加，可调整顺序和显示位置。")}</p>}</div>
      <Button disabled={selectionDisabled} onClick={() => input.current?.click()}>{cover && photos.length ? "替换封面图片" : cover ? "选择封面图片" : "追加图片"}</Button>
      <input ref={input} type="file" accept="image/*" multiple={!cover} disabled={selectionDisabled} className="sr-only" aria-label={`选择${title}`} onChange={select} />
    </div>
    {!photos.length && <p className="rounded-md bg-[#f5f7fa] px-4 py-5 text-sm text-[#536781]">尚未选择{title}。</p>}
    <ul className={cover ? "max-w-lg" : "grid gap-3 sm:grid-cols-2"}>{photos.map((photo, index) => <li key={`${photo.img_key}-${index}`} className="min-w-0 rounded-lg border border-[#dce3ed] bg-[#f8fafc] p-3">
      <div className="mb-2 flex min-w-0 items-center justify-between gap-3">
        <p className="min-w-0 truncate text-sm font-medium text-[#263652]">{cover ? "封面展示效果" : `${title} ${index + 1}`}</p>
        <span role="status" className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${uploadingIndex === index ? "bg-[#E0F0FF] text-[#1769AA]" : photo.localFile ? "bg-[#FCE4D6] text-[#C45A20]" : "bg-[#D9F5E5] text-[#16834B]"}`}>
          {uploadingIndex === index ? "上传中" : photo.localFile ? "待上传" : "已上传"}
        </span>
      </div>
      <div className="overflow-hidden rounded-md bg-[#edf2f8]" style={{ aspectRatio: cover ? "322 / 153" : "69 / 43" }}>
        <Image src={photo.thumbnail_url || photo.img_url} preview={{ src: photo.img_url || photo.thumbnail_url }} alt={`${title} ${index + 1}`} width="100%" height="100%"
          className="!h-full !w-full object-cover" style={{ objectPosition: `${photo.pos_x ?? 50}% ${photo.pos_y ?? 50}%` }} />
      </div>
      {photo.uploadError && uploadingIndex !== index && <p role="alert" className="mt-2 break-words text-sm text-[#b42318]">上传失败：{photo.uploadError}</p>}
      <div className="mt-3 flex flex-wrap gap-2">{photo.localFile && <Button size="small" disabled={locked} loading={uploadingIndex === index} onClick={() => void upload(index)} className={uploadActionClass}>{photo.uploadError ? "重试上传" : "上传"}</Button>}<Button size="small" disabled={locked} aria-label={`调整${title}${index + 1}显示位置`} onClick={() => setEditing({ index, photo })} className={neutralActionClass}>调整显示位置</Button>
        {!cover && <><Button size="small" disabled={locked || index === 0} aria-label={`前移${title}${index + 1}`} onClick={() => move(index, -1)} className={neutralActionClass}>前移</Button><Button size="small" disabled={locked || index === photos.length - 1} aria-label={`后移${title}${index + 1}`} onClick={() => move(index, 1)} className={neutralActionClass}>后移</Button></>}
        <Button size="small" disabled={locked} aria-label={`移除${title}${index + 1}`} onClick={() => onChange(photos.filter((_, i) => i !== index))} className={removeActionClass}>移除</Button></div>
    </li>)}</ul>
    <Modal title={`调整${title}显示位置`} open={editing !== null} onCancel={() => setEditing(null)}
      onOk={() => { if (editing) onChange(photos.map((item, index) => index === editing.index ? editing.photo : item)); setEditing(null); }}
      okText="确定" cancelText="取消" destroyOnHidden>
      {editing && <ImageFocusEditor photo={editing.photo} cover={cover} onChange={photo => setEditing({ ...editing, photo })} />}
    </Modal>
  </section>;
}
