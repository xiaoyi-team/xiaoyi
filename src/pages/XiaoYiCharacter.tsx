import { getApiBaseUrl } from '../api/client';
import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { SpinePlayer } from "@esotericsoftware/spine-player";
import "@esotericsoftware/spine-player/dist/spine-player.css";
import {
  birthdayAnimation,
  randomAnimations,
  shouldPlayBirthdayAnimation,
} from "./xiaoYiCharacterActions";

import { landingPosition } from "./xiaoYiSceneGeometry";
import { longDialogueSample } from "./characterDialoguePresentation";
import CharacterDialogue from "./CharacterDialogue";

const assetRoot = `${import.meta.env.BASE_URL}spine/xiaoyi`;
const idleAnimation = "idle";
const dragAnimation = "idle_linqi";
const dragThreshold = 8;
const longPressDelay = 280;
const upperBodyRatio = 0.48;
// Ground depth is expressed in scene coordinates; both responsive layouts share it.
const feetOrigin = 0.90;
const characterHeight = 0.66;
const positionStorageKey = "xiaoyi-character-position-v1";

function readSavedPosition(): { x: number; y: number } {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(positionStorageKey) ?? "null");
    if (saved && typeof saved === "object" && "x" in saved && "y" in saved
      && typeof saved.x === "number" && typeof saved.y === "number"
      && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
      // Revalidate old saved positions against the exposed floor regions.
      return landingPosition({
        x: saved.x,
        y: saved.y,
      });
    }
  } catch {
    // Storage may be unavailable; dragging still works for the current visit.
  }
  return landingPosition({ x: 0, y: 0 });
}

type DragGesture = {
  pointerId: number;
  x: number;
  y: number;
  eligible: boolean;
  moved: boolean;
  active: boolean;
  latestX: number;
  latestY: number;
  origin: { x: number; y: number };
  width: number;
  height: number;
  limits: { left: number; right: number; top: number; bottom: number };
};

