import { useRef, useState, type PointerEvent } from "react";
import { Button, Slider } from "antd";
import type { PhotoItem } from "./activityList.dto";

type Drag = { id: number; x: number; y: number; posX: number; posY: number; overflowX: number; overflowY: number };
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

export function ImageFocusEditor({ photo, onChange, cover = false }: { photo: PhotoItem; onChange: (photo: PhotoItem) => void; cover?: boolean }) {
  const drag = useRef<Drag | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const x = photo.pos_x ?? 50;
  const y = photo.pos_y ?? 50;

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!size || !event.isPrimary || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = Math.max(rect.width / size.width, rect.height / size.height);
    const overflowX = Math.max(0, size.width * scale - rect.width);
    const overflowY = Math.max(0, size.height * scale - rect.height);
    if (overflowX <= 0.5 && overflowY <= 0.5) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, posX: x, posY: y, overflowX, overflowY };
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    onChange({ ...photo,
      ...(active.overflowX > 0.5 ? { pos_x: clamp(active.posX - (event.clientX - active.x) / active.overflowX * 100) } : {}),
      ...(active.overflowY > 0.5 ? { pos_y: clamp(active.posY - (event.clientY - active.y) / active.overflowY * 100) } : {}),
    });
  }
  return <div className="space-y-4">
    <p className="text-sm text-[#536781]">拖动图片调整显示区域，也可用滑块或方向键微调。</p>
    <div onPointerDown={start} onPointerMove={move} onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}
      className="relative w-full touch-none select-none overflow-hidden rounded-lg bg-[#edf2f8]" style={{ aspectRatio: cover ? "322 / 151" : "69 / 43", cursor: size ? "grab" : undefined }}>
      {!failed && <img src={photo.img_url || photo.thumbnail_url} alt="图片显示位置预览" draggable={false}
        onLoad={event => setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
        onError={() => setFailed(true)} className="pointer-events-none h-full w-full object-cover" style={{ objectPosition: `${x}% ${y}%` }} />}
      {failed && <p role="alert" className="absolute inset-0 flex items-center justify-center p-4 text-sm text-red-700">图片无法加载，请取消后重试。</p>}
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <div><label htmlFor="focus-x" className="text-sm">水平位置：{x}%</label><Slider id="focus-x" aria-label="水平位置" min={0} max={100} value={x} onChange={value => onChange({ ...photo, pos_x: value })} /></div>
      <div><label htmlFor="focus-y" className="text-sm">垂直位置：{y}%</label><Slider id="focus-y" aria-label="垂直位置" min={0} max={100} value={y} onChange={value => onChange({ ...photo, pos_y: value })} /></div>
    </div>
    <Button onClick={() => onChange({ ...photo, pos_x: 50, pos_y: 50 })}>恢复居中</Button>
  </div>;
}
