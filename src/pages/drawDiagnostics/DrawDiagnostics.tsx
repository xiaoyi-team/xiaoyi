import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import DrawCardOverlay from "../../features/xiaoYiSignIn/DrawCardOverlay"
import { desktopCanvas, fitScene, touchCanvas } from "../../lib/sceneCanvas"
import { capture, environment, type Report } from "./capture"

const result = {
  msg: "本地测试", sign_date: "2026-09-11", total_days: 1, continue_days: 1,
  biz_code: null, quote_status: "ready" as const,
  quote: { id: 1, quote_date: "2026-09-11", content: "今天的风很好，一起去兜风吧。" },
}

function summary(report: Report) {
  const { stats, elapsed, environment: env } = report
  return [
    report.runId, env.browser, env.innerWidth + "×" + env.innerHeight,
    env.reducedMotion ? "减少动态效果开启" : "减少动态效果关闭",
    elapsed === null ? "未进入最终态" : "挂载至最终态 " + elapsed.toFixed(1) + " ms",
    report.motionStarted ? "主体已启动" : "未捕获主体启动",
    report.finishEnded ? "提示动画已结束" : "未捕获提示结束",
    report.quoted ? "寄语已插入" : "未检测到寄语",
    report.assemblyOpacity.length ? "信封透明度采样范围 " + Math.min(...report.assemblyOpacity).toFixed(2) + "–" + Math.max(...report.assemblyOpacity).toFixed(2) : "无播放期透明度样本",
    stats.callbacks + " 次帧回调", "最大间隔 " + (stats.maxMs?.toFixed(1) ?? "—") + " ms",
    "超过 100 ms 共 " + stats.over100 + " 次",
  ].join(" · ")
}

