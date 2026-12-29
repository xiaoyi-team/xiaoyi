import { useEffect, useState, type ReactNode } from 'react';
import { getCandyCanvas } from '../../lib/sceneCanvas';

interface ZoomViewportProps { children: ReactNode; }

export default function ZoomViewport({ children }: ZoomViewportProps) {
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight });
  useEffect(() => {
    const resize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  // Preserve the existing 1024px layout breakpoint and Figma canvas dimensions.
  const { width, height, scale } = getCandyCanvas(viewport.width, viewport.height);
  return <>
    <div className="grid h-dvh w-full place-items-center overflow-auto bg-[#050d0f]">
      <div className="relative" style={{ width: width * scale, height: height * scale }}>

        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
      </div>
    </div>
  </>;
}
