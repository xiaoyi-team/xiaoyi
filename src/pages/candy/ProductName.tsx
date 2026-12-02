import { useLayoutEffect, useRef } from 'react';

export default function ProductName({ name, mobile = false }: { name: string; mobile?: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    let disposed = false;
    const fit = () => {
      if (disposed) return;
      const max = mobile ? 13.708 : 35.828;
      const height = mobile ? 19.801 : 51.751;
      element.style.fontSize = `${max}px`;
      element.style.lineHeight = mobile ? '1.15' : `${height}px`;
      let low = 1, high = max;
      for (let i = 0; i < 12; i++) {
        const size = (low + high) / 2;
        element.style.fontSize = `${size}px`;
        const limit = mobile ? Math.min(height, size * 1.15 * 2) : height;
        if (element.scrollWidth > element.clientWidth || element.scrollHeight > limit + 1) high = size;
        else low = size;
      }
      element.style.fontSize = `${low}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    void document.fonts.ready.then(fit);
    return () => { disposed = true; observer.disconnect(); };
  }, [name, mobile]);
  return <p ref={ref} title={name} style={{ width: '100%', maxHeight: mobile ? 19.801 : 51.751, overflow: 'hidden', whiteSpace: mobile ? 'normal' : 'nowrap', overflowWrap: mobile ? 'anywhere' : undefined, lineHeight: mobile ? '1.15' : '51.751px' }}>{name}</p>;
}