function download(runs: Report[]) {
  const json = JSON.stringify({ timeOrigin: performance.timeOrigin,
    clock: "timeline.ms and frames are relative to run.start (performance.now, ms). Native timing entries retain document timestamps.",
    runs }, null, 2)
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }))
  const link = document.createElement("a")
  link.href = url
  link.download = "draw-baseline-" + Date.now() + ".json"
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function DrawDiagnostics() {
  const host = useRef<HTMLDivElement>(null)
  const stop = useRef<(() => Report) | null>(null)
  const timer = useRef(0)
  const remaining = useRef(0)
  const sequence = useRef(0)
  const [active, setActive] = useState<string | null>(null)
  const [runs, setRuns] = useState<Report[]>([])
  const [message, setMessage] = useState("")
  const [env, setEnv] = useState(environment)
  const [size, setSize] = useState({ width: innerWidth, height: innerHeight })
  const { width, height } = size
  const scale = fitScene(width, height, desktopCanvas)
  const w = desktopCanvas.width * scale
  const h = desktopCanvas.height * scale

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => {
      setSize({ width: contentRect.width, height: contentRect.height })
      setEnv(environment())
    })
    observer.observe(host.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => () => {
    clearTimeout(timer.current)
    stop.current?.()
    stop.current = null
  }, [])

  function close(remaining: number) {
    if (!stop.current) return
    clearTimeout(timer.current)
    flushSync(() => setActive(null))
    const report = stop.current()
    stop.current = null
    setRuns(old => [...old, report])
    if (remaining > 0 && report.settled !== null) {
      start(remaining)
    } else {
      setMessage(report.settled === null ? "本次提前停止，已保留采集记录。" : "测试完成，请核对实际看到的画面并导出日志。")
    }
  }

  function start(count: number) {
    if (stop.current || !host.current) return
    const id = "run-" + (++sequence.current)
    remaining.current = count - 1
    setMessage("")
    stop.current = capture(host.current, id, () => {
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => close(count - 1), 900)
    })
    // End only the diagnostic session if the production dialog never settles.
    timer.current = window.setTimeout(() => close(0), 30000)
    setActive(id)
  }

  const text = runs.map(summary).join("\n")
  const button = "min-h-11 rounded-lg border border-slate-300 px-4 py-2 font-semibold hover:border-slate-600 disabled:opacity-40 cursor-pointer"
  return (
    <main className="fixed inset-0 overflow-auto bg-[#f6f5f0] text-[#172746]">
      <section hidden={!!active} className="mx-auto max-w-3xl px-5 py-10 sm:py-16">
        <header className="border-t-4 border-[#172746] pt-6">
          <p className="text-sm tracking-widest text-[#81582b]">萧逸家 · 本地基线测试</p>
          <h1 className="my-3 text-3xl font-bold">抽卡动画诊断</h1>
          <p className="text-sm leading-7">请保持页面在前台，观察卡片是否抽出、翻转。寄语出现后会自动收起。若 30 秒仍未完成，会停止采集并保留记录。测试不签到，日志仅保留在本页，刷新前请导出。</p>
        </header>
        <div className="my-6 flex flex-wrap gap-3">
          <button className={button + " bg-[#172746] text-white"} onClick={() => start(1)}>{runs.length ? "再次播放" : "开始测试"}</button>
          <button className={button} onClick={() => start(3)}>运行三次连续测试</button>
        </div>
        <details className="border-y border-slate-300 py-4" onToggle={event => {
          if (event.currentTarget.open) setEnv(environment())
        }}>
          <summary className="cursor-pointer font-bold">查看环境信息</summary>
          <pre className="mt-3 text-xs whitespace-pre-wrap break-all">{JSON.stringify(env, null, 2)}</pre>
        </details>
        <h2 className="mt-7 text-xl font-bold">运行结果 · {runs.length}</h2>
        {!runs.length && <p className="my-4 text-sm">开始测试后，这里会按次显示采集结果。</p>}
        {runs.map(run => (
          <details key={run.runId} className="border-b border-slate-300 py-4 text-sm leading-7">
            <summary className="cursor-pointer">{summary(run)}</summary>
            <p>帧间隔中位数 {run.stats.medianMs?.toFixed(1) ?? "—"} ms，估算调度频率 {run.stats.estimatedHz?.toFixed(1) ?? "—"} Hz</p>
            <p>超过 50 / 100 / 500 ms 的间隔分别有 {run.stats.over50} / {run.stats.over100} / {run.stats.over500} 次。</p>
            <p>完整样式、动画对象和图片记录见 JSON。</p>
            <ol className="max-h-60 overflow-auto font-mono text-xs leading-6">
              {run.timeline.map(({ ms, type }, i) => <li key={i}>{ms.toFixed(1)} ms · {type}</li>)}
            </ol>
          </details>
        ))}
        <div className="mt-6 flex flex-wrap gap-3">
          <button className={button} disabled={!runs.length} onClick={() => download(runs)}>导出 JSON</button>
          <button className={button} disabled={!runs.length} onClick={async () => {
            try {
              await navigator.clipboard.writeText(text)
              setMessage("已复制诊断摘要。")
            } catch {
              setMessage("请手动复制下方摘要。")
            }
          }}>复制诊断摘要</button>
        </div>
        <p className="mt-4 text-sm" role="status">{message}</p>
        {message.includes("手动") && <textarea readOnly className="mt-2 h-40 w-full" value={text} onFocus={e => e.target.select()} />}
      </section>
      <div ref={host} className="fixed inset-0 h-dvh" style={{ pointerEvents: active ? "auto" : "none", background: active ? "#273550" : undefined }}>
        {active && <DrawCardOverlay key={active} open result={result}
          sceneBounds={{ left: (width-w)/2, top: (height-h)/2, width: w, height: h }}
          sceneScale={scale} touchSceneScale={fitScene(width, height, touchCanvas)}
          onCollect={() => close(remaining.current)} onDismiss={() => close(0)} />}
      </div>
    </main>
  )
}
