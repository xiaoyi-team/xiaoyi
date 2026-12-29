import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Picker } from "../../../pages/Login";

type DatePart = "month" | "day";

function BirthdayPicker({ type, month, anchor, onChoose, onClose, onDismiss }: {
  type: DatePart;
  month: number | null;
  anchor: HTMLButtonElement;
  onChoose: (value: string) => void;
  onClose: () => void;
  onDismiss: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const popover = ref.current!;
    const section = popover.querySelector<HTMLElement>(".figma-auth-picker")!;
    function place() {
      const margin = 12, gap = 6;
      const mobile = window.innerWidth < 1024;
      const nativeWidth = mobile ? 310 : 448;
      const scale = Math.min(mobile ? 365.14 / 310 : 1, (window.innerWidth - margin * 2) / nativeWidth);
      const width = nativeWidth * scale;
      const field = anchor.getBoundingClientRect();
      const scrollTop = section.scrollTop;
      popover.style.setProperty("--account-picker-scale", String(scale));
      popover.style.setProperty("--account-picker-max-height", "9999px");
      const naturalHeight = section.offsetHeight * scale;
      const below = Math.max(0, window.innerHeight - margin - field.bottom - gap);
      const above = Math.max(0, field.top - margin - gap);
      const side = below >= naturalHeight || below >= above ? "below" : "above";
      const available = Math.min(window.innerHeight - margin * 2, side === "below" ? below : above);
      popover.style.setProperty("--account-picker-max-height", `${available / scale}px`);
      const height = section.offsetHeight * scale;
      const left = Math.max(margin, Math.min(field.left, window.innerWidth - margin - width));
      const top = Math.max(margin, Math.min(side === "below" ? field.bottom + gap : field.top - gap - height,
        window.innerHeight - margin - height));
      Object.assign(popover.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`, visibility: "visible" });
      popover.style.setProperty("--account-picker-arrow-left", `${Math.max(12, Math.min(width - 20, field.left + field.width / 2 - left - 4))}px`);
      popover.dataset.side = side;
      section.scrollTop = scrollTop;
    }
    function scroll(event: Event) { if (!popover.contains(event.target as Node)) place(); }
    popover.showPopover();
    place();
    section.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", scroll, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", scroll, true);
      if (popover.matches(":popover-open")) popover.hidePopover();
    };
  }, [anchor, type]);
  return createPortal(<div ref={ref} popover="auto" className="account-date-popover"
    onToggle={event => { if (event.newState === "closed") onDismiss(); }}>
    <Picker type={type} month={month} modal={false} onChoose={onChoose} onClose={onClose} />
  </div>, document.body);
}

export default function AccountBirthdayField({ value, onChange, disabled = false }: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [picker, setPicker] = useState<{ type: DatePart; anchor: HTMLButtonElement } | null>(null);
  const [month = "", day = ""] = value.split("-");
  function closePicker() {
    picker?.anchor.focus();
    setPicker(null);
  }
  function choose(option: string) {
    if (picker?.type === "month") {
      const nextMonth = Number(option.replace("月", ""));
      const lastDay = new Date(2000, nextMonth, 0).getDate();
      const nextDay = Number(day) > lastDay ? "" : day;
      onChange(`${String(nextMonth).padStart(2, "0")}-${nextDay}`);
    } else {
      onChange(`${month}-${String(Number(option)).padStart(2, "0")}`);
    }
    closePicker();
  }
  return <div className="account-birthday" role="group" aria-label="生日">
    <button type="button" aria-label="选择生日月份" aria-haspopup="dialog" aria-expanded={picker?.type === "month"}
      disabled={disabled} onClick={event => setPicker({ type: "month", anchor: event.currentTarget })}>
      {month ? `${month} 月` : "月份"}<span className="account-birthday__arrow" aria-hidden="true" />
    </button>
    <button type="button" aria-label="选择生日日期" aria-haspopup="dialog" aria-expanded={picker?.type === "day"}
      disabled={disabled} onClick={event => setPicker({ type: "day", anchor: event.currentTarget })}>
      {day ? `${day} 日` : "日期"}<span className="account-birthday__arrow" aria-hidden="true" />
    </button>
    {picker && <BirthdayPicker key={picker.type} type={picker.type} anchor={picker.anchor} month={Number(month) || null}
      onChoose={choose} onClose={closePicker} onDismiss={() => setPicker(current => current === picker ? null : current)} />}
  </div>;
}
