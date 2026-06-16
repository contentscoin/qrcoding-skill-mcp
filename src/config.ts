// Upstream QR Agent Studio (REPO A) production deployment — the brand domain
// (www is the primary; the apex 308-redirects to it, so www avoids a redirect
// hop on proxied POST/PATCH). Override with the QRCODING_BASE_URL env var to
// point the gateway at a different deployment (e.g. a preview URL).
export const DEFAULT_QRCODING_BASE_URL = "https://www.qr-coding.com";

export function getQrcodingBaseUrl(): string {
  return (process.env.QRCODING_BASE_URL ?? DEFAULT_QRCODING_BASE_URL).replace(/\/$/, "");
}

// IndexNow key for THIS gateway host (qrcoding-skill-mcp.vercel.app). Served at
// /<key>.txt by the server so Bing/Yandex/Seznam/Naver can verify host ownership.
// Public by design (the protocol fetches it), so it is committed. scripts/
// indexnow-submit.mjs reads this same value to push the gateway's discovery URLs.
export const INDEXNOW_KEY = "71c2d353baa62f5385d6764dbfab8c86";
