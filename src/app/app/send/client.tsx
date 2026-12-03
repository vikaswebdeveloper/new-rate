"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Send, Copy, Check, Share2, Download, Radio, Plug, Lock, CheckCircle2, AlertTriangle, ExternalLink, Info } from "lucide-react";
import clsx from "clsx";
import { useT } from "@/i18n/provider";
import type { Key } from "@/i18n/en";
import { buildMessage } from "@/lib/message";
import { PasswordInput } from "@/components/password-input";
import { connectApi, disconnectApi, startApiSend, sendApiBatch } from "../actions";

type C = { id: string; name: string; phone: string; tags: string[] };
type Progress = { done: number; total: number; sent: number; failed: number; firstError?: string; running: boolean; cancelled: boolean };
type P = { id: string; name: string; unit: string; price: number };
type Mode = "broadcast" | "api";
export type ApiInfo = { name: string | null; phone: string | null; phoneNumberId: string; template: string | null; lang: string };

/** vCard 3.0 of customers (built in the browser; nothing is uploaded). */
function vcard(list: C[]) {
  const clean = (s: string) => s.replace(/[\r\n;,\\]/g, " ").trim();
  return list.map((c) => `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${clean(c.name)}\r\nN:;${clean(c.name)};;;\r\nTEL;TYPE=CELL:+${c.phone}\r\nEND:VCARD`).join("\r\n") + "\r\n";
}

const BC_STEPS = ["send.bc.1", "send.bc.2", "send.bc.3", "send.bc.4"] as const;
const CONNECT_STEPS = ["api.g.1", "api.g.2", "api.g.3", "api.g.4", "api.g.5", "api.g.6"] as const;
const USE_STEPS = ["api.u.1", "api.u.2", "api.u.3", "api.u.4"] as const;

