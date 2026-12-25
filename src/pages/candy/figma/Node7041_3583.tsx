import { sceneBackgrounds } from "../../../lib/scene-backgrounds";
import type { useSceneBackground } from "../../../lib/useSceneBackground";

const img10 = "/assets/figma/1b369fee-cdb5-4057-8ab3-cc030fb15a0e.png";
const imgImg82811 = "/assets/figma/4b0fd9f2-8526-410b-84fe-a8c27364f0d6.png";
const imgFrame13 = "/assets/figma/367aca8d-a123-45eb-ab92-91b4d960c113.svg";
const imgFrame14 = "/assets/figma/3aadc648-4922-4291-83ec-84af75c12ca0.svg";
const imgFrame = "/assets/figma/19f01d53-3d81-4d3a-9791-73a849fd9751.svg";

type EntranceProps = Pick<ReturnType<typeof useSceneBackground>, "backgroundProps" | "entranceProps">;

export default function Component({ backgroundProps, entranceProps }: EntranceProps) {
  return (
    <div className="candy-entrance-scene bg-white relative size-full" data-node-id="7041:3583" data-name="移动端 / 公会入口 · 易读新版">
      <div className="absolute h-[375px] left-0 top-0 w-[667px]" data-node-id="7041:3584" data-name="9">
        <img {...backgroundProps} alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none size-full" src={sceneBackgrounds["/candy"]} />
      </div>
      <div {...entranceProps} className="candy-entrance-visual" style={{ left: 263.54, top: 125.35, width: 169.44471740722656, height: 103.81944274902344 }} data-node-id="7041:3585" data-name="摁钮">
        <div className="absolute" style={{ left: -263.54, top: -125.35 }}>
        <div className="candy-entrance-display absolute h-[103.819px] left-[318.06px] top-[125.35px] w-[114.931px]" data-node-id="7041:3586" data-name="9">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none size-full" src={img10} />
        </div>
        <div className="candy-entrance-wordmark" style={{ left: 263.54, top: 155.21, width: 96.544, height: 37.5 }} data-node-id="7041:3588" data-name="官谷图鉴  字牌">
          <div className="absolute" style={{ left: -263.54, top: -155.21 }}>
            <div className="absolute h-[6.597px] left-[263.54px] top-[167.71px] w-[44.444px]" data-node-id="7041:3589">
              <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgFrame13} />
            </div>
            <div className="absolute h-[6.597px] left-[303.82px] top-[175.69px] w-[44.444px]" data-node-id="7041:3652">
              <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgFrame14} />
            </div>
            <div className="absolute h-[24.297px] left-[317.36px] top-[162.15px] w-[42.724px]" data-node-id="7041:3715" data-name="IMG_8281 1">
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <img alt="" className="absolute h-[571.91%] left-[-127.54%] max-w-none top-[-105.02%] w-[230.03%]" src={imgImg82811} />
              </div>
            </div>
            <div className="absolute h-[6.944px] left-[267.36px] rounded-[1.736px] top-[172.22px] w-[74.653px]" data-node-id="7041:3716" />
            <p className="[word-break:break-word] absolute font-['Songti_SC:Bold'] h-[24.653px] leading-[22.222px] left-[270.83px] not-italic text-[19.792px] [text-shadow:0.347px_0.694px_2.535px_rgba(0,0,0,0.39)] text-white top-[155.21px] tracking-[-0.0868px] w-[79.167px]" data-node-id="7041:3717">
              官谷图鉴
            </p>
            <div className="absolute bg-white h-[0.347px] left-[271.18px] shadow-[0.347px_0.694px_2.535px_0px_rgba(0,0,0,0.39)] top-[178.47px] w-[72.917px]" data-node-id="7041:3718" />
            <p className="[word-break:break-word] absolute font-['Songti_SC:Regular'] h-[20.486px] leading-[22.222px] left-[297.22px] not-italic text-[#f4f4f4] text-[8.333px] [text-shadow:0.347px_0.694px_2.535px_rgba(0,0,0,0.39)] top-[172.22px] tracking-[-0.0868px] w-[51.042px] whitespace-nowrap" data-node-id="7041:3719">
              Goods Catalog
            </p>
          </div>
        </div>
        </div>
      </div>
      <button {...entranceProps} type="button" aria-label="打开官谷图鉴" className="candy-entrance-trigger absolute bg-[rgba(255,255,255,0)] block cursor-pointer h-[103.819px] left-[263.54px] top-[125.35px] w-[169.444px]" data-node-id="7041:3720" data-name="移动端入口 / 轻触打开官谷图鉴" />
      <button data-return-feedback className="absolute block cursor-pointer drop-shadow-[0px_2.21px_2.072px_black] h-[40.885px] left-[8px] overflow-clip rounded-[12.155px] top-[4px] w-[93.925px]" data-node-id="7524:17991" data-name="←  返回花园">
        <p className="[word-break:break-word] absolute font-['Noto_Serif_SC:SemiBold'] font-semibold leading-[22.1px] left-[44.75px] text-[15.3px] text-left [text-shadow:0px_0px_1.105px_black] text-white top-[9.39px] whitespace-nowrap" data-node-id="7524:17992">
          返回
        </p>
        <div className="absolute h-[35.36px] left-[3.87px] top-[2.76px] w-[40.885px]" data-node-id="7524:17993" data-name="Frame">
          <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgFrame} />
        </div>
      </button>
    </div>
  );
}


