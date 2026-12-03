import "server-only";

/**
 * Minimal client for the WhatsApp Business Cloud API (Meta). The host is fixed (no user-supplied URLs, so no SSRF);
 * only the test suite may point it at a local mock, and never in production.
 */
// Meta retires each Graph API version about 2 years after release. Override with WHATSAPP_API_VERSION (e.g. "v27.0")
// to upgrade without a code change; only a plain "vNN.N" value is accepted.
const VERSION = /^v\d{2}\.\d$/.test(process.env.WHATSAPP_API_VERSION ?? "") ? process.env.WHATSAPP_API_VERSION! : "v26.0";
const base = () =>
  process.env.NODE_ENV !== "production" && process.env.WHATSAPP_API_BASE ? process.env.WHATSAPP_API_BASE : "https://graph.facebook.com";

export type ApiResult = { ok: true; id?: string } | { ok: false; error: string };

/** Never let a token or a long upstream message leak into the database or the UI. */
function clean(msg: unknown, token: string) {
  let s = typeof msg === "string" ? msg : "Request failed";
  if (token) s = s.split(token).join("***");
  return s.replace(/\s+/g, " ").slice(0, 200);
}

async function call(path: string, token: string, init: RequestInit & { json?: unknown } = {}) {
  const res = await fetch(`${base()}/${VERSION}/${path}`, {
    method: init.json ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, ...(init.json ? { "Content-Type": "application/json" } : {}) },
    body: init.json ? JSON.stringify(init.json) : undefined,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: number }; messages?: { id?: string }[] } & Record<string, unknown>;
  return { res, data };
}

/** Checks the Phone number ID + token with Meta and returns the business' verified name and number. */
export async function verifyCredentials(phoneNumberId: string, token: string):
  Promise<{ ok: true; name: string; phone: string } | { ok: false; error: string }> {
  try {
    const { res, data } = await call(`${phoneNumberId}?fields=verified_name,display_phone_number`, token);
    if (!res.ok) return { ok: false, error: clean(data.error?.message, token) };
    return { ok: true, name: String(data.verified_name ?? "").slice(0, 120), phone: String(data.display_phone_number ?? "").slice(0, 40) };
  } catch { return { ok: false, error: "Could not reach WhatsApp. Check your internet and try again." }; }
}

export async function sendText(phoneNumberId: string, token: string, to: string, body: string): Promise<ApiResult> {
  try {
    const { res, data } = await call(`${phoneNumberId}/messages`, token, {
      json: { messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { preview_url: false, body } },
    });
    return res.ok ? { ok: true, id: data.messages?.[0]?.id } : { ok: false, error: clean(data.error?.message, token) };
  } catch { return { ok: false, error: "Network error" }; }
}

/** Template message with ONE body variable ({{1}}). Template variables cannot contain line breaks, so lines are joined. */
export async function sendTemplate(phoneNumberId: string, token: string, to: string, template: string, lang: string, text: string): Promise<ApiResult> {
  const param = text.replace(/[\r\n\t]+/g, "  |  ").replace(/ {5,}/g, "    ").slice(0, 1000);
  try {
    const { res, data } = await call(`${phoneNumberId}/messages`, token, {
      json: {
        messaging_product: "whatsapp", to, type: "template",
        template: { name: template, language: { code: lang }, components: [{ type: "body", parameters: [{ type: "text", text: param }] }] },
      },
    });
    return res.ok ? { ok: true, id: data.messages?.[0]?.id } : { ok: false, error: clean(data.error?.message, token) };
  } catch { return { ok: false, error: "Network error" }; }
}
