import { useNavigate } from 'react-router-dom';
import { sceneBackgrounds } from './lib/scene-backgrounds';
import { useSceneBackground } from './lib/useSceneBackground';
import desktopMonitor from './assets/pit-entrance/desktop-monitor.png';
import mobileMonitor from './assets/pit-entrance/mobile-monitor.png';
import desktopBack from './assets/pit-entrance/desktop-back.svg';
import mobileBack from './assets/pit-entrance/mobile-back.svg';
import { DesktopPitSign, MobilePitSign } from './PitEntranceSigns';

export default function PitEntrance({ mobile, onEnter }: { mobile: boolean; onEnter: () => void }) {
  const navigate = useNavigate();
  const { backgroundProps, entranceProps } = useSceneBackground(sceneBackgrounds['/pit-signal']);

  return (
    <div className="pit-entrance-artboard">
      <img {...backgroundProps} className="pit-entrance-background" src={sceneBackgrounds['/pit-signal']} alt="" />
      <div {...entranceProps}>
        <button type="button" className="pit-splash-entry" onClick={onEnter} aria-label="进入维修区讯号系统">
          <img src={mobile ? mobileMonitor : desktopMonitor} alt="" />
        </button>
        {mobile ? <MobilePitSign /> : <DesktopPitSign />}
      </div>
      <button data-return-feedback type="button" className="pit-entrance-back" onClick={() => navigate('/home')}>
        <img src={mobile ? mobileBack : desktopBack} alt="" />
        <span>返回</span>
      </button>
    </div>
  );
}