/** Side panel: tells the admin how to connect / use the selected sending method. */
function Guide({ title, steps, note, link }: { title: Key; steps: readonly Key[]; note?: Key; link?: { href: string; label: Key } }) {
  const { t } = useT();
  return (
    <aside className="card h-fit xl:sticky xl:top-24" aria-label={t(title)}>
      <h3 className="flex items-center gap-2 font-semibold"><Info size={17} className="text-brand-600 dark:text-brand-300" />{t(title)}</h3>
      <ol className="mt-4 space-y-3">
        {steps.map((k, i) => (
          <li key={k} className="flex gap-3 text-sm text-slate-600 dark:text-slate-300">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">{i + 1}</span>
            <span>{t(k)}</span>
          </li>
        ))}
      </ol>
      {note && <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">{t(note)}</p>}
      {link && (
        <a href={link.href} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline dark:text-brand-300">
          {t(link.label)}<ExternalLink size={14} />
        </a>
      )}
    </aside>
  );
}

export function SendBox({ shop, customers, products, api, keyReady }: { shop: string; customers: C[]; products: P[]; api: ApiInfo | null; keyReady: boolean }) {
  const { t } = useT();
  const [mode, setMode] = useState<Mode>("broadcast");
  const [selC, setSelC] = useState<Set<string>>(new Set());
  const [selP, setSelP] = useState<Set<string>>(() => new Set(products.map((p) => p.id)));
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<Progress | null>(null);
  const cancel = useRef(false);
  const [pending, start] = useTransition();

  useEffect(() => setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);

  const toggle = (set: Set<string>, id: string, fn: (s: Set<string>) => void) => {
    const n = new Set(set);
    n.has(id) ? n.delete(id) : n.add(id);
    fn(n);
  };
  const groups = useMemo(() => {
    const m = new Map<string, { tag: string; ids: string[] }>();
    for (const c of customers) for (const tg of c.tags) {
      const k = tg.toLowerCase();
      m.set(k, { tag: m.get(k)?.tag ?? tg, ids: [...(m.get(k)?.ids ?? []), c.id] });
    }
    return [...m.values()].sort((a, b) => b.ids.length - a.ids.length || a.tag.localeCompare(b.tag));
  }, [customers]);
  const preview = useMemo(() => buildMessage(products.filter((p) => selP.has(p.id)), shop), [products, selP, shop]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(preview); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
  };
  const share = () => { void navigator.share({ text: preview }).catch(() => {}); };
  const downloadVcf = (list: C[], name: string) => {
    const url = URL.createObjectURL(new Blob([vcard(list)], { type: "text/vcard" }));
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const apiErr = (e: string, detail?: string) => {
    const k = `api.err.${e}` as Key;
    return (e === "meta" && detail ? `${t("api.err.meta")}: ${detail}` : t(k)) || t("common.error");
  };

  const onConnect = (fd: FormData) => start(async () => {
    setErr("");
    const r = await connectApi(fd);
    if (!r.ok) return setErr(apiErr(r.error, r.detail));
    setEditing(false);
  });
  const onDisconnect = () => {
    if (!window.confirm(t("api.disconnect.confirm"))) return;
    start(async () => { await disconnectApi(); setEditing(false); setResult(null); });
  };
  const onSend = () => start(async () => {
    setErr(""); setResult(null); cancel.current = false;
    const first = await startApiSend([...selC], [...selP]);
    if (!first.ok) return setErr(apiErr(first.error));
    const p: Progress = { done: 0, total: first.total, sent: 0, failed: 0, running: true, cancelled: false };
    setResult({ ...p });
    // one small request per batch: each stays far below hosting time limits, and the admin sees live progress
    for (let i = 0; i < first.recipientIds.length; i += first.batch) {
      if (cancel.current) { p.cancelled = true; break; }
      const chunk = first.recipientIds.slice(i, i + first.batch);
      const r = await sendApiBatch(first.messageId, chunk);
      if (!r.ok) { setErr(apiErr(r.error)); p.cancelled = true; break; }
      p.sent += r.sent; p.failed += r.failed; p.done += chunk.length;
      if (r.firstError && !p.firstError) p.firstError = r.firstError;
      setResult({ ...p });
    }
    p.running = false;
    setResult({ ...p });
    if (!p.cancelled) setSelC(new Set());
  });

  const productPicker = (
    <Picker
      title={t("send.step2")} items={products.map((p) => ({ id: p.id, label: p.name, sub: `₹${p.price}/${p.unit}` }))}
      sel={selP} onToggle={(id) => toggle(selP, id, setSelP)}
      onAll={() => setSelP(new Set(products.map((p) => p.id)))} onNone={() => setSelP(new Set())}
      empty={t("prod.empty")}
    />
  );
  const previewBubble = (
    <>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-500">{t("send.preview")}</p>
      <div className="mt-2 whitespace-pre-line rounded-2xl rounded-tl-sm bg-[#d9fdd3] p-4 text-sm leading-relaxed text-slate-800 dark:bg-emerald-900/60 dark:text-emerald-50">
        {selP.size ? preview : "-"}
      </div>
    </>
  );

  const tabs: { v: Mode; label: string; badge: string; tone: string; icon: typeof Radio }[] = [
    { v: "broadcast", label: t("send.tab.bc"), badge: t("send.badge.free"), tone: "badge-green", icon: Radio },
    { v: "api", label: t("send.tab.api"), badge: api ? t("send.badge.on") : t("send.badge.locked"), tone: api ? "badge-green" : "badge-slate", icon: api ? Plug : Lock },
  ];

  const ready = selC.size > 0 && selP.size > 0;
  const connectForm = (
    <form onSubmit={(e) => { e.preventDefault(); onConnect(new FormData(e.currentTarget)); }} className="card space-y-4" autoComplete="off">
      <h3 className="flex items-center gap-2 font-semibold"><Plug size={17} className="text-brand-600 dark:text-brand-300" />{api ? t("api.update") : t("api.connect.title")}</h3>
      {!keyReady && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-200">{t("api.err.no_key")}</p>}
      <label className="block">
        <span className="label">{t("api.f.pid")}</span>
        <input name="phoneNumberId" className="input" inputMode="numeric" pattern="[0-9]{5,25}" required maxLength={25} placeholder="109876543210987" defaultValue={api?.phoneNumberId ?? ""} />
      </label>
      <label className="block">
        <span className="label">{t("api.f.token")}</span>
        <PasswordInput name="token" required minLength={20} maxLength={1000} autoComplete="new-password" spellCheck={false} placeholder="EAAG…" />
      </label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_9rem]">
        <label className="block">
          <span className="label">{t("api.f.tpl")}</span>
          <input name="templateName" className="input" maxLength={200} pattern="[a-zA-Z0-9_]*" placeholder="daily_rates" defaultValue={api?.template ?? ""} />
        </label>
        <label className="block">
          <span className="label">{t("api.f.lang")}</span>
          <select name="templateLang" className="input" defaultValue={api?.lang ?? "en"}>
            <option value="en">English (en)</option><option value="en_US">English (en_US)</option><option value="en_GB">English (en_GB)</option><option value="hi">हिन्दी (hi)</option>
          </select>
        </label>
      </div>
      <p className="text-xs text-slate-500">{t("api.f.tpl.hint")}</p>
      {err && <p role="alert" className="text-sm text-rose-600">{err}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" disabled={pending || !keyReady}><Plug size={16} />{pending ? t("api.connecting") : t("api.connect")}</button>
        {api && <button type="button" className="btn-secondary" onClick={() => { setEditing(false); setErr(""); }}>{t("common.cancel")}</button>}
      </div>
    </form>
  );

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Send method" className="grid grid-cols-1 gap-1 rounded-2xl bg-slate-200/60 p-1 sm:inline-grid sm:grid-cols-2 dark:bg-slate-800/60">
        {tabs.map(({ v, label, badge, tone, icon: Icon }) => (
          <button
            key={v} type="button" role="tab" aria-selected={mode === v} onClick={() => { setMode(v); setErr(""); }}
            className={clsx(
              "flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition",
              mode === v ? "bg-white text-brand-700 shadow dark:bg-slate-900 dark:text-brand-200" : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
            )}
          ><Icon size={16} />{label}<span className={clsx(tone, "!py-0 text-[11px]")}>{badge}</span></button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          {mode === "broadcast" ? (
            /* ---------- FEATURE 1: broadcast list (always on, free) ---------- */
            <>
              <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800 dark:bg-brand-500/10 dark:text-brand-200">{t("send.bc.nopick")}</p>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                {productPicker}
                <div className="space-y-6">
                  <div className="card">
                    <h3 className="flex items-center gap-2 font-semibold"><Radio size={17} className="text-brand-600 dark:text-brand-300" />{t("send.bc.title")}</h3>
                    {previewBubble}
                    {!selP.size && <p className="mt-3 text-sm text-slate-500">{t("send.pickprod")}</p>}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button type="button" className="btn-primary !py-2.5" disabled={!selP.size} onClick={copy}>
                        {copied ? <><Check size={16} />{t("send.copied")}</> : <><Copy size={16} />{t("send.copy")}</>}
                      </button>
                      {canShare && <button type="button" className="btn-secondary !py-2.5" disabled={!selP.size} onClick={share}><Share2 size={16} />{t("send.share")}</button>}
                    </div>
                  </div>
                  <div className="card">
                    <h3 className="font-semibold">{t("send.bc.setup")}</h3>
                    <button type="button" className="btn-secondary mt-3 !py-2" disabled={!customers.length} onClick={() => downloadVcf(customers, "all-customers.vcf")}>
                      <Download size={15} />{t("send.vcf.all")}{customers.length ? ` (${customers.length})` : ""}
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : !api || editing ? (
            /* ---------- FEATURE 2, locked: connect first ---------- */
            <>
              {!api && (
                <div className="card flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800"><Lock size={20} /></span>
                  <div>
                    <h3 className="font-semibold">{t("api.locked.title")}</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t("api.locked.sub")}</p>
                  </div>
                </div>
              )}
              {connectForm}
            </>
          ) : (
            /* ---------- FEATURE 2, connected: one-click send to selected customers ---------- */
            <>
              <div className="card flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><Plug size={18} /></span>
                  <div>
                    <p className="font-semibold">{t("api.connected")}{api.name ? `: ${api.name}` : ""}</p>
                    <p className="text-xs text-slate-500">{t("api.as")} {api.phone ?? `ID ${api.phoneNumberId}`}{api.template ? ` · ${api.template}` : ""}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="button" className="btn-secondary !py-2" onClick={() => setEditing(true)}>{t("api.update")}</button>
                  <button type="button" className="btn-secondary !py-2 !text-rose-600" disabled={pending} onClick={onDisconnect}>{t("api.disconnect")}</button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <Picker
                  title={t("send.step1")} items={customers.map((c) => ({ id: c.id, label: c.name, sub: `+${c.phone}`, extra: c.tags.join(" ") }))}
                  sel={selC} onToggle={(id) => toggle(selC, id, setSelC)}
                  onAll={() => setSelC(new Set(customers.map((c) => c.id)))} onNone={() => setSelC(new Set())}
                  empty={t("cust.empty")}
                  extra={groups.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 px-3 pt-3">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t("cust.groups")}</span>
                      {groups.map((g) => {
                        const all = g.ids.every((id) => selC.has(id));
                        return (
                          <button
                            key={g.tag} type="button" aria-pressed={all}
                            onClick={() => setSelC((cur) => { const n = new Set(cur); g.ids.forEach((id) => (all ? n.delete(id) : n.add(id))); return n; })}
                            className={clsx("rounded-full border px-2.5 py-0.5 text-xs font-medium transition",
                              all ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200" : "border-slate-200 text-slate-600 hover:border-brand-300 dark:border-slate-700 dark:text-slate-300")}
                          >{g.tag} ({g.ids.length})</button>
                        );
                      })}
                    </div>
                  )}
                />
                {productPicker}
              </div>
              <div className="card">
                <h3 className="font-semibold">{t("send.step3")}</h3>
                {previewBubble}
                {err && <p role="alert" className="mt-3 text-sm text-rose-600">{err}</p>}
                {result && (
                  <div role="status" className={clsx("mt-3 rounded-xl p-3 text-sm", result.failed ? "bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200" : "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200")}>
                    <p className="flex items-center gap-2 font-semibold">
                      {result.failed ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
                      {result.sent} {t("api.res.sent")} · {result.failed} {t("api.res.failed")}
                      {result.running && <span className="font-normal opacity-80">({result.done}/{result.total})</span>}
                      {result.cancelled && !result.running && <span className="font-normal opacity-80">({t("api.res.stopped")})</span>}
                    </p>
                    {result.running && (
                      <div className="mt-2 flex items-center gap-3">
                        <progress className="h-2 w-full overflow-hidden rounded-full accent-brand-600" max={result.total} value={result.done} aria-label={t("api.sending")} />
                        <button type="button" className="btn-secondary !px-3 !py-1 text-xs" onClick={() => { cancel.current = true; }}>{t("common.cancel")}</button>
                      </div>
                    )}
                    {result.firstError && <p className="mt-1 break-words text-xs">{t("api.res.why")} {result.firstError}</p>}
                    <Link href="/app/history" className="mt-1 inline-block text-xs font-medium underline">{t("api.res.hist")}</Link>
                  </div>
                )}
                {!ready && <p className="mt-3 text-sm text-slate-500">{t("send.pick")}</p>}
                <button className="btn-primary mt-4 w-full" disabled={!ready || pending} onClick={onSend}>
                  <Send size={16} />{pending ? t("api.sending") : `${t("api.send")} ${selC.size}`}
                </button>
                <p className="mt-3 text-xs text-slate-500">{t("api.cap")}</p>
              </div>
            </>
          )}
        </div>

        {/* ---------- side panel: how to connect / use ---------- */}
        {mode === "broadcast"
          ? <Guide title="send.bc.guide" steps={BC_STEPS} note="send.bc.note" />
          : !api || editing
            ? <Guide title="api.g.title" steps={CONNECT_STEPS} note="api.g.note" link={{ href: "https://developers.facebook.com/docs/whatsapp/cloud-api/get-started", label: "api.g.link" }} />
            : <Guide title="api.u.title" steps={USE_STEPS} note="api.u.note" />}
      </div>
    </div>
  );
}

function Picker(props: {
  title: string; items: { id: string; label: string; sub: string; extra?: string }[]; sel: Set<string>;
  onToggle: (id: string) => void; onAll: () => void; onNone: () => void; empty: string; extra?: React.ReactNode;
}) {
  const { t } = useT();
  const [q, setQ] = useState("");
  const shown = props.items.filter((i) => i.label.toLowerCase().includes(q.toLowerCase()) || i.sub.includes(q) || (i.extra ?? "").toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="card !p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-4 dark:border-slate-800">
        <h3 className="font-semibold">{props.title}</h3>
        <div className="flex gap-1 text-sm">
          <button type="button" className="btn-ghost !px-2 !py-1" onClick={props.onAll}>{t("send.all")}</button>
          <button type="button" className="btn-ghost !px-2 !py-1" onClick={props.onNone}>{t("send.none")}</button>
        </div>
      </div>
      {props.extra}
      <div className="p-3 pb-0"><input className="input" placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} maxLength={40} /></div>
      <ul className="max-h-72 overflow-y-auto p-2">
        {shown.length === 0 && <li className="p-4 text-center text-sm text-slate-500">{props.empty}</li>}
        {shown.map((i) => (
          <li key={i.id}>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60">
              <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={props.sel.has(i.id)} onChange={() => props.onToggle(i.id)} />
              <span className="flex-1 text-sm font-medium">{i.label}</span>
              <span className="text-xs text-slate-500">{i.sub}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
