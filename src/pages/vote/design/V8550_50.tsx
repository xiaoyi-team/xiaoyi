import { sceneBackgrounds } from '../../../lib/scene-backgrounds';
import type { VoteFrameContent } from '../VoteRows';
const img111021 = sceneBackgrounds['/school-vote'];
const img = new URL('./art/096a03a8-58f2-4d22-b8ff-d4f611143fea.png', import.meta.url).href;
const img2 = new URL('./art/2f72a000-1bd4-47e4-84f7-14b2b4b6f1eb.png', import.meta.url).href;
const imgChatGpt2026111600085431 = new URL('./art/393f4dcf-9883-4fd9-ba7a-6efa2b50ad43.png', import.meta.url).href;
const img4 = new URL('./art/15ded9e1-38c8-4053-a798-be53ab848bdc.png', import.meta.url).href;
const imgChatGpt2026111600085851 = new URL('./art/0527bc48-cc50-46ff-9ded-fcfff9b30fd1.png', import.meta.url).href;
const imgVector = new URL('./art/4e5647a7-1fea-4389-9f17-353ffd9584e7.png', import.meta.url).href;
const imgMegaphone = new URL('./art/2345c4da-2162-4645-a749-c8fe61259a7e.png', import.meta.url).href;
const imgDetailUnderline = new URL('./art/1b2880a4-cdcc-431f-aab5-32dbdd18ddb7.png', import.meta.url).href;
const imgDetailChoiceMarks = new URL('./art/8f3b0e7b-bbb2-4fbf-9088-c76077d7f882.png', import.meta.url).href;
const img8 = new URL('./art/02fde3b7-331e-4730-81c3-e56e67041d62.png', import.meta.url).href;
const imgDetailButtonMarksLeft = new URL('./art/81c1bd91-868a-443e-946f-de27235b3bb9.png', import.meta.url).href;
const imgDetailButtonMarksRight = new URL('./art/2476ad76-9d0c-4bea-b88c-9c4c8ccdcd33.png', import.meta.url).href;
const imgDetailWatermark = new URL('./art/1ff4eac2-ec1f-43c6-9700-9adf438245ac.png', import.meta.url).href;
const imgDetailTape = new URL('./art/098150f6-770a-49da-a4ef-97127e402590.png', import.meta.url).href;
const imgDetailSailSticker = new URL('./art/24b59c5c-51d1-4085-b692-4353ba68fe6e.png', import.meta.url).href;
const img1 = new URL('./art/1650bd27-6805-4880-b3df-9c014f76d2fd.svg', import.meta.url).href;
const img3 = new URL('./art/521e2277-d960-4f24-9944-fb096a0dee8f.svg', import.meta.url).href;
const img5 = new URL('./art/0452f6b2-da37-4833-9f3e-984189cc99b0.svg', import.meta.url).href;
const imgGroup = new URL('./art/5f0d1b58-93af-48d3-af2d-7e94dfcd3fad.svg', import.meta.url).href;
const imgGroup1 = new URL('./art/15ad7e79-ae06-41de-b468-e9ab59428ff1.svg', import.meta.url).href;
const imgGroup2 = new URL('./art/2691b0f4-259b-4ad3-813a-9dbad2baddc3.svg', import.meta.url).href;
const img9 = new URL('./art/620d0e72-c8ac-4fd8-b916-4d2462568e9e.svg', import.meta.url).href;
const imgGroup3 = new URL('./art/21db0446-4f80-4ba6-a954-70bd3960d1cf.svg', import.meta.url).href;