export default function XiaoYiCharacter({ onReady }: { onReady: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<SpinePlayer | null>(null);
  const playingRef = useRef(false);
  const hasInteractedRef = useRef(false);
  const gestureRef = useRef<DragGesture | null>(null);
  const suppressClickRef = useRef(false);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Fractions of the character frame keep the same scene position at any size.
  const showcase = window.location.pathname === '/xiaoyi-showcase';
  const [position, setPosition] = useState(readSavedPosition);
  const positionRef = useRef(position);
  const landingFrame = useRef<number | null>(null);
  useEffect(() => () => { if (landingFrame.current !== null) cancelAnimationFrame(landingFrame.current); }, []);
  function animateLanding(target: { x: number; y: number }) {
    if (landingFrame.current !== null) cancelAnimationFrame(landingFrame.current);
    const start = { ...positionRef.current };
    const started = performance.now();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = (now: number) => {
      const t = reduced ? 1 : Math.min(1, (now - started) / 380);
      const progress = t * t;
      const next = { x: start.x + (target.x-start.x)*progress, y: start.y + (target.y-start.y)*progress };
      positionRef.current = next;
      setPosition(next);
      landingFrame.current = t < 1 ? requestAnimationFrame(tick) : null;
    };
    landingFrame.current = requestAnimationFrame(tick);
  }
  const [headOrigin,setHeadOrigin] = useState(.31);
  const headSample = useRef<HTMLCanvasElement | null>(null);
  const measureHead = useCallback(() => {
    const canvas = playerRef.current?.canvas;
    const scene = containerRef.current?.closest('.xiao-yi-page__scene');
    if (!canvas || !scene || !canvas.width || !canvas.height) return;
    const sample = headSample.current ?? document.createElement('canvas');
    if (!headSample.current) { sample.width = 96; sample.height = 192; headSample.current = sample; }
    const context = sample.getContext('2d', { willReadFrequently: true });
    if (!context) return;
    try {
      context.clearRect(0,0,sample.width,sample.height);
      context.drawImage(canvas,0,0,sample.width,sample.height);
      const pixels = context.getImageData(0,0,sample.width,sample.height).data;
      for (let row=0; row<sample.height; row++) {
        let opaque = 0;
        for (let col=0; col<sample.width; col++) if (pixels[(row*sample.width+col)*4+3]>25) opaque++;
        if (opaque < 2) continue;
        const sceneRect = scene.getBoundingClientRect(), canvasRect = canvas.getBoundingClientRect();
        if (!sceneRect.height) return;
        const origin = (canvasRect.top + row/sample.height*canvasRect.height-sceneRect.top)/sceneRect.height
          - positionRef.current.y*characterHeight;
        setHeadOrigin(previous => Math.abs(previous-origin) < .001 ? previous : origin);
        return;
      }
    } catch { /* Keep the last calibrated head position if the canvas is temporarily unavailable. */ }
  }, []);
  const footOriginRef = useRef(feetOrigin);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);

  function hitCharacter(clientX: number, clientY: number, upperBodyOnly = false) {
    const player = playerRef.current;
    const canvas = player?.canvas;
    const gl = player?.context?.gl;
    if (!canvas || !gl || gl.isContextLost()) return false;

    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return false;
    const x = Math.floor((clientX - bounds.left) * canvas.width / bounds.width);
    const y = canvas.height - 1
      - Math.floor((clientY - bounds.top) * canvas.height / bounds.height);
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return false;

    // Sample the visible animation, excluding transparent atlas padding.
    const pixel = new Uint8Array(4);
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    if (pixel[3] <= 25) return false;
    if (!upperBodyOnly) return true;

    // Measure the rendered silhouette, so padding and responsive scaling do not
    // shift the chest cutoff. WebGL rows run from the feet toward the head.
    const pixels = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    let bottom = canvas.height;
    let top = -1;
    for (let row = 0; row < canvas.height; row++) {
      for (let column = 0; column < canvas.width; column++) {
        if (pixels[(row * canvas.width + column) * 4 + 3] > 25) {
          bottom = Math.min(bottom, row);
          top = row;
          break;
        }
      }
    }
    return top >= bottom && y >= top - (top - bottom) * upperBodyRatio;
  }

  const [dialogue, setDialogue] = useState(() => !showcase && new URLSearchParams(window.location.search).get('dialogue-preview') === '1' ? longDialogueSample : '');
  const [dialogueVersion,setDialogueVersion] = useState(0);
  const [dialogueLoading,setDialogueLoading] = useState(false);
  const dialogueRequest = useRef<AbortController | null>(null);
  useEffect(() => () => dialogueRequest.current?.abort(), []);
  async function loadDialogue() {
    measureHead();
    dialogueRequest.current?.abort();
    const controller = new AbortController();
    dialogueRequest.current = controller;
    setDialogue('');
    setDialogueVersion(n=>n+1);
    setDialogueLoading(true);
    const timeout = setTimeout(() => controller.abort('timeout'), 10000);
    try {
      const response = await fetch(`${getApiBaseUrl()}/api/v1/character-dialogues/random`, {
        method: 'GET', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      });
      if (dialogueRequest.current !== controller) return;
      if (response.status === 404) { setDialogue('当前没有可用的人物台词'); return; }
      if (!response.ok) throw new Error('服务暂时不可用');
      const value: unknown = await response.json();
      if (!value || typeof value !== 'object' || !('content' in value)
        || typeof value.content !== 'string' || !value.content.trim()) throw new Error('台词格式无效');
      if (!controller.signal.aborted && dialogueRequest.current === controller) setDialogue(value.content);
    } catch {
      if (dialogueRequest.current === controller) setDialogue('暂时无法加载台词，请再点击人物重试');
    } finally { clearTimeout(timeout); if (dialogueRequest.current === controller) setDialogueLoading(false); }
  }

  const nextInteraction = useRef<'dialogue' | 'action'>('dialogue');
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (suppressClickRef.current && event.detail !== 0) {
      suppressClickRef.current = false;
      return;
    }
    if (event.detail === 0 || hitCharacter(event.clientX, event.clientY)) {
      if (playingRef.current || dialogueLoading) return;
      if (nextInteraction.current === 'dialogue') {
        nextInteraction.current = 'action';
        void loadDialogue();
      } else if (interact()) {
        nextInteraction.current = 'dialogue';
        setDialogue('');
      }
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || gestureRef.current) return;
    if (landingFrame.current !== null) { cancelAnimationFrame(landingFrame.current); landingFrame.current = null; }
    suppressClickRef.current = false;
    const button = event.currentTarget;
    const bounds = button.getBoundingClientRect();
    const sceneBounds = button.closest('.xiao-yi-page__scene')?.getBoundingClientRect();
    if (!sceneBounds || !bounds.width || !bounds.height) return;
    const gesture: DragGesture = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      eligible: !playingRef.current && hitCharacter(event.clientX, event.clientY, true),
      moved: false,
      active: false,
      latestX: event.clientX,
      latestY: event.clientY,
      origin: { ...positionRef.current },
      width: bounds.width,
      height: bounds.height,
      limits: {
        left: sceneBounds.left - bounds.left - bounds.width * 0.30,
        right: sceneBounds.right - bounds.right + bounds.width * 0.30,
        top: sceneBounds.top - bounds.top,
        // Transparent canvas padding may extend beyond the scene while feet remain visible.
        bottom: sceneBounds.bottom - bounds.bottom + bounds.height * 0.10,
      },
    };
    gestureRef.current = gesture;
    button.setPointerCapture(event.pointerId);
    if (gesture.eligible) {
      holdTimerRef.current = setTimeout(() => {
        holdTimerRef.current = null;
        if (gestureRef.current !== gesture) return;
        gesture.active = true;
        suppressClickRef.current = true;
        playingRef.current = true;
        const player = playerRef.current;
        if (player?.skeleton?.data.findAnimation(dragAnimation)) {
          player.animationState?.setAnimation(0, dragAnimation, true);
          player.play();
        }
        setDragging(true);
        moveCharacter(gesture);
      }, longPressDelay);
    }
  }

  function moveCharacter(gesture: DragGesture) {
    const dx = Math.max(gesture.limits.left, Math.min(gesture.limits.right, gesture.latestX - gesture.x));
    const dy = Math.max(gesture.limits.top, Math.min(gesture.limits.bottom, gesture.latestY - gesture.y));
    const next = {
      x: gesture.origin.x + dx / gesture.width,
      y: gesture.origin.y + dy / gesture.height,
    };
    positionRef.current = next;
    setPosition(next);
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    gesture.latestX = event.clientX;
    gesture.latestY = event.clientY;
    if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) >= dragThreshold) {
      gesture.moved = true;
      suppressClickRef.current = true;
    }
    if (gesture.active) moveCharacter(gesture);
  }

  function handlePointerEnd(event: PointerEvent<HTMLButtonElement>) {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    gestureRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (gesture.active) {
      // Use the actual sole position to find the nearest exposed floor.
      const grounded = landingPosition(positionRef.current, footOriginRef.current);
      animateLanding(grounded);
      try {
        localStorage.setItem(positionStorageKey, JSON.stringify({ ...grounded, y: (footOriginRef.current + grounded.y * characterHeight - feetOrigin) / characterHeight }));
      } catch {
        // Do not interrupt interaction when browser storage is blocked or full.
      }
      playingRef.current = false;
      playerRef.current?.animationState?.setAnimation(0, idleAnimation, true);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) playerRef.current?.pause();
    }
    setDragging(false);
  }

  function interact() {
    const player = playerRef.current;
    const skeleton = player?.skeleton;
    if (!player || !skeleton || !player.animationState || playingRef.current) return false;

    const birthday = !hasInteractedRef.current && shouldPlayBirthdayAnimation()
      && skeleton.data.findAnimation(birthdayAnimation) !== null;
    const pool = randomAnimations.filter(name => skeleton.data.findAnimation(name));
    const name = birthday ? birthdayAnimation : pool[Math.floor(Math.random() * pool.length)];
    if (!name) return false;

    playingRef.current = true;
    // SpinePlayer.setAnimation also resamples the skeleton and reframes the
    // camera. Change only the track so every action keeps the idle framing.
    const entry = player.animationState.setAnimation(0, name, false);
    hasInteractedRef.current = true;
    entry.listener = {
      complete() {
        playingRef.current = false;
        player.animationState?.setAnimation(0, idleAnimation, true);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) player.pause();
      },
    };
    player.play();
    return true;
  }

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.hidden = false;

    let player: SpinePlayer;
    let calibrationTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      player = new SpinePlayer(container, {
        skeleton: `${assetRoot}/xiaoyi.skel`,
        atlas: `${assetRoot}/xiaoyi.atlas`,
        alpha: true,
        premultipliedAlpha: false,
        backgroundColor: "#00000000",
        preserveDrawingBuffer: true,
        showControls: false,
        showLoading: false,
        interactive: false,
        success(loadedPlayer) {
          playerRef.current = loadedPlayer;
          setReady(true);
          onReady();
          const animations = loadedPlayer.skeleton?.data.animations ?? [];
          const idle = animations.find(animation => animation.name === idleAnimation)
            ?? animations.find(animation => animation.name.startsWith("idle"));
          if (idle) loadedPlayer.setAnimation(idle.name, true);
          // Read the actual opaque sole row; the Spine canvas includes transparent padding.
          calibrationTimer = setTimeout(() => {
            const canvas = loadedPlayer.canvas;
            const gl = loadedPlayer.context?.gl;
            if (!canvas || !gl || gl.isContextLost() || gestureRef.current) return;
            const pixels = new Uint8Array(canvas.width * canvas.height * 4);
            gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            let soleRow = -1;
            for (let row = 0; row < canvas.height && soleRow < 0; row++) {
              for (let col = 0; col < canvas.width; col++) {
                if (pixels[(row * canvas.width + col) * 4 + 3] > 25) { soleRow = row; break; }
              }
            }
            if (soleRow < 0) return;
            let headRow = canvas.height - 1;
            outer: for (; headRow >= soleRow; headRow--) {
              for (let col=0; col<canvas.width; col++) {
                if (pixels[(headRow*canvas.width+col)*4+3]>25) break outer;
              }
            }
            setHeadOrigin(.31+characterHeight*(1-(headRow+1)/canvas.height));
            const measured = 0.31 + characterHeight * (1 - (soleRow + 1) / canvas.height);
            const desiredFeet = footOriginRef.current + positionRef.current.y * characterHeight;
            const next = { ...positionRef.current, y: (desiredFeet - measured) / characterHeight };
            footOriginRef.current = measured;
            positionRef.current = next;
            setPosition(next);
          }, 250);

          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            loadedPlayer.pause();
          }
        },
        error(_player, message) {
          playerRef.current = null;
          setReady(false);
          container.hidden = true;
          console.warn("萧逸人物动画加载失败", message);
        },
      });
    } catch (error) {
      container.hidden = true;
      console.warn("萧逸人物动画初始化失败", error);
      return;
    }

    return () => {
      playerRef.current = null;
      playingRef.current = false;
      gestureRef.current = null;
      if (holdTimerRef.current !== null) clearTimeout(holdTimerRef.current);
      clearTimeout(calibrationTimer);
      player.dispose();
    };
  }, [onReady]);

  return (
    <>
    <button type="button" className="xiao-yi-page__character" aria-label="与萧逸互动"
      disabled={!ready} onClick={handleClick}
      data-dragging={dragging || undefined}
      style={{ transform: `translate(${position.x * 100}%, ${position.y * 100}%)` }}
      onContextMenu={event => event.preventDefault()}
      onPointerDown={handlePointerDown} onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd} onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}>
      <div ref={containerRef} className="xiao-yi-page__character-player" />

    </button>
    <CharacterDialogue content={dialogue} version={dialogueVersion} loading={dialogueLoading} ready={ready}
      onSample={()=>{
        measureHead();
        dialogueRequest.current?.abort();
        dialogueRequest.current = null;
        setDialogueLoading(false);
        setDialogue(longDialogueSample);
        setDialogueVersion(n=>n+1);
      }} onRequest={()=>void loadDialogue()} x={76+position.x*26} y={headOrigin*100+position.y*66-.2} />
    </>
  );
}
