const operation = "home-announcement:create";
const changeEvent = "announcement-create-review";
export const storageUnavailable = Symbol("storage unavailable");

interface ReviewRecord {
  operation: typeof operation;
  operationId: string;
  adminId: number;
  createdAt: string;
  status: "unknown";
}

function storageKey(adminId: number) {
  return `xiaoyi:${operation}:${adminId}`;
}

export function subscribeToReview(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changeEvent, onChange);
  };
}

export function readReview(adminId: number | null) {
  if (adminId === null) return storageUnavailable;
  try {
    return localStorage.getItem(storageKey(adminId));
  } catch {
    return storageUnavailable;
  }
}

export function parseReview(raw: string, adminId: number): ReviewRecord | null {
  try {
    const record = JSON.parse(raw) as Partial<ReviewRecord> | null;
    if (record?.operation === operation && record.adminId === adminId &&
      typeof record.operationId === "string" && record.operationId.length > 0 &&
      typeof record.createdAt === "string" && Number.isFinite(Date.parse(record.createdAt)) &&
      record.status === "unknown") return record as ReviewRecord;
  } catch {
    // An unreadable record must keep creation locked.
  }
  return null;
}

export function beginReview(adminId: number) {
  if (readReview(adminId) !== null) return null;
  const record: ReviewRecord = {
    operation,
    operationId: Array.from(crypto.getRandomValues(new Uint32Array(4)), part =>
      part.toString(16).padStart(8, "0")).join(""),
    adminId,
    createdAt: new Date().toISOString(),
    status: "unknown",
  };
  const raw = JSON.stringify(record);
  localStorage.setItem(storageKey(adminId), raw);
  window.dispatchEvent(new Event(changeEvent));
  return readReview(adminId) === raw ? record : null;
}

export function clearReview(record: ReviewRecord) {
  const raw = readReview(record.adminId);
  if (typeof raw !== "string" || parseReview(raw, record.adminId)?.operationId !== record.operationId) return false;
  try {
    localStorage.removeItem(storageKey(record.adminId));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(changeEvent));
  return readReview(record.adminId) === null;
}
