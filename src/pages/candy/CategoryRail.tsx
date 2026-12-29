import { useRef } from 'react';
import { categoryOptions, candyCategories, ALL_CATEGORY } from './categories';
const icons = ['36f0fb47-8a14-4d09-9cf5-a1678f27b1bf','34813795-cab1-4319-9ddb-b63dc8f17f4f','06afec67-2568-40e5-b4ec-71f8732864ef','23c924fc-832b-40b6-b629-89f0c4f03d9a','cce1a805-7566-468a-848b-2c5b90eebbfb','45ec8267-413e-45d4-bcd8-9a3f82ac07c9'];
export default function CategoryRail({selectedCategory,mobile=false}:{selectedCategory:string;mobile?:boolean}) {
  const drag=useRef<{x:number;left:number;moved:boolean}|null>(null);
  return <div className={`candy-category-rail${mobile?' candy-category-rail--mobile':''}`} aria-label="商品分类，可左右滑动"
    onPointerDown={e=>{if(e.pointerType==='mouse'&&e.button===0)drag.current={x:e.clientX,left:e.currentTarget.scrollLeft,moved:false};}}
    onPointerMove={e=>{const d=drag.current;if(!d)return;const dx=e.clientX-d.x;if(Math.abs(dx)>5){d.moved=true;e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.scrollLeft=d.left-dx;}}}
    onPointerUp={()=>{if(drag.current&&!drag.current.moved)drag.current=null;}}
    onLostPointerCapture={()=>{drag.current=null;}}
    onClickCapture={e=>{if(drag.current?.moved){e.preventDefault();e.stopPropagation();drag.current=null;}}}>
    {categoryOptions.map((name) => {
      const idx = candyCategories.indexOf(name);
      const icon = name === ALL_CATEGORY ? icons[0] : icons[idx % icons.length];
      return <button key={name} type="button" data-name={`分类 / ${name}`} aria-pressed={name===selectedCategory}>{name === "其他" ? <span aria-hidden="true" className="candy-category-more">···</span> : <img draggable={false} alt="" src={`/assets/figma/${name === '谷美' ? icons[5] : icon}.svg`}/>}<span>{name}</span></button>;
    })}
  </div>;
}
