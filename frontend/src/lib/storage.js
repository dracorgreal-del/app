// Local browser storage helpers with a namespaced key.
const NS = "jarvis-os";

export const storage = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(`${NS}:${key}`);
      return v == null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`${NS}:${key}`, JSON.stringify(value));
    } catch {
      /* ignore quota */
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(`${NS}:${key}`);
    } catch {
      /* ignore */
    }
  },
};

export function ensureSessionId() {
  let sid = storage.get("session-id");
  if (!sid) {
    sid =
      (crypto.randomUUID && crypto.randomUUID()) ||
      `s-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    storage.set("session-id", sid);
  }
  return sid;
}
