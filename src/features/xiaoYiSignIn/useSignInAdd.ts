import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { addSignIn, type SignInAddResponse } from "./sign-in-add";
import { getSignInCalendar, type SignCalendarResponse } from "./sign-in-calendar";
import type { SignInStat } from "./sign-in-stat";
import { getBeijingDate } from "./sign-in-dates";
import { signInCalendarOptions } from "./useSignInCalendar";
import { AWARD_LIST_QUERY_KEY, beginSignInWrite, CALENDAR_QUERY_PREFIX, shareSignInRefresh, STAT_QUERY_KEY } from "./sign-in-query-sync";

export type SignInAddStatus = "idle" | "submitting" | "success" | "pending-verification" |
  "verification-failed" | "failed" | "verified-signed" | "verified-not-signed";

type AuthSession = Pick<ReturnType<typeof useAuth>, "initializing" | "isAuthenticated" | "user" | "isIdentityCurrent">;
type Operation = { id: number; requestDate: string; settledDate: string | null };
type RefreshState = { pending: boolean; statError: unknown; calendarError: unknown; awardError: unknown };
type State = {
  status: SignInAddStatus;
  result: SignInAddResponse | null;
  error: unknown;
  operation: Operation | null;
  verificationError: unknown;
  verifying: boolean;
  refresh: RefreshState;
};
type Snapshot = State & { owner: AuthSession };
type Work = { owner: AuthSession; controller: AbortController; operation: Operation };
const REQUEST_TIMEOUT_MS = 15_000;

function initialState(): State {
  return { status: "idle", result: null, error: null, operation: null,
    verificationError: null, verifying: false,
    refresh: { pending: false, statError: null, calendarError: null, awardError: null } };
}
function requiresVerification(status: SignInAddStatus) {
  return status === "pending-verification" || status === "verification-failed";
}
function isDefiniteRejection(error: unknown) {
  return error instanceof ApiError && [401, 403, 422].includes(error.status);
}

