import { sceneBackgrounds } from '../../../lib/scene-backgrounds';
import type { VoteListContent } from '../VoteRows';
const imgGroup = new URL('./art/2b95ad2c-d696-4c14-8500-35f7b5251dfc.svg', import.meta.url).href;
const imgGroup1 = new URL('./art/3a7221d7-f1b2-49a1-9946-f835047294d0.svg', import.meta.url).href;
const imgGroup2 = new URL('./art/21210f4f-3056-430e-8ce8-f10922855de9.svg', import.meta.url).href;
const img = new URL('./art/02fde3b7-331e-4730-81c3-e56e67041d62.png', import.meta.url).href;
const imgGroup3 = new URL('./art/085c5418-3ffe-4aec-9322-c11afea2943b.svg', import.meta.url).href;
const img111021 = sceneBackgrounds['/school-vote'];
const img1 = new URL('./art/096a03a8-58f2-4d22-b8ff-d4f611143fea.png', import.meta.url).href;
const img3 = new URL('./art/1c3f3854-db7d-4917-9e69-81bc887e8ed7.png', import.meta.url).href;
const imgListTape = new URL('./art/62fc8c74-c47a-4d72-a829-79dd00b939b2.png', import.meta.url).href;
const imgListFlag = new URL('./art/1349424b-d90f-4ccf-9471-11df46794167.png', import.meta.url).href;
const imgListStar = new URL('./art/31f18de3-33af-4fc3-87e0-48cb03fde80b.png', import.meta.url).href;
const imgListLighthouse = new URL('./art/0d200122-b701-4419-817b-d46ea4a17d3d.png', import.meta.url).href;
const imgListUnderline = new URL('./art/078681f7-5065-4a6c-bd4a-588ec288fe5d.png', import.meta.url).href;
const imgChatGpt2026111600083721 = new URL('./art/187c3c59-1e07-456c-a2ec-c6dfdb275269.png', import.meta.url).href;
const img6 = new URL('./art/044db354-dc67-4e36-9b7e-43bca37e5298.png', import.meta.url).href;
const imgChatGpt2026111600083411 = new URL('./art/2707b4cc-f458-42f7-a844-8b4e24bafd7b.png', import.meta.url).href;
const img2 = new URL('./art/50d168ec-d3c2-44f9-baa5-d67f8511dae6.svg', import.meta.url).href;
const imgGroup11 = new URL('./art/a4d96976-aec7-49ad-b448-0d8f2ce7fbed.svg', import.meta.url).href;
const img7 = new URL('./art/c0fdff66-d103-4a63-a010-7b57ced71c74.svg', import.meta.url).href;

function Component({ className, active }: { className?: string; active?: boolean }) {
  return (
    <button type="button" aria-pressed={active} className={className || "bg-[#ebebf0] border-[1.35px] border-solid border-white cursor-pointer flex gap-[10.8px] h-[46.8px] items-center justify-center relative rounded-tl-[24.3px] rounded-tr-[24.3px] w-[234px]"} data-node-id="8343:72" data-name="分类标签 / 已结束">
      <div className="overflow-hidden relative shrink-0 h-[25.2px] w-[25.2px]" data-node-id="8343:73" data-name="图标 / clock">
        <div className="absolute inset-[8.33%]" data-node-id="8343:74" data-name="Group">
          <div className="absolute inset-[-4.5%]">
            <img alt="" className="block max-w-none h-full w-full" src={imgGroup} />
          </div>
        </div>
      </div>
      <p className="[word-break:break-word] font-['Noto_Serif_SC:Bold'] font-bold leading-[32.625px] relative shrink-0 text-[#4d5770] text-[22.5px] text-left whitespace-nowrap" data-node-id="8343:77">
        已结束
      </p>
    </button>
  );
}

