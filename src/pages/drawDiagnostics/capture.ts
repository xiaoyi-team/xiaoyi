export const motionQuery = "(prefers-reduced-motion: reduce)"

export function environment() {
  const nav = navigator as Navigator & {
    deviceMemory?: number
    userAgentData?: { brands: unknown; platform: string }
  }
  return {
    userAgent: nav.userAgent, brands: nav.userAgentData?.brands ?? null,
    browser: nav.userAgent.match(/(?:Edg|OPR)\/[^ ]+/)?.[0] ??
      nav.userAgent.match(/(?:Chrome|CriOS|Firefox|FxiOS|Version)\/[^ ]+/)?.[0] ?? null,
    platform: nav.userAgentData?.platform ?? nav.platform,
    innerWidth, innerHeight, screen: { width: screen.width, height: screen.height },
    devicePixelRatio, reducedMotion: matchMedia(motionQuery).matches,
    visibilityState: document.visibilityState, hidden: document.hidden, hasFocus: document.hasFocus(),
    hardwareConcurrency: nav.hardwareConcurrency, deviceMemory: nav.deviceMemory ?? null,
    performanceEntries: window.PerformanceObserver?.supportedEntryTypes ?? [],
  }
}

const sceneSelector = ".draw-card-scene"
const imageRoles = ["envelope", "back", "paper img", "foreground"]
const targets = ["", "shade", "assembly", "card", "back-face", "front-face", "front-content", "foreground", "hint"]

function imageState(img: HTMLImageElement) {
  return {
    currentSrc: img.currentSrc, src: img.src, complete: img.complete,
    naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight,
  }
}

function styles(scene: Element) {
  return targets.map(role => {
    const node = role ? scene.querySelector(sceneSelector + "__" + role) : scene
    if (!node) return { role, missing: true }
    const css = getComputedStyle(node)
    const { opacity, visibility, display, transform, width, height, animationName,
      animationDuration, animationDelay, animationPlayState, animationFillMode, maskImage } = css
    return { role: role || "scene", opacity, visibility, display, transform, width, height,
      animationName, animationDuration, animationDelay, animationPlayState, animationFillMode,
      maskImage, enterOpacity: css.getPropertyValue("--draw-card-enter-opacity"),
      rect: node.getBoundingClientRect().toJSON() }
  })
}

function frameStats(frames: number[]) {
  const intervals = frames.slice(1).map((t, i) => t - frames[i]).sort((a,b) => a-b)
  const n = intervals.length
  const medianMs = n ? (intervals[Math.floor((n-1)/2)] + intervals[Math.floor(n/2)]) / 2 : null
  const above = (ms: number) => intervals.filter(value => value > ms).length
  return { callbacks: frames.length, medianMs, estimatedHz: medianMs ? 1000 / medianMs : null,
    maxMs: intervals.at(-1) ?? null, over50: above(50), over100: above(100), over500: above(500) }
}

