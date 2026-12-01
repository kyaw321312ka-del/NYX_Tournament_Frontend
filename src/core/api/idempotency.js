function fingerprint(payload) {
  return JSON.stringify(payload);
}

export async function getFileFingerprint(file) {
  const contents = await file.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest("SHA-256", contents);
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function createKey() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
    .slice(6, 8)
    .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

function storageKey(scope) {
  return `nyx:idempotency:${scope}`;
}

export function getIdempotencyKey(scope, payload) {
  const key = storageKey(scope);
  const payloadFingerprint = fingerprint(payload);
  const stored = sessionStorage.getItem(key);
  if (stored) {
    try {
      const request = JSON.parse(stored);
      if (request.fingerprint === payloadFingerprint && request.key) {
        return request.key;
      }
    } catch {
      sessionStorage.removeItem(key);
    }
  }

  const idempotencyKey = createKey();
  sessionStorage.setItem(
    key,
    JSON.stringify({ fingerprint: payloadFingerprint, key: idempotencyKey }),
  );
  return idempotencyKey;
}

export function clearIdempotencyKey(scope, idempotencyKey) {
  const key = storageKey(scope);
  const stored = sessionStorage.getItem(key);
  if (!stored) return;

  try {
    if (JSON.parse(stored).key === idempotencyKey) {
      sessionStorage.removeItem(key);
    }
  } catch {
    sessionStorage.removeItem(key);
  }
}
