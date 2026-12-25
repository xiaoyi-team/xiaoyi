import type { CSSProperties, Ref } from "react";
import { useNavigate } from "react-router";
import backArrow from "../assets/xiao-yi-scene/back-arrow.svg";
import "./SceneLoading.css";

export default function SceneLoading({ style, backRef }: { style?: CSSProperties; backRef: Ref<HTMLButtonElement> }) {
  const navigate = useNavigate();

  return (
    <div className="scene-loading" style={style}>
      <p role="status">正在加载场景…</p>
      <button
        ref={backRef}
        type="button"
        data-return-feedback
        className="scene-loading__back"
        aria-label="返回首页"
        onClick={() => navigate("/home")}
      >
        <img src={backArrow} alt="" draggable={false} />
        <span>返回</span>
      </button>
    </div>
  );
}
