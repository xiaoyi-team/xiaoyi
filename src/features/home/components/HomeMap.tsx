import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { preload } from "react-dom";
import { Link } from "react-router-dom";
import { sceneBackgrounds } from "../../../lib/scene-backgrounds";
import { PC_SCENE_MEDIA } from "../../../lib/useSceneBackground";
import DesktopMapArtwork from "./DesktopMapArtwork";
import MobileMapArtwork from "./MobileMapArtwork";

const entries = [
  { name: "心愿盒", to: "/wish-box", x: 419, y: 181, width: 746, height: 577 },
  { name: "糖果屋", to: "/candy", x: 1027, y: 159, width: 431, height: 311 },
  { name: "杂草酒吧", to: "/bar", x: 204, y: 199, width: 287, height: 268 },
  { name: "萧逸家", to: "/xiaoyi", x: 86, y: 451, width: 295, height: 243 },
  { name: "加油站", to: "/pit-signal", x: 1127, y: 540, width: 324, height: 250 },
  { name: "海事高中", to: "/school-vote", x: 1356, y: 291, width: 547, height: 249 },
] as const;

const PRELOAD_INTENT_DELAY = 200;
type ScenePath = (typeof entries)[number]["to"];

export default function HomeMap({ mobile }: { mobile: boolean }) {
  const [active, setActive] = useState<string | null>(null);
  const preloadIntent = useRef<{ path: ScenePath; timeout: number } | null>(null);

  const cancelPreload = useCallback(() => {
    window.clearTimeout(preloadIntent.current?.timeout);
    preloadIntent.current = null;
  }, []);

  useEffect(() => cancelPreload, [cancelPreload, mobile]);

  function schedulePreload(path: ScenePath) {
    if (mobile || preloadIntent.current?.path === path) return;
    cancelPreload();
    const timeout = window.setTimeout(() => {
      if (window.matchMedia(PC_SCENE_MEDIA).matches) {
        preload(sceneBackgrounds[path], { as: "image", fetchPriority: "low" });
      }
    }, PRELOAD_INTENT_DELAY);
    preloadIntent.current = { path, timeout };
  }

  function cancelEntryPreload(path: ScenePath) {
    if (preloadIntent.current?.path === path) cancelPreload();
  }

  function activate(event: MouseEvent<HTMLAnchorElement>, name: string) {
    if (mobile && active !== name && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      setActive(name);
    }
  }

  return (
    <nav className="home-map" aria-label="首页主题入口" data-active={active ?? undefined}
      onPointerLeave={event => { if (event.pointerType === "mouse") setActive(null); }}>
      <div className="home-map__artwork" aria-hidden="true">
        {mobile ? <MobileMapArtwork /> : <DesktopMapArtwork />}
      </div>
      <button className="home-map__clear" type="button" tabIndex={-1}
        aria-label="恢复首页地图" onClick={() => setActive(null)} />
      {entries.map(entry => (
        <Link key={entry.name} to={entry.to} className="home-map__entry" aria-label={`进入${entry.name}`}
          style={{ left: `${entry.x / 1920 * 100}%`, top: `${entry.y / 1080 * 100}%`,
            width: `${entry.width / 1920 * 100}%`, height: `${entry.height / 1080 * 100}%` }}
          onPointerEnter={event => { if (event.pointerType === "mouse") setActive(entry.name); }}
          onPointerMove={event => { if (event.pointerType === "mouse") schedulePreload(entry.to); }}
          onPointerLeave={event => {
            if (event.pointerType !== "mouse") return;
            setActive(null);
            cancelEntryPreload(entry.to);
          }}
          onFocus={event => {
            if (!event.currentTarget.matches(":focus-visible")) return;
            setActive(entry.name);
            schedulePreload(entry.to);
          }}
          onBlur={() => {
            setActive(null);
            cancelEntryPreload(entry.to);
          }} onClick={event => activate(event, entry.name)} />
      ))}
    </nav>
  );
}