async function withDeadline<T>(controller: AbortController, request: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error("签到请求超时，结果待核实。"));
    }, REQUEST_TIMEOUT_MS);
  });
  try {
    return await Promise.race([request(), deadline]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export function useSignInAdd(todayDate: string) {
  const { initializing, isAuthenticated, user, isIdentityCurrent } = useAuth();
  const session = useMemo(() => ({ initializing, isAuthenticated, user, isIdentityCurrent }),
    [initializing, isAuthenticated, user, isIdentityCurrent]);
  const queryClient = useQueryClient();
  const [snapshot, setSnapshot] = useState<Snapshot>(() => ({ ...initialState(), owner: session }));
  const stateRef = useRef(snapshot);
  const ownerRef = useRef<AuthSession | null>(null);
  const sequence = useRef(0);
  const workRef = useRef<Work | null>(null);
  const controllers = useRef(new Set<AbortController>());
  const writes = useRef(new Set<ReturnType<typeof beginSignInWrite>>());
  const previousOperations = useRef(new Map<number, { operation: Operation; signed: boolean | null; checking: boolean }>());
  const mutation = useMutation({
    mutationKey: ["xiaoYiSignIn", "add"],
    mutationFn: (work: Work) => addSignIn(work.controller.signal, () => isCurrent(work.owner)),
    retry: false,
    networkMode: "always",
    gcTime: 0,
  });

  useLayoutEffect(() => {
    ownerRef.current = session;
    const activeControllers = controllers.current;
    const activeWrites = writes.current;
    const oldOperations = previousOperations.current;
    return () => {
      ownerRef.current = null;
      for (const controller of activeControllers) controller.abort();
      activeControllers.clear();
      for (const finish of activeWrites) finish(undefined, false);
      activeWrites.clear();
      oldOperations.clear();
      workRef.current = null;
    };
  }, [session]);

  function isCurrent(owner: AuthSession) {
    return ownerRef.current === owner && !owner.initializing && owner.isAuthenticated &&
      owner.user !== null && owner.isIdentityCurrent();
  }
  function readState(): State {
    return stateRef.current.owner === session ? stateRef.current : initialState();
  }
  function publish(owner: AuthSession, next: State) {
    if (!isCurrent(owner)) return;
    const value = { ...next, owner };
    stateRef.current = value;
    setSnapshot(value);
  }
  function isActive(owner: AuthSession, id: number) {
    return isCurrent(owner) && readState().operation?.id === id;
  }
  function remember(operation: Operation) {
    previousOperations.current.set(operation.id, { operation, signed: null, checking: false });
    while (previousOperations.current.size > 5) {
      const first = previousOperations.current.keys().next().value;
      if (first === undefined) break;
      previousOperations.current.delete(first);
    }
  }

  async function refreshQuery(queryKey: readonly string[], owner: AuthSession, clearCached = false, yearMonth?: string): Promise<unknown> {
    if (!isCurrent(owner)) return null;
    const statDeadline = queryKey === STAT_QUERY_KEY ? new AbortController() : undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        const error = new Error("签到数据同步超时。");
        reject(error);
        statDeadline?.abort(error);
      }, REQUEST_TIMEOUT_MS);
    });
    try {
      await Promise.race([
        shareSignInRefresh(queryClient, queryKey, () => isCurrent(owner), async () => {
          const filter = { queryKey, exact: true } as const;
          const options = { throwOnError: true, cancelRefetch: false } as const;
          const refresh = clearCached
            ? queryClient.resetQueries(filter, options)
            : queryClient.invalidateQueries({ ...filter, refetchType: "active" }, options);
          if (yearMonth) {
            // If the user switched months during the POST, the write month may have no observer.
            await Promise.all([refresh, queryClient.fetchQuery(signInCalendarOptions(queryClient, yearMonth, owner))]);
          } else {
            await refresh;
            if (queryClient.getQueryData(queryKey) === undefined || queryClient.getQueryState(queryKey)?.fetchStatus === "paused") {
              throw new Error("签到数据未同步。");
            }
          }
        }, { owner, signal: statDeadline?.signal }),
        deadline,
      ]);
      return null;
    } catch (error) {
      return error;
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  async function refreshData(date: string, owner: AuthSession, operationId: number, clearCached = false) {
    if (!isCurrent(owner)) return;
    if (isActive(owner, operationId)) publish(owner, { ...readState(), refresh: { ...initialState().refresh, pending: true } });
    const yearMonth = date.slice(0, 7);
    const [statError, calendarError, awardError] = await Promise.all([
      refreshQuery(STAT_QUERY_KEY, owner, clearCached),
      refreshQuery([...CALENDAR_QUERY_PREFIX, yearMonth], owner, clearCached, yearMonth),
      refreshQuery(AWARD_LIST_QUERY_KEY, owner, clearCached),
    ]);
    if (isActive(owner, operationId)) publish(owner, { ...readState(), refresh: { pending: false, statError, calendarError, awardError } });
  }

  async function verifyOld(operation: Operation, owner: AuthSession) {
    const entry = previousOperations.current.get(operation.id);
    if (!entry || entry.checking || entry.signed === true || !isCurrent(owner)) return;
    entry.checking = true;
    const controller = new AbortController();
    controllers.current.add(controller);
    try {
      const data = await withDeadline(controller, () => getSignInCalendar(
        { yearMonth: operation.requestDate.slice(0, 7) }, controller.signal, () => isCurrent(owner)));
      if (!isCurrent(owner)) return;
      const record = data.list.find(item => item.day === Number(operation.requestDate.slice(-2)));
      const old = previousOperations.current.get(operation.id);
      if (old && record?.is_signed === true) {
        old.signed = true;
        void refreshQuery([...CALENDAR_QUERY_PREFIX, operation.requestDate.slice(0, 7)], owner);
      }
    } catch { /* An absent or failed read leaves the old operation unresolved. */ }
    finally {
      entry.checking = false;
      controllers.current.delete(controller);
    }
  }

  function prepareForToday() {
    const current = readState();
    if (!isCurrent(session)) return false;
    if (!current.operation || current.operation.requestDate === getBeijingDate(new Date())) {
      const old = Array.from(previousOperations.current.values()).find(entry => entry.signed !== true && !entry.checking);
      if (old) void verifyOld(old.operation, session);
      return false;
    }
    if (current.status === "submitting" || requiresVerification(current.status)) {
      remember(current.operation);
      if (requiresVerification(current.status)) void verifyOld(current.operation, session);
    }
    if (workRef.current?.operation.id === current.operation.id) workRef.current = null;
    publish(session, initialState());
    return true;
  }

  useLayoutEffect(() => {
    // Move the old operation out of the current entry as soon as the business date changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    prepareForToday();
    // The page updates todayDate at midnight, on focus and when it becomes visible.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayDate, session]);

  function nextOperationId() { return ++sequence.current; }

  async function submitSignIn(id = nextOperationId()): Promise<SignInAddResponse | null> {
    prepareForToday();
    if (!isCurrent(session) || workRef.current || requiresVerification(readState().status)) return null;
    const operation: Operation = { id, requestDate: getBeijingDate(new Date()), settledDate: null };
    const work: Work = { owner: session, controller: new AbortController(), operation };
    workRef.current = work;
    controllers.current.add(work.controller);
    const finishWrite = beginSignInWrite(queryClient);
    writes.current.add(finishWrite);
    publish(session, { ...initialState(), status: "submitting", operation });
    try {
      const result = await withDeadline(work.controller, () => mutation.mutateAsync(work));
      if (!isCurrent(session)) return null;
      const month = result.sign_date.slice(0, 7);
      const cachedStat = queryClient.getQueryData<{ stat: SignInStat }>(STAT_QUERY_KEY)?.stat;
      const cachedCalendar = queryClient.getQueryData<{ calendar: SignCalendarResponse }>([...CALENDAR_QUERY_PREFIX, month])?.calendar;
      const cachedDay = cachedCalendar?.list.find(day => day.day === Number(result.sign_date.slice(-2)));
      const needsReconciliation = result.biz_code !== "SIGN_001" || cachedDay?.is_signed === false ||
        (cachedStat !== undefined && (cachedStat.total_days !== result.total_days || cachedStat.continue_days !== result.continue_days));
      finishWrite(needsReconciliation ? month : undefined);
      const settledOperation = { ...operation, settledDate: getBeijingDate(new Date()) };
      if (isActive(session, id)) {
        publish(session, { ...initialState(), status: "success", result, operation: settledOperation });
        if (needsReconciliation) await refreshData(result.sign_date, session, id, true);
        return isActive(session, id) ? result : null;
      }
      previousOperations.current.delete(id);
      if (needsReconciliation) void refreshData(result.sign_date, session, id, true);
      return null;
    } catch (error) {
      if (isActive(session, id)) {
        const settledOperation = { ...operation, settledDate: getBeijingDate(new Date()) };
        publish(session, { ...initialState(), operation: settledOperation, error,
          status: isDefiniteRejection(error) ? "failed" : "pending-verification" });
        prepareForToday();
      } else if (isCurrent(session) && previousOperations.current.has(id)) {
        void verifyOld(operation, session);
      }
      return null;
    } finally {
      finishWrite(undefined, isCurrent(session));
      writes.current.delete(finishWrite);
      controllers.current.delete(work.controller);
      if (workRef.current === work) workRef.current = null;
    }
  }

  async function verifyPendingSignIn(): Promise<boolean | null> {
    if (prepareForToday()) return null;
    const current = readState();
    if (!isCurrent(session) || workRef.current || !requiresVerification(current.status) || !current.operation) return null;
    const operation = current.operation;
    const work: Work = { owner: session, controller: new AbortController(), operation };
    workRef.current = work;
    controllers.current.add(work.controller);
    publish(session, { ...current, verifying: true, verificationError: null });
    try {
      const data = await withDeadline(work.controller, () => getSignInCalendar(
        { yearMonth: operation.requestDate.slice(0, 7) }, work.controller.signal, () => isCurrent(session)));
      if (!isCurrent(session)) return null;
      const record = data.list.find(item => item.day === Number(operation.requestDate.slice(-2)));
      if (typeof record?.is_signed !== "boolean") throw new Error("原操作日期的签到状态无法核实。");
      if (!isActive(session, operation.id) || operation.requestDate !== getBeijingDate(new Date())) {
        const old = previousOperations.current.get(operation.id);
        if (old && record.is_signed) {
          old.signed = true;
          void refreshQuery([...CALENDAR_QUERY_PREFIX, operation.requestDate.slice(0, 7)], session);
        }
        return record.is_signed;
      }
      publish(session, { ...readState(), status: record.is_signed ? "verified-signed" : "verified-not-signed",
        verifying: false, verificationError: null });
      if (record.is_signed) await refreshData(operation.requestDate, session, operation.id, true);
      return isActive(session, operation.id) ? record.is_signed : null;
    } catch (verificationError) {
      if (isActive(session, operation.id)) publish(session, { ...readState(), status: "verification-failed", verifying: false, verificationError });
      return null;
    } finally {
      controllers.current.delete(work.controller);
      if (workRef.current === work) workRef.current = null;
    }
  }

  async function refreshSignInData(): Promise<boolean> {
    if (prepareForToday()) return false;
    const current = readState();
    const date = current.result?.sign_date ?? (current.status === "verified-signed" ? current.operation?.requestDate : null);
    if (!isCurrent(session) || workRef.current || !date || !current.operation) return false;
    await refreshData(date, session, current.operation.id);
    const { statError, calendarError, awardError } = readState().refresh;
    return isActive(session, current.operation.id) && !statError && !calendarError && !awardError;
  }
  function cancelSignIn() { if (workRef.current?.owner === session) workRef.current.controller.abort(); }
  function reset(): boolean {
    if (!isCurrent(session) || workRef.current || requiresVerification(readState().status)) return false;
    mutation.reset();
    publish(session, initialState());
    return true;
  }
  const visible = snapshot.owner === session ? snapshot : initialState();
  return { status: visible.status, result: visible.result, error: visible.error, operation: visible.operation,
    verifying: visible.verifying, verificationError: visible.verificationError, refresh: visible.refresh,
    submitSignIn, verifyPendingSignIn, refreshSignInData, cancelSignIn, reset, prepareForToday, nextOperationId };
}
