import { WishbookEntranceLabel } from './V8296_5677';
import { useSceneBackground } from '../../../lib/useSceneBackground';
const img111021 = new URL('./art/0091a317-b255-4af6-b63b-bd9ff0b635a6.png', import.meta.url).href;

export default function Component() {
  const { backgroundProps, entranceProps } = useSceneBackground(img111021);

  return (
    <div className="bg-white relative h-full w-full" data-node-id="8613:978" data-name="移动端 / 关闭弹窗后的场景">
      <div className="absolute h-[375px] left-0 top-0 w-[667px]" data-node-id="8613:979" data-name="1110_2 1">
        <img {...backgroundProps} alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none h-full w-full" src={img111021} />
      </div>
      <div {...entranceProps} className="school-vote-mobile-entrance"><WishbookEntranceLabel /></div>
    </div>
  );
}