export default function Component01({ title, description, rows, cutoff, totalVotes }: VoteFrameContent) {
  return (
    <div className="bg-white relative h-full w-full" data-node-id="8550:50" data-name="多选投票 / 01 详情">
      <div className="absolute h-[1080px] left-0 top-0 w-[1920px]" data-node-id="8550:51" data-name="1110_2 1">
        <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={img111021} />
      </div>
      <div className="absolute bg-[#1c263a] h-[1080px] left-0 opacity-[20%] top-0 w-[1920px]" data-node-id="8550:52" data-name="背景压暗 / 20%" />
      <div className="absolute h-[977.4px] left-[308.4px] top-[51.3px] w-[1303.2px]" data-node-id="8550:53" data-name="弹窗 / 独立图层">
        <div className="absolute [background-size:100px_100px] bg-top-left border-[#876d61] border-[2.7px] border-solid h-[846px] left-[225px] rounded-[57.6px] shadow-[1.8px_8.1px_11.7px_0px_rgba(52,64,91,0.35)] top-[103.5px] w-[849.6px]" data-node-id="8550:54" style={{ backgroundImage: `url("${img}")` }} data-name="夹板 / 可编辑圆角木纹底板" />
        <div className="absolute border-[#f2dbbf] border-[2.7px] border-solid h-[837px] left-[229.5px] rounded-[54.9px] top-[107.1px] w-[840.6px]" data-node-id="8550:55" data-name="夹板 / 米白外缘高光" />
        <div className="absolute border-[#9f8170] border-[1.8px] border-solid h-[826.2px] left-[235.8px] rounded-[48.6px] top-[113.4px] w-[828px]" data-node-id="8550:56" data-name="夹板 / 内缘阴影" />
        <div className="absolute h-[771.3px] left-[264.6px] top-[135.9px] w-[779.4px]" data-node-id="8550:57" data-name="衬纸 / 蓝色内页">
          <div className="absolute inset-[0_-0.81%_-1.4%_-0.35%]">
            <img alt="" className="block max-w-none h-full w-full" src={img1} />
          </div>
        </div>
        <div className="absolute drop-shadow-[1.8px_4.5px_2.25px_rgba(52,64,91,0.2)] h-[742.5px] left-[248.4px] overflow-hidden top-[146.7px] w-[768.6px]" data-node-id="8550:59" data-name="手账纸 / 可编辑撕边轮廓">
          <div className="absolute inset-[-0.12%]">
            <img alt="" className="block max-w-none h-full w-full" height="744.3" src={img2} width="770.4" />
          </div>
        </div>
        <div className="absolute h-[516.6px] left-[253.8px] top-[295.2px] w-[50.4px]" data-node-id="8550:61" data-name="活页孔">
          <img alt="" className="absolute block inset-0 max-w-none h-full w-full" src={img3} />
        </div>
        <div className="absolute left-[471.6px] h-[367px] w-[367px] top-[-103.3px]" data-node-id="8550:77" data-name="ChatGPT 图像 2026年11月16日 00_08_54-3 1">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgChatGpt2026111600085431} />
        </div>
        <div className="absolute contents left-[18.08%] right-[66.91%] top-[77.7px]" data-node-id="8550:78">
          <div className="absolute flex h-[165.802px] items-center justify-center left-[235.58px] top-[120.33px] w-[195.65px]" data-node-id="8558:62">
            <div className="flex-none rotate-[-15.76deg]">
              <div className="h-[124.84px] relative w-[168.054px]" data-name="左上角照片 / 白底＋独立图片">
                <div className="absolute bg-[#fffbf6] border-[#968c87] border-[0.8px] border-solid h-[124.84px] left-0 rounded-[8px] shadow-[0px_2px_2px_0px_rgba(51,51,64,0.16)] top-0 w-[168.054px]" data-node-id="8558:63" data-name="白色相纸底 / 可编辑" />
                <div className="absolute h-[96.415px] left-[11.52px] top-[12.1px] w-[144.43px]" data-node-id="8558:64" data-name="灯塔照片 / 独立可替换图片">
                  <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <img alt="" className="absolute h-[259.63%] left-[-28.05%] max-w-none top-[-88.03%] w-[173.44%]" src={img4} />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="absolute aspect-[1254/1254] left-[20.89%] right-[68.56%] top-[77.7px]" data-node-id="8550:80" data-name="ChatGPT 图像 2026年11月16日 00_08_58-5 1">
            <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgChatGpt2026111600085851} />
          </div>
        </div>
        <div className="absolute h-[63px] left-[435.6px] opacity-[86%] overflow-hidden top-[179.1px] w-[189px]" data-node-id="8550:81" data-name="标题 / 粉蓝笔刷底">
          <div className="absolute inset-[0_-9.52%_0_0]" data-node-id="8550:82" data-name="Vector">
            <img alt="" className="absolute block inset-0 max-w-none h-full w-full" height="63" src={imgVector} width="207" />
          </div>
        </div>
        <p className="[word-break:break-word] absolute font-['Ma_Shan_Zheng:Regular'] leading-[52.2px] left-[457.2px] not-italic text-[36px] text-white top-[180.9px] tracking-[1.8px] whitespace-nowrap" data-node-id="8550:83">
          投票详情
        </p>
        <div className="absolute h-[35.1px] left-[626.4px] top-[183.6px] w-[34.2px]" data-node-id="8550:84" data-name="图标 / 手绘勾选框">
          <img alt="" className="absolute block inset-0 max-w-none h-full w-full" src={img5} />
        </div>
        <div className="absolute h-[84.6px] left-[343.8px] top-[263.7px] w-[91.8px]" data-node-id="8550:86" data-name="装饰 / megaphone">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgMegaphone} />
        </div>
        <p className="[word-break:break-word] absolute font-['Noto_Serif_SC:Bold'] font-bold leading-[49.59px] left-[447.3px] text-[#1e2d4d] text-[34.2px] top-[262.8px] whitespace-nowrap" data-node-id="8550:87">
          {title}
        </p>
        <div className="absolute h-[24.3px] left-[441.9px] top-[306px] w-[538.2px]" data-node-id="8550:88" data-name="装饰 / detail-underline">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgDetailUnderline} />
        </div>
        <div className="school-vote-description [word-break:break-word] absolute font-['Noto_Sans_SC:Regular'] font-normal leading-[0] left-[447.3px] text-[#505b74] text-[20.7px] top-[332.1px] tracking-[0.9px] whitespace-nowrap" data-node-id="8550:89">
          <p className="leading-[30.015px] mb-0">{description}</p>
          <p className="leading-[30.015px]">可选择多个感兴趣的内容。</p>
        </div>
        <div className="absolute bg-[#e5e4e9] h-[42.3px] left-[342px] opacity-[90%] rounded-[20.7px] top-[400.5px] w-[622.8px]" data-node-id="8550:90" data-name="投票信息 / 胶带底" />
        <div className="absolute left-[369px] overflow-hidden h-[26.1px] w-[26.1px] top-[408.6px]" data-node-id="8550:91" data-name="图标 / clock">
          <div className="absolute inset-[8.33%]" data-node-id="8550:92" data-name="Group">
            <div className="absolute inset-[-4.5%]">
              <img alt="" className="block max-w-none h-full w-full" src={imgGroup} />
            </div>
          </div>
        </div>
        <p className="[word-break:break-word] absolute font-['Noto_Sans_SC:Regular'] font-normal leading-[30.015px] left-[404.1px] text-[#536079] text-[20.7px] top-[406.8px] whitespace-nowrap" data-node-id="8550:95">
          投票截止：{cutoff}
        </p>
        <div className="absolute left-[777.6px] overflow-hidden h-[27px] w-[27px] top-[408.6px]" data-node-id="8550:96" data-name="图标 / people">
          <div className="absolute inset-[16.67%_8.33%_8.33%_8.33%]" data-node-id="8550:97" data-name="Group">
            <div className="absolute inset-[-5%_-4.5%]">
              <img alt="" className="block max-w-none h-full w-full" src={imgGroup1} />
            </div>
          </div>
        </div>
        <p className="[word-break:break-word] absolute font-['Noto_Sans_SC:Regular'] font-normal leading-[30.015px] left-[819.9px] text-[#536079] text-[20.7px] top-[406.8px] whitespace-nowrap" data-node-id="8550:99">
          已参与：{totalVotes}人
        </p>
        <div className="school-vote-rows absolute cursor-pointer flex flex-col gap-[13.5px] items-start left-[325.8px] top-[468px]" data-node-id="8550:100" data-name="选项列表">{rows}</div>
        <div className="absolute h-[27.9px] left-[965.7px] top-[441px] w-[33.3px]" data-node-id="8550:105" data-name="装饰 / detail-choice-marks">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgDetailChoiceMarks} />
        </div>
        <button className="absolute [background-size:89.99999761581421px_89.99999761581421px] bg-top-left border-[1.8px] border-solid border-white cursor-pointer drop-shadow-[1.8px_2.7px_0.9px_rgba(52,64,91,0.14)] flex gap-[12.6px] h-[64.8px] items-center justify-center left-[491.4px] rounded-[32.4px] top-[774px] w-[311.4px]" data-node-id="8550:106" style={{ backgroundImage: `url("${img8}")` }} data-name="提交投票">
          <p className="[word-break:break-word] font-['Noto_Serif_SC:Bold'] font-bold leading-[46.98px] relative shrink-0 text-[32.4px] text-left text-white whitespace-nowrap" data-node-id="I8550:106;8343:27">
            提交投票
          </p>
          <div className="overflow-hidden relative shrink-0 h-[32.4px] w-[32.4px]" data-node-id="I8550:106;8343:28" data-name="图标 / send">
            <div className="absolute inset-[8.33%_4.17%_4.17%_8.33%]" data-node-id="I8550:106;8343:29" data-name="Group">
              <div className="absolute inset-[-4.29%]">
                <img alt="" className="block max-w-none h-full w-full" src={imgGroup2} />
              </div>
            </div>
          </div>
        </button>
        <div className="absolute h-[57.6px] left-[446.4px] top-[772.2px] w-[38.7px]" data-node-id="8550:107" data-name="装饰 / detail-button-marks-left">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgDetailButtonMarksLeft} />
        </div>
        <div className="absolute h-[54.9px] left-[809.1px] top-[783px] w-[34.2px]" data-node-id="8550:108" data-name="装饰 / detail-button-marks-right">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgDetailButtonMarksRight} />
        </div>
        <div className="absolute h-[87.3px] left-[895.5px] top-[738.9px] w-[99.9px]" data-node-id="8550:109" data-name="装饰 / detail-watermark">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgDetailWatermark} />
        </div>
        <div className="absolute h-[64.8px] left-[271.8px] top-[823.5px] w-[128.7px]" data-node-id="8550:110" data-name="装饰 / detail-tape">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgDetailTape} />
        </div>
        <div className="absolute h-[140.4px] left-[918px] top-[802.8px] w-[158.4px]" data-node-id="8550:111" data-name="装饰 / detail-sail-sticker">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={imgDetailSailSticker} />
        </div>
        <button type="button" className="absolute block cursor-pointer h-[81px] left-[963px] top-[123.3px] w-[81.9px]" data-node-id="8550:112" data-name="关闭 / 蓝色书签" aria-label="关闭">
          <div className="absolute inset-[0_-5.49%_-7.78%_-1.1%]">
            <img alt="" className="block max-w-none h-full w-full" src={img9} />
          </div>
        </button>
        <button type="button" className="[word-break:break-word] absolute block cursor-pointer font-['Noto_Sans_SC:Regular'] font-normal leading-[0] left-[982.6px] text-[53.1px] text-white top-[118.7px] whitespace-nowrap" data-node-id="8550:114">
          <p className="leading-[76.995px]">×</p>
        </button>
        <div className="absolute bg-[#d7e2f2] h-[29px] left-[670px] overflow-hidden rounded-[14px] top-[407px] w-[98px]" data-node-id="8550:213" data-name="投票模式 / 图标＋可多选">
          <div className="absolute left-[8px] overflow-hidden h-[21px] w-[21px] top-[4px]" data-node-id="8550:214" data-name="Frame">
            <div className="absolute inset-[12.5%_12.5%_16.67%_12.5%]" data-node-id="8550:215" data-name="Group">
              <div className="absolute inset-[-5%_-4.72%]">
                <img alt="" className="block max-w-none h-full w-full" src={imgGroup3} />
              </div>
            </div>
          </div>
          <p className="[word-break:break-word] absolute font-['Noto_Sans_SC:Regular'] font-normal leading-[normal] left-[34px] text-[#5478ad] text-[17px] top-[4px] whitespace-nowrap" data-node-id="8550:219">
            可多选
          </p>
        </div>
      </div>
    </div>
  );
}