export function capture(host: HTMLElement, runId: string, onSettled: () => void) {
  const start = performance.now()
  const now = () => performance.now() - start
  const initial = environment()
  const timeline: { ms: number; type: string; data: unknown }[] = []
  const log = (type: string, data: unknown = null) => timeline.push({ ms: now(), type, data })
  const frames: number[] = []
  const assemblyOpacity: number[] = []
  const ids = new Map<Animation, number>()
  const images = new Map<HTMLImageElement, string>()
  const controller = new AbortController()
  const options = { capture: true, signal: controller.signal }
  let scene: Element | null = null
  let mounted: number | null = null
  let settled: number | null = null
  let quoted = false
  let finishEnded = false
  let motionStarted = false

  function snapshot(reason: string) {
    if (!scene) return
    const animations = scene.getAnimations({ subtree: true }).map(animation => {
      if (!ids.has(animation)) ids.set(animation, ids.size + 1)
      const effect = animation.effect as KeyframeEffect | null
      const timing = effect?.getTiming()
      return {
        id: ids.get(animation), animationName: (animation as CSSAnimation).animationName,
        playState: animation.playState, currentTime: animation.currentTime, startTime: animation.startTime,
        playbackRate: animation.playbackRate, pending: animation.pending,
        animationDuration: timing?.duration, animationDelay: timing?.delay,
        target: effect?.target?.className, pseudoElement: effect?.pseudoElement ?? null,
        timing, computedTiming: effect?.getComputedTiming(),
      }
    })
    const computed = styles(scene)
    const opacity = computed.find(item => item.role === "assembly")?.opacity
    if (opacity && scene.hasAttribute("data-playing") && scene.closest("dialog")?.open) {
      assemblyOpacity.push(Number(opacity))
    }
    log("snapshot", { reason, animations, styles: computed,
      images: Array.from(images, ([img, role]) => ({ role, ...imageState(img) })) })
  }

  for (const type of ["animationstart", "animationend", "animationcancel", "animationiteration"]) {
    host.addEventListener(type, event => {
      if (!(event instanceof AnimationEvent) || !(event.target instanceof Element)) return
      const { animationName, elapsedTime, pseudoElement, timeStamp } = event
      log(type, { animationName, elapsedTime, pseudoElement, target: event.target.className,
        eventMs: timeStamp - start, stage: scene?.getAttribute("data-stage") })
      if (type === "animationstart" && animationName.startsWith("draw-card-motion")) motionStarted = true
      if (type === "animationend" && animationName === "draw-card-finish") finishEnded = true
    }, options)
  }
  for (const type of ["load", "error"]) {
    host.addEventListener(type, event => {
      const img = event.target
      if (img instanceof HTMLImageElement && images.has(img)) log(type, { role: images.get(img), ...imageState(img) })
    }, options)
  }
  for (const type of ["resize", "focus", "blur", "pageshow", "pagehide"]) {
    window.addEventListener(type, () => log(type, environment()), { signal: controller.signal })
  }
  document.addEventListener("visibilitychange", () => log("visibilitychange", environment()), options)
  matchMedia(motionQuery).addEventListener("change", () => log("motionChange", environment()), options)

  const attrs = ["open", "data-mobile", "data-playing", "data-stage", "data-paused", "data-settled"]
  function observe(records: MutationRecord[]) {
    if (!scene) {
      scene = host.querySelector(sceneSelector)
      if (!scene) return
      mounted = now()
      log("sceneMounted")
      for (const role of imageRoles) {
        const img = scene.querySelector<HTMLImageElement>(sceneSelector + "__" + role)
        if (img) {
          images.set(img, role)
          log("imageMounted", { role, ...imageState(img) })
        }
      }
      for (const name of attrs) {
        const node = name === "open" || name === "data-mobile" ? scene.closest("dialog") : scene
        const first = records.find(r => r.target === node && r.attributeName === name)
        const value = first ? first.oldValue : node?.getAttribute(name)
        log(name, { initial: true, value })
        if (name === "open" && value != null) log("dialogOpened")
      }
    }
    for (const [i, record] of records.entries()) {
      const name = record.attributeName
      const node = record.target
      if (!name || !(node instanceof Element)) continue
      const next = records.slice(i+1).find(r => r.target === node && r.attributeName === name)
      const value = next ? next.oldValue : node.getAttribute(name)
      log(name, { oldValue: record.oldValue, value })
      if (name === "open") log(value === null ? "dialogClosed" : "dialogOpened")
    }
    if (!scene.isConnected) {
      log("sceneUnmounted")
      return
    }
    if (!quoted && scene.querySelector(".draw-card-scene__quote")?.textContent) {
      quoted = true
      log("quoteInserted")
    }
    if (settled === null && scene.getAttribute("data-stage") === "settled") {
      settled = now()
      log("settled")
      snapshot("settled")
      onSettled()
    }
  }
  const observer = new MutationObserver(observe)
  observer.observe(host, { childList: true, subtree: true, characterData: true,
    attributeFilter: attrs, attributeOldValue: true })

  const entries: PerformanceEntry[] = []
  const perf = window.PerformanceObserver && new PerformanceObserver(list => entries.push(...list.getEntries()))
  for (const type of ["longtask", "long-animation-frame", "resource"]) {
    if (initial.performanceEntries.includes(type)) perf.observe({ type })
  }
  // Sample only once after a missed milestone, even after a long frame.
  const milestones = [0, 120, 330, 550, 850, 1250, 1600, 1720, 1810, 2050, 2300]
  let raf = 0
  function frame() {
    if (settled !== null) return
    const t = now()
    frames.push(t)
    if (scene && mounted !== null && scene.closest("dialog")?.open && t - mounted >= milestones[0]) {
      while (milestones.length && t - mounted >= milestones[0]) milestones.shift()
      snapshot("frame")
    }
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
  return () => {
    observe(observer.takeRecords())
    observer.disconnect()
    controller.abort()
    cancelAnimationFrame(raf)
    entries.push(...(perf?.takeRecords() ?? []))
    perf?.disconnect()
    const resources = Array.from(images, ([img, role]) => {
      const url = img.currentSrc || img.src
      const current = entries.filter(e => e.entryType === "resource" && e.name === url)
      const previous = performance.getEntriesByName(url, "resource").filter(e => e.startTime < start)
      return { role, ...imageState(img), current, previous: previous.at(-1) ?? null }
    })
    return { runId, sceneId: runId + "-scene", start, environment: initial, mounted, settled,
      elapsed: settled !== null && mounted !== null ? settled - mounted : null,
      quoted, motionStarted, finishEnded, assemblyOpacity, timeline, frames, stats: frameStats(frames), resources,
      longEntries: entries.filter(e => e.entryType !== "resource") }
  }
}

export type Report = ReturnType<ReturnType<typeof capture>>
