import { useEffect, useRef, useState } from "react";
import { Alert, Input, Modal } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { NICKNAME_RULE_TEXT } from "../../../../../auth/nickname";
import { useAdminQueryScope } from "../../../query/useAdminQueryScope";
import { changeAdminNickname, validateAdminNickname, type AdminUserStatItem } from "../userStatsService";

export default function NicknameEditor({ target, onClose }: { target: AdminUserStatItem; onClose: () => void }) {
  const scope = useAdminQueryScope();
  const client = useQueryClient();
  const [nickname, setNickname] = useState(target.nickname ?? "");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const completed = useRef(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function save() {
    if (request.current || !scope.isCurrent()) return;
    try {
      if (!completed.current) {
        validateAdminNickname(nickname);
        if (nickname === target.nickname) throw new Error("昵称未变化，请填写新昵称。");
      }
      const controller = new AbortController();
      request.current = controller;
      setBusy(true);
      setError("");
      if (!completed.current) {
        await scope.query(controller.signal, signal => changeAdminNickname({
          user_id: target.user_id, uid: target.uid, new_nickname: nickname, reason,
        }, signal, scope.isCurrent));
        if (!scope.isCurrent() || controller.signal.aborted) return;
        completed.current = true;
        setSaved(true);
      }
      await client.invalidateQueries({ queryKey: scope.key("users", "stats") }, { throwOnError: true });
      if (!scope.isCurrent() || controller.signal.aborted) return;
      toast.success("昵称已修改，不占用用户自主改名次数");
      onClose();
    } catch (failure) {
      if (scope.isCurrent() && !request.current?.signal.aborted) {
        setError(completed.current ? "昵称已保存，但列表刷新失败。请点击刷新列表核对。"
          : failure instanceof Error ? failure.message : "修改失败，请稍后重试。");
      }
    } finally {
      request.current = null;
      if (scope.isCurrent()) setBusy(false);
    }
  }

  return <Modal open title="管理员修改昵称" onCancel={onClose} onOk={() => void save()}
    okText={saved ? "刷新列表" : "保存修改"} cancelText={saved ? "关闭" : "取消"}
    confirmLoading={busy} cancelButtonProps={{ disabled: busy }} closable={!busy}
    maskClosable={!busy} keyboard={!busy}>
    <div className="space-y-4 py-3">
      <p>目标用户 UID：<strong>{target.uid}</strong>（用户ID：{target.user_id}）</p>
      <label className="block"><span className="mb-2 block">新昵称</span>
        <Input aria-label="新昵称" title={NICKNAME_RULE_TEXT} value={nickname} disabled={busy || saved}
          onChange={event => setNickname(event.target.value)} onPressEnter={() => void save()} />
      </label>
      <p className="text-sm text-slate-500">{NICKNAME_RULE_TEXT}允许不同用户重名。</p>
      <label className="block"><span className="mb-2 block">处理备注（选填）</span>
        <Input.TextArea aria-label="处理备注" rows={2} value={reason} disabled={busy || saved}
          onChange={event => setReason(event.target.value)} />
      </label>
      <Alert type="info" showIcon title="管理员修改不占用用户自主改名次数" />
      {error && <Alert type="error" showIcon title={error} />}
    </div>
  </Modal>;
}
