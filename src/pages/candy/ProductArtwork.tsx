import { type SyntheticEvent } from 'react';

interface ProductArtworkProps {
  src: string;
  alt?: string;
  /** 容器定位类名；应只约束宽度（含可选 top/left），高度由内部 aspect-square 决定 */
  boxClassName?: string;
  /** 圆形裁切：仅徽章类传 true */
  round?: boolean;
  /** cover 铺满裁切（默认）；contain 完整留边（色纸/立牌等竖长品类） */
  fit?: 'cover' | 'contain';
  /** 管理员调好的显示焦点（0-100），来自 cover_img.pos_x */
  posX?: number;
  /** 管理员调好的显示焦点（0-100），来自 cover_img.pos_y */
  posY?: number;
  /** 框内放大倍数，1 = 恰好铺满，来自 cover_img.scale */
  scale?: number;
  onError?: (e: SyntheticEvent<HTMLImageElement>) => void;
}

// 与后台 SquareCropEditor 的缩放范围保持一致：允许小于 1 缩小留边。
const SCALE_MIN = 0.2;
const SCALE_MAX = 3;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export default function ProductArtwork({
  src,
  alt = '',
  boxClassName,
  round = false,
  fit = 'cover',
  posX,
  posY,
  scale,
  onError,
}: ProductArtworkProps) {
  const hasPos = Number.isFinite(posX) && Number.isFinite(posY);
  const x = hasPos ? clamp(posX as number, 0, 100) : 50;
  const y = hasPos ? clamp(posY as number, 0, 100) : 50;
  const zoom = Number.isFinite(scale) ? clamp(scale as number, SCALE_MIN, SCALE_MAX) : 1;

  return (
    <div className={`relative flex items-center justify-center aspect-square overflow-hidden ${round ? 'rounded-full' : ''} ${boxClassName ?? ''}`}>
      <img
        key={src}
        src={src}
        alt={alt}
        onError={onError}
        draggable={false}
        className={`pointer-events-none absolute inset-0 size-full max-w-none select-none ${
          fit === 'cover' ? 'object-cover' : 'object-contain'
        }`}
        style={{
          // 浏览器原生对齐：默认 50% 50% 即居中；管理员调整的焦点直接映射。
          objectPosition: `${x}% ${y}%`,
          // 仅在管理员放大时缩放；transform-origin 与焦点保持一致，避免缩放后整体偏移。
          ...(zoom !== 1
            ? { transform: `scale(${zoom})`, transformOrigin: `${x}% ${y}%` }
            : null),
        }}
      />
    </div>
  );
}