function Component1({ className, active }: { className?: string; active?: boolean }) {
  return (
    <button type="button" aria-pressed={active} className={className || "bg-[#ebebf0] border-[1.35px] border-solid border-white cursor-pointer flex gap-[10.8px] h-[46.8px] items-center justify-center relative rounded-tl-[24.3px] rounded-tr-[24.3px] w-[220.5px]"} data-node-id="8343:67" data-name="分类标签 / 已参与">
      <div className="overflow-hidden relative shrink-0 h-[25.2px] w-[25.2px]" data-node-id="8343:68" data-name="图标 / check">
        <div className="absolute bottom-1/4 left-[12.5%] right-[8.33%] top-[16.67%]" data-node-id="8343:69" data-name="Group">
          <div className="absolute inset-[-6.43%_-4.74%]">
            <img alt="" className="block max-w-none h-full w-full" src={imgGroup1} />
          </div>
        </div>
      </div>
      <p className="[word-break:break-word] font-['Noto_Serif_SC:Bold'] font-bold leading-[32.625px] relative shrink-0 text-[#4d5770] text-[22.5px] text-left whitespace-nowrap" data-node-id="8343:71">
        已参与
      </p>
    </button>
  );
}

function Component2({ className, active }: { className?: string; active?: boolean }) {
  return (
    <button type="button" aria-pressed={active} className={className || "bg-[#ebebf0] border-[1.35px] border-solid border-white cursor-pointer flex gap-[10.8px] h-[46.8px] items-center justify-center relative rounded-tl-[24.3px] rounded-tr-[24.3px] w-[218.7px]"} data-node-id="8343:62" data-name="分类标签 / 进行中">
      <div className="overflow-hidden relative shrink-0 h-[25.2px] w-[25.2px]" data-node-id="8343:63" data-name="图标 / play">
        <div className="absolute inset-[12.5%_12.5%_12.5%_29.17%]" data-node-id="8343:64" data-name="Group">
          <div className="absolute inset-[-5%_-6.43%]">
            <img alt="" className="block max-w-none h-full w-full" src={imgGroup2} />
          </div>
        </div>
      </div>
      <p className="[word-break:break-word] font-['Noto_Serif_SC:Bold'] font-bold leading-[32.625px] relative shrink-0 text-[#4d5770] text-[22.5px] text-left whitespace-nowrap" data-node-id="8343:66">
        进行中
      </p>
    </button>
  );
}

function Component3({ className, active }: { className?: string; active?: boolean }) {
  return (
    <button type="button" aria-pressed={active} className={className || "[background-size:26.999999284744263px_20.699999451637268px] bg-top-left border-[1.35px] border-solid border-white flex gap-[10.8px] h-[51.3px] items-center justify-center relative rounded-tl-[24.3px] rounded-tr-[24.3px] w-[232.2px]"} data-node-id="8343:56" style={{ backgroundImage: `url("${img}")` }} data-name="分类标签 / 全部投票">
      <div className="overflow-hidden relative shrink-0 h-[25.2px] w-[25.2px]" data-node-id="8343:57" data-name="图标 / calendar">
        <div className="absolute inset-[8.33%_12.5%]" data-node-id="8343:58" data-name="Group">
          <div className="absolute inset-[-4.5%_-5%]">
            <img alt="" className="block max-w-none h-full w-full" src={imgGroup3} />
          </div>
        </div>
      </div>
      <p className="[word-break:break-word] font-['Noto_Serif_SC:Bold'] font-bold leading-[32.625px] relative shrink-0 text-[22.5px] text-white whitespace-nowrap" data-node-id="8343:61">
        全部投票
      </p>
    </button>
  );
}

