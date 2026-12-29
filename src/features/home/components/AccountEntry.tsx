import { validateNickname, NICKNAME_RULE_TEXT } from "../../../auth/nickname";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../../../auth/AuthContext";
import { getAuthorizationHeader } from "../../../api/client";
import { getCurrentUserApi, setBirthdayApi, setNicknameApi, validateBirthday } from "../../../api/auth";
import { saveProfileChanges, type ProfileSaveCheckpoint } from "../../../auth/saveProfileChanges";
import Login from "../../../pages/Login";
import AccountBirthdayField from "./AccountBirthdayField";
import "./AccountEntry.css";

function AccountIcon({ name }: { name: "edit" | "check" | "exit" | "chevron" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {name === "edit" ? <><path d="m15 4 5 5M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18Z"/><path d="m4 20 4-2-3-3"/></>
      : name === "check" ? <path d="m5 12 4 4L19 6"/>
      : name === "exit" ? <><path d="M10 4H4v16h6M9 12h12m-4-4 4 4-4 4"/></>
      : <path d="m6 14 6-6 6 6"/>}
  </svg>;
}

function Modal({ children, onClose, login = false }: { children: ReactNode; onClose: () => void; login?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [sceneScale, setSceneScale] = useState(() => Math.min(window.innerWidth / 667, window.innerHeight / 375));
  useEffect(() => {
    const resize = () => setSceneScale(Math.min(window.innerWidth / 667, window.innerHeight / 375));
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(<dialog ref={ref} style={{ "--account-dialog-scale": sceneScale } as CSSProperties} className={`account-modal${login ? " account-modal--login" : ""}`} aria-label={login ? "登录" : "账号确认"}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    {!login && <span className="account-modal__star" aria-hidden="true" />}{children}
  </dialog>, document.body);
}

export default function AccountEntry() {
  const { initializing, user, isAuthenticated } = useAuth();
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2000);
    return () => clearTimeout(timer);
  }, [notice]);
  const identity = getAuthorizationHeader() ?? "guest";
  return <><AccountControls key={identity} ready={!initializing} profile={typeof user === "object" ? user : null} authenticated={isAuthenticated} onLogout={() => setNotice("已退出登录")} /><p className="account-toast" role="status">{notice}</p></>;
}

function AccountControls({ ready, profile, authenticated, onLogout }: {
  ready: boolean; profile: Exclude<ReturnType<typeof useAuth>["user"], string>; authenticated: boolean;
  onLogout: () => void;
}) {
  const { logout, refreshUser, isIdentityCurrent } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"view" | "edit" | "save" | "discard" | "exhausted" | "logout" | "login">("view");
  const [nickname, setNickname] = useState("");
  const [birthday, setBirthday] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  const saveCheckpoint = useRef<ProfileSaveCheckpoint>({});
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const name = profile?.nickname || "已登录用户";
  const savedBirthday = profile?.birthday?.slice(5, 10) ?? "";
  const remaining = typeof profile?.nickname_remain === "number" ? profile.nickname_remain : null;
  const rename = nickname !== (profile?.nickname ?? "");
  const dirty = rename || birthday !== savedBirthday;
  const editing = mode === "edit" || mode === "save" || mode === "discard" || mode === "exhausted";
  const [birthMonth = "", birthDay = ""] = birthday.split("-");
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (target instanceof Element && target.closest('.account-date-popover')) return;
      if (trigger.current?.contains(target) || root.current?.querySelector('.account-bubble')?.contains(target) || lock.current) return;
      if (mode === "view") setOpen(false);
      else if (mode === "edit") {
        if (dirty) setMode("discard");
        else { setMode("view"); setOpen(false); }
      }
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, mode, dirty]);
  useEffect(() => {
    if (message !== "资料已保存") return;
    const timeout = window.setTimeout(() => setMessage(""), 2000);
    return () => clearTimeout(timeout);
  }, [message]);

  function edit() {
    saveCheckpoint.current = {};
    setNickname(profile?.nickname ?? "");
    setBirthday(savedBirthday);
    setMode("edit");
    setMessage("");
  }
  function closeEditor() {
    if (dirty) setMode("discard");
    else { setMode("view"); setOpen(false); }
  }
  function discard() {
    setNickname(profile?.nickname ?? ""); setBirthday(savedBirthday);
    saveCheckpoint.current = {};
    setMessage(""); setMode("view"); setOpen(false);
  }
  function confirmSave() {
    try {
      if (rename) validateNickname(nickname);
      if (birthday !== savedBirthday) validateBirthday({ month: Number(birthMonth), day: Number(birthDay) });
    } catch(error) { setMessage(error instanceof Error ? error.message : '资料格式不正确'); return; }
    if (!dirty) { setMode('view'); return; }
    if (rename && remaining === 0) { setMode('exhausted'); return; }
    setMode('save');
  }
  async function save() {
    if (lock.current || !isIdentityCurrent()) return;
    lock.current = true; setBusy(true); setMessage("");
    const current = isIdentityCurrent;
    try {
      // Finish any account-card refresh already in flight before writing fields.
      await refreshUser();
      if (!current()) return;
      await saveProfileChanges({ nickname: profile?.nickname ?? "", birthday: savedBirthday }, { nickname, birthday }, saveCheckpoint.current, {
        isCurrent: current,
        readProfile: async () => {
          const user = await getCurrentUserApi(undefined, current);
          if (!user || typeof user !== "object") throw new Error("用户资料暂时不可用，请稍后重试。");
          return user;
        },
        saveNickname: setNicknameApi,
        saveBirthday: setBirthdayApi,
      });
      if (!current()) return;
      await refreshUser();
      if (!current()) return;
      saveCheckpoint.current = {};
      setMode("view"); setMessage("资料已保存");
    } catch (error) {
      if (!current()) return;
      // Reconcile partial success because the existing API saves fields separately.
      try { await refreshUser(); } catch { /* Preserve the draft for retry. */ }
      if (!current()) return;
      const reason = error instanceof Error ? error.message : "保存失败，请重试";
      setMode(/(改名|昵称).*次数.*(用完|用尽|上限)|次数.*(用完|用尽|上限)/.test(reason) ? "exhausted" : "edit");
      setMessage(reason);
    } finally { lock.current = false; setBusy(false); }
  }
  async function exit() {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    onLogout();
    try { await logout(); }
    catch { /* AuthContext clears local credentials even if the server is unavailable. */ }
    finally { lock.current = false; setBusy(false); }
  }

  return <div ref={root} className="account-entry">
    <section id="account-profile-bubble" className={`account-bubble${!authenticated ? " account-bubble--guest" : ""}`} data-open={open} data-editing={editing} inert={!open} aria-hidden={!open} aria-label="账号资料">
      <span className="account-bubble__tail" aria-hidden="true" />
      {!authenticated ? <button className="account-bubble__login" onClick={()=>{setOpen(false);setMode('login');}}><AccountIcon name="exit" /> 登录</button> : <>
        <div className="account-bubble__decor" aria-hidden="true" />
        <form className="account-inline-form" onSubmit={event=>{event.preventDefault();confirmSave();}}>
          {editing ? <>
            <label className="account-inline-form__row"><span>昵称</span><input aria-label="昵称" title={NICKNAME_RULE_TEXT} required value={nickname} disabled={busy} onChange={event=>setNickname(event.target.value)} /></label>
            <button className="account-bubble__edit" type="submit" aria-label="保存资料" disabled={busy || !dirty}><AccountIcon name="check" /></button>
          </> : <>
            <h2 className="account-bubble__name" title={name}>{name}</h2>
            <button className="account-bubble__edit" type="button" aria-label="编辑资料" onClick={edit} disabled={!profile}><AccountIcon name="edit" /></button>
          </>}
          <div className="account-inline-form__row"><span>UID</span><span className="account-inline-form__value">{profile?.uid ?? profile?.username ?? profile?.user_id ?? '—'}</span></div>
          {editing ? <div className="account-inline-form__row"><span>生日</span><AccountBirthdayField value={birthday} disabled={busy} onChange={setBirthday} /></div>
            : <div className="account-inline-form__row"><span>生日</span><span className="account-inline-form__value">{savedBirthday ? `${savedBirthday.slice(0,2)} 月 ${savedBirthday.slice(3)} 日` : '未设置'}</span></div>}
          {mode==='edit' && <button className="account-inline-form__cancel" type="button" onClick={closeEditor}>取消编辑</button>}
        </form>
        <button className="account-bubble__logout" disabled={busy} onClick={()=>{setOpen(false);setMode('logout');}}><AccountIcon name="exit" /> 退出登录</button>
      </>}
    </section>
    <button ref={trigger} className="account-entry__trigger" disabled={!ready || busy} aria-controls="account-profile-bubble" aria-expanded={open} title={authenticated ? name : "暂未登录"}
      onClick={() => {
        if (open && mode==='edit') { closeEditor(); return; }
        if (!open && authenticated && mode==='view') void refreshUser().catch(() => setMessage("资料刷新失败，请稍后重试"));
        setOpen(value => !value);
      }}>
      <span>{ready ? authenticated ? name : "暂未登录" : "加载中…"}</span><span className="account-entry__arrow" data-open={open} aria-hidden="true"><AccountIcon name="chevron" /></span>
    </button>
    <p className="account-entry__status" role="status">{message}</p>
    {mode==='save' && <Modal onClose={()=>{if(!busy)setMode('edit');}}><div className="account-confirm">
      <h2>确认修改资料</h2><p className="account-confirm__question">确定要保存本次修改吗？</p>
      <p className="account-confirm__hint">{rename ? remaining === null ? '昵称可修改次数以服务器返回为准。' : `本次修改后，今年还可修改昵称 ${Math.max(0,remaining-1)} 次。` : '本次仅修改生日，不扣除昵称修改次数。'}</p>
      <div className="account-actions"><button disabled={busy} onClick={()=>setMode('edit')}>取消</button><button disabled={busy} onClick={()=>void save()}>{busy?'保存中…':'确认修改'}</button></div>
    </div></Modal>}
    {mode==='discard' && <Modal onClose={()=>setMode('edit')}><div className="account-confirm"><h2>放弃修改</h2><p className="account-confirm__question">确定要放弃尚未保存的修改吗？</p><p className="account-confirm__hint">已保存的账号资料不会改变。</p><div className="account-actions"><button onClick={()=>setMode('edit')}>继续编辑</button><button onClick={discard}>放弃修改</button></div></div></Modal>}
    {mode==='exhausted' && <Modal onClose={()=>setMode('edit')}><div className="account-confirm"><h2>改名次数已用完</h2><p className="account-confirm__question">今年已修改昵称 5 次。</p><p className="account-confirm__hint">明年 1 月 1 日起可再次修改昵称。<br />你仍可单独修改生日。以服务端时间为准。</p><div className="account-actions"><button onClick={discard}>放弃修改</button><button onClick={()=>setMode('edit')}>返回编辑</button></div></div></Modal>}
    {mode === "logout" && <Modal onClose={() => { if (!busy) setMode("view"); }}><div className="account-confirm"><h2>退出登录</h2><p className="account-confirm__question">确定要退出当前账号吗？</p><p className="account-confirm__hint">退出后，账号内已保存的数据将完整保留，<br />你可以随时重新登录。</p><div className="account-actions"><button disabled={busy} onClick={() => setMode("view")}>取消</button><button disabled={busy} onClick={() => void exit()}>{busy?'退出中…':'确认退出'}</button></div></div></Modal>}
    {mode === "login" && <Modal login onClose={() => setMode("view")}><Login entrance onComplete={() => setMode("view")} onDismiss={() => setMode("view")} /></Modal>}
  </div>;
}
