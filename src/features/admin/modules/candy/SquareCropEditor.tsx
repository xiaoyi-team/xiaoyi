import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, Slider } from "antd";
import type { Cover } from "./service";

/** 前台展示框为固定正方形（前端常量），编辑器按比例预览即可。 */
const FRAME_RATIO = 1;
// 1× = cover 铺满方框；大于 1 放大裁切，小于 1 缩小并在框内留边。
const SCALE_MIN = 0.2;
const SCALE_MAX = 3;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

type Size = { width: number; height: number };
type Draft = { x: number; y: number; scale: number };
type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  posX: number;
  posY: number;
  scale: number;
  // 框尺寸 - 图片渲染尺寸：负值表示放大溢出（可裁切拖动），正值表示缩小留白（可在框内移动），0 表示该方向无移动空间。
  deltaX: number;
  deltaY: number;
  latestX: number;
  latestY: number;
};

/** 按框与图片的显示像素计算 cover 基础尺寸乘 scale 后的渲染尺寸，以及框与图的尺寸差。 */
function coverGeometry(frameW: number, frameH: number, imageW: number, imageH: number, scale: number) {
  const frameRatio = frameW / frameH;
  const imageRatio = imageW / imageH;
  let baseW: number;
  let baseH: number;
  if (imageRatio > frameRatio) {
    baseH = frameH;
    baseW = frameH * imageRatio;
  } else {
    baseW = frameW;
    baseH = frameW / imageRatio;
  }
  const renderW = baseW * scale;
  const renderH = baseH * scale;
  return {
    renderW,
    renderH,
    deltaX: frameW - renderW,
    deltaY: frameH - renderH,
  };
}

