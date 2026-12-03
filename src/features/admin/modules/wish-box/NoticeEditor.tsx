import { Button, ColorPicker, Form, Input, InputNumber, Select, Switch } from "antd";
import styles from "./pages/ActivityListPage.module.css";
import { blockMissingField, type NoticeBlock, type NoticeDraft } from "./activityNotice";
import { NOTICE_TITLE_MAX_CHARACTERS, noticeTitleLength } from "../../../wishBox/noticeTitleRule";

function fontSizeNumber(value: string | null | undefined): number | null {
  const match = value?.match(/^(-?(?:\d+\.?\d*|\.\d+))(?:px)?$/i);
  if (!match) return null;
  const number = Number(match[1]);
  return Number.isFinite(number) ? number : null;
}

export function ActivityNotice({ value, onChange, disabled, historicalLayoutInvalid = false, validateBlocks = false }: { validateBlocks?: boolean; value: NoticeDraft; onChange: (next: NoticeDraft) => void; disabled: boolean; historicalLayoutInvalid?: boolean }) {
  function updateBlock(index: number, patch: Partial<NoticeBlock>) { onChange({ ...value, blocksChanged: true, blocks: value.blocks.map((b, i) => i === index ? { ...b, ...patch } : b) }); }
  function move(index: number, offset: number) { const blocks = [...value.blocks]; const next = index + offset; [blocks[index], blocks[next]] = [blocks[next], blocks[index]]; onChange({ ...value, blocksChanged: true, blocks: blocks.map((b, i) => ({ ...b, sort: i + 1 })) }); }
  return <section className="space-y-4">
    <div className="flex items-center gap-3"><Switch aria-label="公告配置完成" checked={value.enabled} disabled={disabled} onChange={enabled => onChange({ ...value, enabled })} /><span>公告配置完成</span></div>
    <p className="text-sm text-[#536781]">此开关由管理员手动确认公告配置状态，不代表公告已在前台展示。设置前台生效公告需另行操作。</p>
    <details className="rounded-lg border border-[#dce3ed] p-3">
      <summary className="cursor-pointer text-sm font-medium">自定义左右栏布局（选填） <span className="ml-2 font-normal text-[#536781]">{value.layout ? "已自定义布局" : historicalLayoutInvalid && !value.layoutChanged ? "历史配置待核实" : "使用系统默认布局"}</span></summary>
      <div className="mt-3 space-y-3"><p className="text-sm text-[#536781]">自定义公告板左右栏的空间分配。不设置时使用系统默认布局。</p>
        {value.layout ? <div className="space-y-3"><div className="flex flex-wrap gap-4">{([['left_ratio', '左栏权重'], ['right_ratio', '右栏权重']] as const).map(([key, label]) => <label key={key}>{label} <InputNumber<number> min={0.1} max={0.9} step={0.1} value={Number.isFinite(value.layout?.[key]) ? value.layout?.[key] : null} disabled={disabled} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} onChange={v => { if (value.layout) onChange({ ...value, layout: { ...value.layout, [key]: v ?? NaN }, layoutChanged: true }); }} /></label>)}</div><Button disabled={disabled} onClick={() => onChange({ ...value, layout: null, layoutChanged: true })}>恢复系统默认布局</Button></div> : <div className="space-y-2 text-sm text-[#536781]">{historicalLayoutInvalid && !value.layoutChanged && <p>历史布局配置异常，未修改时将保留原值。</p>}<Button disabled={disabled} onClick={() => onChange({ ...value, layout: { left_ratio: 0.35, right_ratio: 0.65 }, layoutChanged: true })}>设置布局权重</Button>{historicalLayoutInvalid && !value.layoutChanged && <Button disabled={disabled} onClick={() => onChange({ ...value, layout: null, layoutChanged: true })}>恢复系统默认布局</Button>}</div>}
      </div>
    </details>
    <div className="flex items-center justify-between"><h3 className="font-medium">公告子块</h3><Button disabled={disabled} onClick={() => onChange({ ...value, blocksChanged: true, blocks: [...value.blocks, { sort: value.blocks.length ? Math.max(...value.blocks.map(b => b.sort)) + 1 : 1, title: null, content: null, font_size: null, font_color: null, font_weight: null }] })}>新增子块</Button></div>
    {value.blocks.map((block, index) => <div key={block.id ?? `new-${index}`} className="space-y-3 rounded-lg border border-[#dce3ed] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">子块 {index + 1}</span><div className="flex gap-2"><Button size="small" disabled={disabled || index === 0} onClick={() => move(index, -1)}>前移</Button><Button size="small" disabled={disabled || index === value.blocks.length - 1} onClick={() => move(index, 1)}>后移</Button><Button size="small" danger disabled={disabled} onClick={() => onChange({ ...value, blocksChanged: true, blocks: value.blocks.filter((_, i) => i !== index) })}>删除</Button></div></div>
      <Form.Item label="标题" htmlFor={`notice-block-${index}-title`} validateStatus={noticeTitleLength(block.title ?? "") > NOTICE_TITLE_MAX_CHARACTERS || validateBlocks && blockMissingField(block) === "title" ? "error" : undefined} help={noticeTitleLength(block.title ?? "") > NOTICE_TITLE_MAX_CHARACTERS ? "历史标题超过新限制，请主动修改至上限内后再保存公告子块。" : validateBlocks && blockMissingField(block) === "title" ? "请填写子块标题" : undefined} extra={<span>{noticeTitleLength(block.title ?? "")} / {NOTICE_TITLE_MAX_CHARACTERS}</span>} className="!mb-2 min-w-0">
        <Input id={`notice-block-${index}-title`} aria-invalid={noticeTitleLength(block.title ?? "") > NOTICE_TITLE_MAX_CHARACTERS || validateBlocks && blockMissingField(block) === "title"} aria-label={`子块${index + 1}标题`} disabled={disabled} value={block.title ?? ""} onChange={e => { const next = e.target.value; const count = noticeTitleLength(next); if (count <= NOTICE_TITLE_MAX_CHARACTERS || count < noticeTitleLength(block.title ?? "")) updateBlock(index, { title: next }); }} />
      </Form.Item>
      <Form.Item label="内容" htmlFor={`notice-block-${index}-content`} validateStatus={validateBlocks && blockMissingField(block) === "content" ? "error" : undefined} help={validateBlocks && blockMissingField(block) === "content" ? "请填写子块正文" : undefined} className="!mb-2 min-w-0">
        <Input.TextArea id={`notice-block-${index}-content`} aria-invalid={validateBlocks && blockMissingField(block) === "content"} aria-label={`子块${index + 1}内容`} disabled={disabled} value={block.content ?? ""} onChange={e => updateBlock(index, { content: e.target.value })} />
      </Form.Item>
      <details className="rounded-lg border border-[#dce3ed] p-3">
      <summary className="cursor-pointer text-sm font-medium">正文自定义样式（选填）</summary>
      <p className="mt-3 text-sm text-[#536781]">不设置时使用前台默认样式。自定义样式仅作用于正文。</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="text-sm">正文基准字号<InputNumber<number> aria-label={`子块${index + 1}字号`} className="w-full" disabled={disabled} min={0} suffix="px" value={fontSizeNumber(block.font_size)} onChange={v => { if (v === null || v >= 0) updateBlock(index, { font_size: v === null ? null : `${v}px` }); }} /><span className="mt-1 block text-xs text-[#536781]">前台默认字号：PC端16px，Touch端13px。</span></label>
        <label className="text-sm">字体颜色<div className="mt-1"><ColorPicker aria-label={`子块${index + 1}颜色`} disabled={disabled} value={block.font_color || undefined} format="hex" defaultFormat="hex" disabledAlpha allowClear showText={color => color.toHexString()} onChange={color => updateBlock(index, { font_color: color.toHexString() })} onClear={() => updateBlock(index, { font_color: null })} /></div></label>
        <label className="text-sm">字体粗细<Select aria-label={`子块${index + 1}粗细`} className="w-full" classNames={{ popup: { root: styles.listPopup } }} disabled={disabled} allowClear value={block.font_weight ?? undefined} options={[{value:"normal",label:"常规"},{value:"bold",label:"粗体"}]} onChange={v => updateBlock(index, { font_weight: v ?? null })} /></label>
      </div>
      </details>
    </div>)}
  </section>;
}