export default function Component4({ cards, activeTab = 0 }: VoteListContent) {
  return (
    <div className="bg-white relative h-full w-full" data-node-id="8312:8" data-name="投票列表 · 参考图精细还原">
      <div className="absolute h-[1080px] left-0 top-0 w-[1920px]" data-node-id="8312:9" data-name="1110_2 1">
        <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={img111021} />
      </div>
      <div className="absolute bg-[#1c263a] h-[1080px] left-0 opacity-[20%] top-0 w-[1920px]" data-node-id="8343:38" data-name="背景压暗 / 20%" />
      <div className="absolute h-[977.4px] left-[308px] top-[51px] w-[1303.2px]" data-node-id="8343:39" data-name="弹窗 / 独立图层">
        <div className="absolute [background-size:100px_100px] bg-top-left border-[#876d61] border-[2.7px] border-solid h-[797.4px] left-[95.4px] rounded-[57.6px] shadow-[1.8px_8.1px_11.7px_0px_rgba(52,64,91,0.35)] top-[121.5px] w-[1107px]" data-node-id="8343:40" style={{ backgroundImage: `url("${img1}")` }} data-name="夹板 / 可编辑圆角木纹底板" />
        <div className="absolute border-[#f2dbbf] border-[2.7px] border-solid h-[788.4px] left-[99.9px] rounded-[54.9px] top-[125.1px] w-[1098px]" data-node-id="8343:41" data-name="夹板 / 米白外缘高光" />
        <div className="absolute border-[#9f8170] border-[1.8px] border-solid h-[777.6px] left-[106.2px] rounded-[48.6px] top-[131.4px] w-[1085.4px]" data-node-id="8343:42" data-name="夹板 / 内缘阴影" />
        <div className="absolute h-[742.5px] left-[115.2px] top-[144px] w-[1071px]" data-node-id="8343:43" data-name="衬纸 / 蓝灰斜置">
          <div className="absolute inset-[0_-0.42%_-0.97%_0]">
            <img alt="" className="block max-w-none h-full w-full" src={img2} />
          </div>
        </div>
        <div className="absolute drop-shadow-[1.8px_4.5px_1.8px_rgba(52,64,91,0.16)] h-[729.9px] left-[126px] overflow-hidden top-[152.1px] w-[1033.2px]" data-node-id="8343:45" data-name="正文纸张 / 可编辑轮廓">
          <div className="absolute inset-[-0.12%_0]">
            <img alt="" className="block max-w-none h-full w-full" height="731.7" src={img3} width="1035" />
          </div>
        </div>
        <div className="absolute h-[49.5px] left-[251.1px] top-[873px] w-[99.9px]" data-node-id="8343:47" data-name="装饰 / list-tape">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgListTape} />
        </div>
        <div className="absolute h-[104.4px] left-[165.6px] top-[186.3px] w-[107.1px]" data-node-id="8343:49" data-name="装饰 / list-flag">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgListFlag} />
        </div>
        <div className="absolute h-[42.3px] left-[559px] top-[185px] w-[50.4px]" data-node-id="8343:50" data-name="装饰 / list-star">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgListStar} />
        </div>
        <div className="absolute h-[138.6px] left-[854.1px] top-[183.6px] w-[260.1px]" data-node-id="8343:51" data-name="装饰 / list-lighthouse">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgListLighthouse} />
        </div>
        <p className="[word-break:break-word] absolute font-['Noto_Serif_SC:Bold'] font-bold leading-[78.3px] left-[275.4px] text-[#2b426d] text-[54px] top-[184.5px] tracking-[4.5px] whitespace-nowrap" data-node-id="8343:52">
          心意征集簿
        </p>
        <p className="school-vote-signature [word-break:break-word] absolute font-['Caveat:Regular'] font-normal leading-[87.435px] left-[559px] text-[#9cb5db] text-[60.3px] top-[198px] whitespace-nowrap" data-node-id="8343:53">
          OSBORN
        </p>
        <p className="[word-break:break-word] absolute font-['Noto_Serif_SC:Regular'] font-normal leading-[26.1px] left-[279.9px] text-[#46516d] text-[18px] top-[264.6px] tracking-[2.7px] whitespace-nowrap" data-node-id="8343:54">
          不是命运选择了我们，而是你选择了我。
        </p>
        <div className="absolute h-[19.8px] left-[282.6px] top-[289.8px] w-[167.4px]" data-node-id="8343:55" data-name="装饰 / list-underline">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgListUnderline} />
        </div>
        <Component3 active={activeTab === 0} className="absolute [background-size:89.99999761581421px_89.99999761581421px] bg-top-left border-[1.35px] border-solid border-white flex gap-[10.8px] h-[51.3px] items-center justify-center left-[167.4px] rounded-tl-[24.3px] rounded-tr-[24.3px] top-[325.8px] w-[232.2px]" />
        <Component2 active={activeTab === 1} className="absolute bg-[#ebebf0] border-[1.35px] border-solid border-white cursor-pointer flex gap-[10.8px] h-[46.8px] items-center justify-center left-[415.8px] rounded-tl-[24.3px] rounded-tr-[24.3px] top-[330.3px] w-[218.7px]" />
        <Component1 active={activeTab === 2} className="absolute bg-[#ebebf0] border-[1.35px] border-solid border-white cursor-pointer flex gap-[10.8px] h-[46.8px] items-center justify-center left-[650.7px] rounded-tl-[24.3px] rounded-tr-[24.3px] top-[330.3px] w-[220.5px]" />
        <Component active={activeTab === 3} className="absolute bg-[#ebebf0] border-[1.35px] border-solid border-white cursor-pointer flex gap-[10.8px] h-[46.8px] items-center justify-center left-[887.4px] rounded-tl-[24.3px] rounded-tr-[24.3px] top-[330.3px] w-[234px]" />
        <div className="absolute bg-[#859ec6] h-[1.35px] left-[151.2px] top-[376.2px] w-[979.2px]" data-node-id="8343:78" data-name="标签底部分隔线" />
        <div className="school-vote-cards school-vote-cards--desktop">{cards}</div>
        <div className="absolute left-[115.6px] h-[177px] w-[177px] top-[792.7px]" data-node-id="8556:5924" data-name="蓝色复古帆船徽章贴纸 1">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={img6} />
        </div>
        <div className="absolute drop-shadow-[1px_2px_1px_rgba(77,69,61,0.13)] h-[142.2px] left-[988px] overflow-hidden top-[808px] w-[223.2px]" data-node-id="8562:56" data-name="装饰 / 小乌龟线稿便签">
          <div className="absolute flex inset-[0.15%_1.72%_6.11%_0.81%] items-center justify-center" data-node-id="8562:57" style={{ containerType: "size" }}>
            <div className="flex-none h-[hypot(9.42124cqw,65.0512cqh)] rotate-[-13.3deg] w-[hypot(90.5788cqw,-34.9488cqh)]">
              <div className="relative h-full w-full" data-name="Group">
                <div className="absolute inset-[-0.84%_-0.38%_-0.85%_-0.37%]">
                  <img alt="" className="block max-w-none h-full w-full" src={imgGroup11} />
                </div>
              </div>
            </div>
          </div>
        </div>
        <button type="button" className="absolute block cursor-pointer h-[84.6px] left-[1050.3px] top-[147.6px] w-[101.7px]" data-node-id="8343:162" data-name="关闭 / 便签纸" aria-label="关闭">
          <div className="absolute inset-[0_-5.09%_-10.64%_-1.77%]">
            <img alt="" className="block max-w-none h-full w-full" src={img7} />
          </div>
        </button>
        <button type="button" className="[word-break:break-word] absolute block cursor-pointer font-['Noto_Serif_SC:Bold'] font-bold leading-[0] left-[1087.6px] text-[#4d6c9c] text-[48px] top-[162.7px] whitespace-nowrap" data-node-id="8343:164">
          <p className="leading-[64px]">×</p>
        </button>
        <div className="absolute aspect-[1254/1254] left-[34.12%] right-[33.58%] top-[-133.3px]" data-node-id="8533:5741" data-name="ChatGPT 图像 2026年11月16日 00_08_34-1 1">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgChatGpt2026111600083411} />
        </div>
        <div className="absolute flex items-center justify-center left-[1027.6px] h-[119.391px] w-[119.391px] top-[80.7px]" data-node-id="8533:5740">
          <div className="flex-none rotate-[-2.7deg]">
            <div className="relative h-[114.136px] w-[114.136px]" data-name="ChatGPT 图像 2026年11月16日 00_08_37-2 1">
              <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgChatGpt2026111600083721} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