export function SquareCropEditor({ cover, onChange }: { cover: Cover; onChange: (cover: Cover) => void }) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [frame, setFrame] = useState<Size | null>(null);
  const [natural, setNatural] = useState<Size | null>(null);
  const [dragging, setDragging] = useState(false);
  const [failed, setFailed] = useState(false);
  // 拖拽过程中使用本地草稿实时跟手，松手时才一次性写回表单，避免受控回传延迟导致“拖不动”。
  const [draft, setDraft] = useState<Draft | null>(null);

  const savedX = clamp(cover.pos_x ?? 50, 0, 100);
  const savedY = clamp(cover.pos_y ?? 50, 0, 100);
  const savedScale = clamp(cover.scale ?? 1, SCALE_MIN, SCALE_MAX);
  const x = draft?.x ?? savedX;
  const y = draft?.y ?? savedY;
  const scale = draft?.scale ?? savedScale;

  // 实时测量预览框尺寸（仅用于渲染；拖拽换算时还会再读一次 getBoundingClientRect）。
  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      setFrame({ width: rect.width, height: rect.height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 滚轮缩放需要非 passive 监听才能阻止页面滚动；拖拽手势进行中不插入缩放。
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (dragRef.current) return;
      event.preventDefault();
      const next = Number(
        clamp(savedScale + (event.deltaY < 0 ? 0.1 : -0.1), SCALE_MIN, SCALE_MAX).toFixed(2),
      );
      onChange({ ...cover, pos_x: savedX, pos_y: savedY, scale: next });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [savedScale, savedX, savedY, cover, onChange]);

  function readMetrics(forScale: number) {
    const el = frameRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    // 事件触发时直接从 img 读取原始尺寸；读不到则按正方形兜底（绝大多数商品图为 1:1）。
    const imageW = imgRef.current?.naturalWidth || natural?.width || rect.width;
    const imageH = imgRef.current?.naturalHeight || natural?.height || rect.height;
    return { rect, ...coverGeometry(rect.width, rect.height, imageW, imageH, forScale) };
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const metrics = readMetrics(scale);
    if (!metrics) return;
    // 当前倍数下两个方向都恰好贴合、没有可移动空间时不进入拖拽；调整缩放后即可移动。
    if (Math.abs(metrics.deltaX) <= 0.5 && Math.abs(metrics.deltaY) <= 0.5) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // 个别指针类型捕获失败时不阻断拖拽状态建立。
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      posX: x,
      posY: y,
      scale,
      deltaX: metrics.deltaX,
      deltaY: metrics.deltaY,
      latestX: x,
      latestY: y,
    };
    setDraft({ x, y, scale });
    setDragging(true);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    let nextX = drag.posX;
    let nextY = drag.posY;
    // 位移 = 尺寸差 * 百分比；鼠标像素增量除以带符号尺寸差即可反算百分比，放大/缩小方向一致。
    if (Math.abs(drag.deltaX) > 0.5) {
      nextX = clamp(drag.posX + ((event.clientX - drag.startX) / drag.deltaX) * 100, 0, 100);
    }
    if (Math.abs(drag.deltaY) > 0.5) {
      nextY = clamp(drag.posY + ((event.clientY - drag.startY) / drag.deltaY) * 100, 0, 100);
    }
    drag.latestX = Math.round(nextX);
    drag.latestY = Math.round(nextY);
    setDraft({ x: drag.latestX, y: drag.latestY, scale: drag.scale });
  }

  function finishDrag(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    onChange({
      ...cover,
      pos_x: drag.latestX,
      pos_y: drag.latestY,
      scale: Number(drag.scale.toFixed(2)),
    });
    dragRef.current = null;
    setDraft(null);
    setDragging(false);
  }

  const geometry =
    frame && natural ? coverGeometry(frame.width, frame.height, natural.width, natural.height, scale) : null;
  const renderW = geometry?.renderW ?? 0;
  const renderH = geometry?.renderH ?? 0;
  const translateX = (geometry?.deltaX ?? 0) * (x / 100);
  const translateY = (geometry?.deltaY ?? 0) * (y / 100);
  const canDrag = Math.abs(geometry?.deltaX ?? 0) > 0.5 || Math.abs(geometry?.deltaY ?? 0) > 0.5;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        在图上按住拖动调整位置，滚轮或下方滑块控制缩放：大于 1× 放大填满（超出部分裁切），小于 1× 缩小并留出边距。
        若某一方向没有可移动空间，调整缩放后即可在该方向拖动。
      </p>
      <div
        ref={frameRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className={`relative mx-auto w-full max-w-[360px] touch-none select-none overflow-hidden rounded-lg bg-[#f1ece1] transition-shadow ${
          dragging
            ? "shadow-[0_0_0_2px_#b8860b] cursor-grabbing"
            : canDrag
              ? "cursor-grab"
              : "cursor-default"
        }`}
        style={{ aspectRatio: `${FRAME_RATIO}` }}
      >
        {!failed && (
          <img
            ref={imgRef}
            src={cover.img_url || cover.thumbnail_url}
            alt="封面裁剪预览"
            draggable={false}
            onLoad={(event) =>
              setNatural({
                width: event.currentTarget.naturalWidth,
                height: event.currentTarget.naturalHeight,
              })
            }
            onError={() => setFailed(true)}
            className="pointer-events-none absolute left-0 top-0 max-w-none select-none"
            style={
              renderW > 0
                ? {
                    width: `${renderW}px`,
                    height: `${renderH}px`,
                    transform: `translate3d(${translateX}px, ${translateY}px, 0)`,
                  }
                : { width: "100%", height: "100%", objectFit: "cover", objectPosition: "center" }
            }
          />
        )}
        {failed && (
          <p role="alert" className="absolute inset-0 flex items-center justify-center p-4 text-sm text-red-700">
            图片无法加载，请重新上传。
          </p>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="crop-x" className="text-sm">
            水平位置：{x}%
          </label>
          <Slider
            id="crop-x"
            aria-label="水平位置"
            min={0}
            max={100}
            value={x}
            onChange={(value) => onChange({ ...cover, pos_x: value })}
          />
        </div>
        <div>
          <label htmlFor="crop-y" className="text-sm">
            垂直位置：{y}%
          </label>
          <Slider
            id="crop-y"
            aria-label="垂直位置"
            min={0}
            max={100}
            value={y}
            onChange={(value) => onChange({ ...cover, pos_y: value })}
          />
        </div>
      </div>
      <div>
        <label htmlFor="crop-scale" className="text-sm">
          缩放：{scale.toFixed(2)}×（1× = 铺满方框，可缩小留边）
        </label>
        <Slider
          id="crop-scale"
          aria-label="缩放倍数"
          min={SCALE_MIN}
          max={SCALE_MAX}
          step={0.05}
          value={scale}
          onChange={(value) => onChange({ ...cover, scale: Number(value.toFixed(2)) })}
        />
      </div>
      <Button onClick={() => onChange({ ...cover, pos_x: 50, pos_y: 50, scale: 1 })}>
        恢复居中铺满
      </Button>
    </div>
  );
}
