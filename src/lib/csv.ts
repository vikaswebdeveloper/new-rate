import { normalizePhone, parseTags } from "@/lib/validators";

export type CsvCustomer = { name: string; tags: string[] };

/**
 * Parses a customers CSV: "name,phone" or "name,phone,tags" per line (tags separated by ; or |).
 * Names may contain commas. A header row is ignored. Returns phone -> customer (a repeated phone keeps the last line).
 */
export function parseCustomerCsv(csv: string, maxLines = 2000) {
  const rows = new Map<string, CsvCustomer>();
  let skipped = 0;
  for (const line of csv.split(/\r?\n/).slice(0, maxLines)) {
    if (!line.trim()) continue;
    const parts = line.split(",");
    // "name,phone,tags" when the second-last column is a phone and the last one is not; otherwise "name,phone"
    const withTags = parts.length >= 3 && !!normalizePhone(parts[parts.length - 2]) && !normalizePhone(parts[parts.length - 1]);
    const nameRaw = withTags ? parts.slice(0, -2).join(",") : parts.slice(0, -1).join(",");
    const phoneRaw = withTags ? parts[parts.length - 2] : parts[parts.length - 1];
    if (parts.length < 2 || !nameRaw.trim()) { skipped++; continue; }
    const name = nameRaw.replace(/^"|"$/g, "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80);
    const phone = normalizePhone(phoneRaw);
    if (!name || !phone) { if (!/name/i.test(line)) skipped++; continue; } // a header row is not counted
    rows.set(phone, { name, tags: withTags ? parseTags(parts[parts.length - 1].replace(/^"|"$/g, "")) : [] });
  }
  return { rows, skipped };
}
