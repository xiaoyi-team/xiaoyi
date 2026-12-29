import { useNavigate } from 'react-router-dom';
import { sceneBackgrounds } from './lib/scene-backgrounds';
import { useSceneBackground } from './lib/useSceneBackground';
import SceneLoading from './components/SceneLoading';
import { useLoadingReturnFocus } from './lib/useLoadingReturnFocus';
import desktopMonitor from './assets/pit-entrance/desktop-monitor.png';
import mobileMonitor from './assets/pit-entrance/mobile-monitor.png';
import desktopBack from './assets/pit-entrance/desktop-back.svg';
import mobileBack from './assets/pit-entrance/mobile-back.svg';
import { DesktopPitSign, MobilePitSign } from './PitEntranceSigns';

export default function PitEntrance({ mobile, onEnter }: { mobile: boolean; onEnter: () => void }) {
  const navigate = useNavigate();
  const background = useSceneBackground(sceneBackgrounds['/pit-signal']);
  const monitorSource = mobile ? mobileMonitor : desktopMonitor;
  const monitor = useSceneBackground(monitorSource);
  const pending = background.pending || monitor.pending;
  const ready = background.showBackground && monitor.showBackground;
  const failed = !pending && !ready;
  const backRef = useLoadingReturnFocus(pending, '.pit-entrance-back');

  return (
    <div className="pit-entrance-artboard">
      <img {...background.backgroundProps} data-scene-hidden={!ready || undefined}
        className="pit-entrance-background" src={sceneBackgrounds['/pit-signal']} alt="" fetchPriority="high" />
      <div data-scene-hidden={!ready || undefined} inert={!ready || undefined}>
        <button type="button" className="pit-splash-entry" onClick={onEnter} aria-label="进入维修区讯号系统">
          <img {...monitor.backgroundProps} src={monitorSource} alt="" fetchPriority="high" />
        </button>
        {mobile ? <MobilePitSign /> : <DesktopPitSign />}
      </div>
      <button data-return-feedback data-scene-hidden={pending || undefined} inert={pending || undefined} type="button" className="pit-entrance-back z-10" onClick={() => navigate('/home')}>
        <img src={mobile ? mobileBack : desktopBack} alt="" />
        <span>返回</span>
      </button>
      {pending && <SceneLoading backRef={backRef} />}
      {failed && <div role="alert" className="absolute inset-0 grid place-content-center gap-4 bg-[#050506] text-center text-white">
        <p>入口图片加载失败，请重试。</p>
        <button type="button" className="rounded border border-white/40 px-4 py-2" onClick={() => window.location.reload()}>重新加载</button>
      </div>}
    </div>
  );
}
