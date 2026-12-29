import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { dialogueFrame, wrapDialogueText, type DialogueMode } from './characterDialoguePresentation';
interface Props {
  content: string; version: number; loading: boolean; ready: boolean;
  onRequest: () => void; onSample: () => void; x: number; y: number;
}
export default function CharacterDialogue({content,version,loading,ready,onRequest,onSample,x,y}: Props) {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const preview = window.location.pathname !== '/xiaoyi-showcase' && new URLSearchParams(window.location.search).get('dialogue-preview') === '1';
  const [mode,setMode] = useState<DialogueMode>('typing');
  const [replay,setReplay] = useState(0);
  const [dismissed,setDismissed] = useState('');
  const key = JSON.stringify([content,version,mode,replay]);
  const [snapshot,setSnapshot] = useState({key:'',frame:dialogueFrame('', 'whole', 0)});
  useEffect(() => {
    if (!content || loading) return;
    const started = performance.now();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setInterval(() => {
      const frame = dialogueFrame(content,reduced ? 'whole' : mode,performance.now()-started);
      setSnapshot({key,frame});
      if (!frame.visible) clearInterval(timer);
    }, 35);
    return () => clearInterval(timer);
  }, [content,key,loading,mode]);
  const frame = snapshot.key === key ? snapshot.frame : dialogueFrame(content,mode,0);
  const visible = dismissed !== key && (loading || frame.visible);
  const beside = y < 28;
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    const scene = bubble?.closest<HTMLElement>('.xiao-yi-page__scene');
    if (!bubble || !scene || !visible) return;
    function alignInsideScene() {
      if (!bubble || !scene) return;
      bubble.style.translate = 'none';
      const bounds = scene.getBoundingClientRect(), rect = bubble.getBoundingClientRect();
      const scale = bounds.width / scene.clientWidth;
      if (!scale) return;
      const margin = 8 * scale;
      const shift = rect.left < bounds.left + margin ? bounds.left + margin - rect.left
        : rect.right > bounds.right - margin ? bounds.right - margin - rect.right : 0;
      bubble.style.translate = `${shift / scale}px 0`;
    }
    alignInsideScene();
    const observer = new ResizeObserver(alignInsideScene);
    observer.observe(bubble);
    observer.observe(scene);
    return () => observer.disconnect();
  }, [visible,x,y,beside]);
  const sideStyle = x < 50
    ? {left:`${Math.max(3,x+9)}%`,maxWidth:`${Math.max(15,89-x)}%`}
    : {right:`${Math.max(3,109-x)}%`,maxWidth:`${Math.max(15,x-11)}%`};
  return <>
    {preview && <aside className="xiao-yi-page__dialogue-review" aria-label="台词展示方式对比">
      <strong>人物台词 · 展示方式对比</strong>
      <div>{([['whole','A 整句展示'],['clauses','B 按逗号分句'],['typing','C 逐字出现']] as const).map(([value,label]) =>
        <button type="button" key={value} aria-pressed={mode===value} onClick={()=>{setMode(value);setReplay(n=>n+1);}}>{label}</button>)}</div>
      <div><button type="button" onClick={onSample}>长句样本</button><button type="button" disabled={!ready || loading} onClick={onRequest}>{loading?'加载中…':'获取新台词'}</button>
      <button type="button" disabled={!content || loading} onClick={()=>setReplay(n=>n+1)}>重播本条</button>
      <button type="button" disabled={!visible} onClick={()=>setDismissed(key)}>收起气泡</button></div>
      <p>切换方式会重播同一条台词；读完后自动淡出。</p>
    </aside>}
    {visible && <div ref={bubbleRef} className="xiao-yi-page__dialogue" data-side={beside ? (x < 50 ? 'right' : 'left') : undefined} data-beside={beside || undefined} data-fading={!loading && frame.fading || undefined}
      style={beside ? {...sideStyle,top:`${Math.max(2,y+2)}%`} : {left:`${Math.max(20,Math.min(80,x))}%`,top:`${y}%`}}>
      <span role="status" aria-live="polite" className="sr-only">{loading?'正在加载人物台词':content}</span>
      <span className="xiao-yi-page__dialogue-text" aria-hidden="true">{wrapDialogueText(loading?'正在听萧逸说话…':frame.text)}</span>
      <button type="button" className="xiao-yi-page__dialogue-close" aria-label="关闭人物台词" onClick={()=>setDismissed(key)}>×</button>
    </div>}
  </>;
}
