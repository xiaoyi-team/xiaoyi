import { DatePicker, Form, Input, Switch } from "antd";
import type { FormInstance } from "antd";

export type DateValue = { format: (format: string) => string; year: () => number };
export type Values = { title: string; content: string; is_popup: boolean; status: boolean; effective_start_at?: DateValue | null; effective_end_at?: DateValue | null };
// eslint-disable-next-line react-refresh/only-export-components
export const toBeijing = (value: DateValue) => `${value.format("YYYY-MM-DDTHH:mm:ss")}+08:00`;
const noteClass = "mt-1.5 text-[13px] leading-5 text-[#8a96a8]";

export function AnnouncementFormFields({ form, editing = false }: { form: FormInstance<Values>; editing?: boolean }) {
  const content = Form.useWatch("content", form) || "";
  const title = Form.useWatch("title", form) || "";
  const bytes = new TextEncoder().encode(content).length;
  return <>
          <section aria-labelledby="announcement-content" className="space-y-4 rounded-xl border border-[#dce3ed] bg-white p-4 sm:p-6">
            <h2 id="announcement-content" className="text-lg font-semibold text-[#263652]">公告内容</h2>
            <Form.Item label="公告标题" name="title" required className="!mb-0" extra={<div className={editing ? "text-right text-xs text-[#8a96a8]" : "text-right"}>{Array.from(title.trim()).length} / {editing ? "200字符" : "200 字符"}</div>} rules={[{ validator: (_, value: string | undefined) => { const count = Array.from((value || "").trim()).length; return count >= 1 && count <= 200 ? Promise.resolve() : Promise.reject(new Error("标题去除首尾空白后须为 1～200 个字符。")); } }]}><Input aria-label="公告标题" placeholder="请输入公告标题" /></Form.Item>
            <Form.Item label="公告正文" required className="!mb-0">
                <Form.Item name="content" noStyle rules={[{ validator: (_, value: string | undefined) => !value?.trim() ? Promise.reject(new Error("请输入公告正文。")) : new TextEncoder().encode(value).length > 65535 ? Promise.reject(new Error("正文不能超过 65535 UTF-8 字节。")) : Promise.resolve() }]}><Input.TextArea aria-label="公告正文" rows={8} placeholder="请输入公告正文" /></Form.Item>
                <div className={editing ? "text-right text-xs text-[#8a96a8]" : "mt-1.5 text-right text-[13px] leading-5 text-[#8a96a8]"}>
                  {editing ? `${bytes} / 65535字节` : `${bytes} / 65535 UTF-8 字节`}
                </div>
            </Form.Item>
          </section>
          <section aria-labelledby="announcement-settings" className="space-y-4 rounded-xl border border-[#dce3ed] bg-white p-4 sm:p-6">
            <h2 id="announcement-settings" className="text-lg font-semibold text-[#263652]">展示设置</h2>
            <Form.Item label="弹窗候选" className="!mb-0"><Form.Item name="is_popup" valuePropName="checked" noStyle><Switch aria-label="弹窗候选" /></Form.Item><p className={`${noteClass} mb-2`}>开启后，生效公告可作为首页弹窗候选。</p></Form.Item>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2" onKeyDown={(event) => {
              // The picker handles Enter first. Cancel only its native form submission.
              if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
            }}>
              <Form.Item label="生效开始时间" name="effective_start_at" required={editing} className="!mb-0 min-w-0" extra={!editing && <span className={noteClass}>留空表示立即生效。</span>} rules={[{ validator: (_, value: DateValue | null) => !value ? (editing ? Promise.reject(new Error("请选择生效开始时间")) : Promise.resolve()) : value.year() >= 1000 && value.year() <= 9999 ? Promise.resolve() : Promise.reject(new Error("年份须在1000～9999之间")) }]}><DatePicker aria-label="生效开始时间（北京时间）" showTime className="w-full" /></Form.Item>
              <Form.Item label="生效结束时间" name="effective_end_at" dependencies={["effective_start_at"]} className="!mb-0 min-w-0" extra={<span className={noteClass}>留空表示长期有效。</span>} rules={[({ getFieldValue }) => ({ validator: (_, value: DateValue | null) => { const start = getFieldValue("effective_start_at") as DateValue | null; if (value && (value.year() < 1000 || value.year() > 9999)) return Promise.reject(new Error("年份须在 1000～9999 之间。")); return value && start && Date.parse(toBeijing(value)) <= Date.parse(toBeijing(start)) ? Promise.reject(new Error("结束时间必须晚于开始时间。")) : Promise.resolve(); } })]}><DatePicker aria-label="生效结束时间（北京时间）" showTime className="w-full" /></Form.Item>
            </div>
            {!editing && <Form.Item label="启用状态" className="!mb-0"><Form.Item name="status" valuePropName="checked" noStyle><Switch aria-label="启用状态" /></Form.Item><p className={noteClass}>停用的公告不会进入前台展示列表。</p></Form.Item>}
          </section>
  </>;
}
