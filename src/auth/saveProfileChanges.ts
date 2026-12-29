import { validateBirthday } from "../api/auth";
import { validateNickname } from "./nickname";

interface Profile { nickname?: string; birthday?: string | null; nickname_remain?: number }
interface Draft { nickname: string; birthday: string }
export interface ProfileSaveCheckpoint { nickname?: string; birthday?: string }
interface Dependencies {
  isCurrent: () => boolean;
  readProfile: () => Promise<Profile>;
  saveNickname: (value: string) => Promise<unknown>;
  saveBirthday: (value: string) => Promise<unknown>;
}

// The existing endpoints save fields separately. Reconcile before every attempt,
// including retries after a response is lost, to avoid spending another rename.
export async function saveProfileChanges(before: Draft, draft: Draft, checkpoint: ProfileSaveCheckpoint, api: Dependencies) {
  const rename = draft.nickname !== before.nickname;
  const changeBirthday = draft.birthday !== before.birthday;
  if (rename) validateNickname(draft.nickname);
  if (changeBirthday) {
    const [month, day] = draft.birthday.split("-").map(Number);
    validateBirthday({ month, day });
  }
  function checkIdentity() {
    if (!api.isCurrent()) throw new Error("登录账号已变化，请重新打开个人资料。");
  }
  checkIdentity();
  const latest = await api.readProfile();
  checkIdentity();
  if (rename && checkpoint.nickname !== draft.nickname && latest.nickname !== draft.nickname) {
    if (latest.nickname_remain === 0) throw new Error("本年度改名次数已用尽，仍可单独保存生日");
    await api.saveNickname(draft.nickname);
    checkIdentity();
    checkpoint.nickname = draft.nickname;
  }
  if (changeBirthday && checkpoint.birthday !== draft.birthday && latest.birthday?.slice(5,10) !== draft.birthday) {
    checkIdentity();
    await api.saveBirthday(`2000-${draft.birthday}`);
    checkIdentity();
    checkpoint.birthday = draft.birthday;
  }
}
