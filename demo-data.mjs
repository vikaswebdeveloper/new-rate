// Realistic, VARIED demo data so every screen has something interesting to show.
//   npm run demo:seed    -> creates 6 demo shops (with stores, products, customers, messages, enquiries, activity)
//   npm run demo:clear   -> removes ALL of it again (everything is tagged @demo.invalid)
// Demo accounts cannot log in (their password hash is invalid); use Owner -> Admins -> "Reset password" if you
// want to log in as one of them.
import pg from "pg";

if (!process.env.DATABASE_URL) { console.error("DATABASE_URL missing (.env)"); process.exit(1); }
const mode = process.argv[2];
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();

// deterministic pseudo-random so the data is the same every time
let rs = 20261128;
const rnd = () => { rs |= 0; rs = (rs + 0x6d2b79f5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const DAY = 864e5;
const daysAgo = (d, hour = 10) => { const t = new Date(Date.now() - d * DAY); t.setUTCHours(hour, int(0, 59), int(0, 59), 0); return t; };

async function clear() {
  await c.query("delete from tenants where id in (select tenant_id from users where email like '%@demo.invalid' and tenant_id is not null)");
  await c.query("delete from access_requests where email like '%@demo.invalid'");
  await c.query("delete from audit_log where meta->>'demo' = 'true'");
}

const CATALOG = {
  kirana: [["Basmati Rice", "kg", 96], ["Sugar", "kg", 44], ["Wheat Flour (Atta)", "kg", 38], ["Toor Dal", "kg", 148], ["Moong Dal", "kg", 126], ["Mustard Oil", "litre", 172],
    ["Sunflower Oil", "litre", 138], ["Tea Leaves", "kg", 420], ["Salt", "kg", 22], ["Turmeric Powder", "kg", 210], ["Red Chilli", "kg", 320], ["Cumin (Jeera)", "kg", 480], ["Besan", "kg", 82]],
  grain: [["Wheat", "quintal", 2480], ["Bajra", "quintal", 2310], ["Gram (Chana)", "quintal", 5650], ["Soybean", "quintal", 4720], ["Mustard Seed", "quintal", 5980], ["Barley", "quintal", 1980], ["Maize", "quintal", 2150], ["Guar", "quintal", 5400], ["Moong", "quintal", 7200]],
  sweets: [["Milk", "litre", 58], ["Paneer", "kg", 340], ["Desi Ghee", "kg", 620], ["Curd", "kg", 72], ["Kaju Katli", "kg", 960], ["Motichoor Ladoo", "kg", 520], ["Rasgulla", "kg", 380], ["Jalebi", "kg", 280], ["Khoya", "kg", 420], ["Butter", "kg", 540]],
  fruits: [["Apple (Shimla)", "kg", 160], ["Banana", "dozen", 55], ["Mango (Dasheri)", "kg", 120], ["Tomato", "kg", 28], ["Onion", "kg", 32], ["Potato", "kg", 24], ["Spinach", "bunch", 20], ["Lemon", "piece", 6], ["Pomegranate", "kg", 190]],
  general: [["Bath Soap", "piece", 38], ["Biscuits", "packet", 10], ["Detergent Powder", "kg", 96], ["Tooth Paste", "piece", 58], ["Notebook", "piece", 45]],
};

const SHOPS = [
  { name: "Sharma Kirana Stores", admin: "Rajesh Sharma", email: "rajesh@demo.invalid", phone: "919811100001", joined: 41, cat: "kirana", stores: [
    { name: "Sharma Kirana – Main Market", city: "Jaipur", status: "active", period: 30, left: 22, products: 13, customers: 15, msgs: 11 },
    { name: "Sharma Kirana – Station Road", city: "Jaipur", status: "active", period: 90, left: 61, products: 7, customers: 6, msgs: 4 },
    { name: "Sharma Kirana – Civil Lines", city: "Jaipur", status: "pending" } ] },
  { name: "Gupta Grain Traders", admin: "Anil Gupta", email: "anil@demo.invalid", phone: "919822200002", joined: 75, cat: "grain", stores: [
    { name: "Gupta Grain – Mandi", city: "Kota", status: "active", period: 30, left: 3, products: 9, customers: 11, msgs: 8 },
    { name: "Gupta Grain – Warehouse", city: "Kota", status: "active", period: 30, left: -6, products: 4, customers: 3, msgs: 2 } ] },
  { name: "Mehta Mart", admin: "Priya Mehta", email: "priya@demo.invalid", phone: "919833300003", joined: 20, cat: "general", stores: [
    { name: "Mehta Mart – Vaishali", city: "Jaipur", status: "active", period: 30, left: 5, products: 5, customers: 8, msgs: 5 },
    { name: "Mehta Mart – Malviya Nagar", city: "Jaipur", status: "suspended", period: 30, left: 14, products: 3, customers: 2, msgs: 1 } ] },
  { name: "Jain Dairy & Sweets", admin: "Kavita Jain", email: "kavita@demo.invalid", phone: "919844400004", joined: 120, cat: "sweets", stores: [
    { name: "Jain Sweets – Bapu Bazaar", city: "Udaipur", status: "active", period: 180, left: 143, products: 10, customers: 14, msgs: 12 },
    { name: "Jain Dairy – Hiran Magri", city: "Udaipur", status: "rejected" } ] },
  { name: "Verma General Store", admin: "Suresh Verma", email: "suresh@demo.invalid", phone: "919855500005", joined: 55, cat: "general", tenantStatus: "suspended", stores: [
    { name: "Verma General Store", city: "Ajmer", status: "active", period: 30, left: 18, products: 5, customers: 4, msgs: 2 } ] },
  { name: "Khan Fruits & Veg", admin: "Imran Khan", email: "imran@demo.invalid", phone: "919866600006", joined: 9, cat: "fruits", stores: [
    { name: "Khan Fresh – Subzi Mandi", city: "Jodhpur", status: "active", period: 15, left: 11, products: 8, customers: 9, msgs: 7 },
    { name: "Khan Fresh – Paota", city: "Jodhpur", status: "pending" },
    { name: "Khan Fresh – Ratanada", city: "Jodhpur", status: "pending" } ] },
];

const FIRST = ["Ramesh", "Mohan", "Sunita", "Vikram", "Deepak", "Anita", "Manoj", "Pooja", "Sanjay", "Neha", "Harish", "Geeta", "Kailash", "Rekha", "Dinesh", "Meena", "Rakesh", "Lata", "Prakash", "Seema"];
const SUFFIX = ["Traders", "Kirana", "Hotel", "Canteen", "Sweets", "Provision Store", "Mess", "Caterers", "General Store", "Bhojnalaya"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const label = (d) => { const t = new Date(d.getTime() + 19800000); return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}`; };
const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, ""));

async function seed() {
  await clear();
  await c.query("begin");
  const owner = (await c.query("select id from users where role='owner'")).rows[0]?.id ?? null;
  const audit = [];
  const log = (daysBack, action, target, meta) => audit.push([daysAgo(daysBack, int(8, 21)), action, target, { demo: true, ...meta }]);

  for (const sh of SHOPS) {
    const t = (await c.query("insert into tenants(name,status,created_at) values ($1,$2,$3) returning id", [sh.name, sh.tenantStatus ?? "active", daysAgo(sh.joined)])).rows[0].id;
    await c.query("insert into users(email,password_hash,role,tenant_id,full_name,phone,must_change_password,created_at) values ($1,'demo-account-no-login','admin',$2,$3,$4,false,$5)",
      [sh.email, t, sh.admin, sh.phone, daysAgo(sh.joined)]);
    log(Math.min(sh.joined, 13), "admin.create", t, { name: sh.name, email: sh.email, days: 30 });
    if (sh.tenantStatus === "suspended") log(3, "admin.suspended", t, { name: sh.name });

    let storeNo = 0;
    for (const st of sh.stores) {
      storeNo++;
      const started = st.status === "active" || st.status === "suspended";
      const startsAt = started ? new Date(Date.now() - (st.period - st.left) * DAY) : null;
      const expiresAt = started ? new Date(Date.now() + st.left * DAY) : null;
      const s = (await c.query(
        "insert into stores(tenant_id,name,city,status,period_days,starts_at,expires_at,created_at) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id",
        [t, st.name, st.city, st.status, started ? st.period : null, startsAt, expiresAt, daysAgo(Math.max(sh.joined - storeNo * 3, 2))])).rows[0].id;
      if (st.status === "active") log(int(0, 13), storeNo === 1 ? "store.approve" : pick(["store.approve", "store.extend", "store.set_period"]), s, { name: st.name, tenant: sh.name, days: st.period });
      if (st.status === "suspended") log(int(1, 6), "store.suspend", s, { name: st.name, tenant: sh.name });
      if (st.status === "rejected") log(int(1, 8), "store.reject", s, { name: st.name, tenant: sh.name });
      if (!started) continue;

      // products (some priced today, some stale, some without a price)
      const cat = [...CATALOG[sh.cat]].sort(() => rnd() - 0.5).slice(0, st.products);
      const prodRows = [];
      for (const [name, unit, base] of cat) {
        const roll = rnd();
        const price = roll < 0.14 ? null : Math.round(base * (0.9 + rnd() * 0.25) * 2) / 2;
        const p = (await c.query("insert into products(tenant_id,store_id,name,unit,price) values ($1,$2,$3,$4,$5) returning id", [t, s, name, unit, price])).rows[0].id;
        prodRows.push({ id: p, name, unit, price, base });
        if (price !== null) {
          const stale = roll > 0.62; // ~1/4 not updated today
          const upd = stale ? daysAgo(int(1, 6), 9) : daysAgo(0, int(3, 8));
          await c.query("update products set price_updated_at=$2 where id=$1", [p, upd]);
          // price history: a random walk over the last 3 weeks
          await c.query("delete from price_history where product_id=$1", [p]);
          let v = base * (0.92 + rnd() * 0.1);
          for (let d = 20; d >= (stale ? 1 : 0); d -= int(2, 5)) {
            v = Math.max(1, Math.round(v * (0.96 + rnd() * 0.09) * 2) / 2);
            await c.query("insert into price_history(tenant_id,store_id,product_id,price,changed_at) values ($1,$2,$3,$4,$5)", [t, s, p, d === 0 ? price : v, daysAgo(d, int(7, 10))]);
          }
        }
      }

      // customers
      const custs = [];
      const used = new Set();
      for (let i = 0; i < st.customers; i++) {
        const name = `${pick(FIRST)} ${pick(SUFFIX)}`;
        let phone; do { phone = `919${int(100000000, 999999999)}`; } while (used.has(phone));
        used.add(phone);
        const r = await c.query("insert into customers(tenant_id,store_id,name,phone,created_at) values ($1,$2,$3,$4,$5) on conflict do nothing returning id", [t, s, name, phone, daysAgo(int(1, 40))]);
        if (r.rows[0]) custs.push({ id: r.rows[0].id, name, phone });
      }

      // message history spread over the last 14 days (uneven on purpose)
      const priced = prodRows.filter((p) => p.price !== null);
      if (priced.length && custs.length) {
        for (let m = 0; m < st.msgs; m++) {
          const day = int(0, 13);
          const when = daysAgo(day, int(7, 11));
          const lines = priced.slice(0, int(2, Math.min(5, priced.length)));
          const body = [`📅 Today's Rates – ${label(when)}`, ...lines.map((p) => `${p.name} – ₹${fmt(p.price)}/${p.unit}`), `- ${st.name} powered by नया RATE`].join("\n");
          const msg = (await c.query("insert into messages(tenant_id,store_id,body,created_at) values ($1,$2,$3,$4) returning id", [t, s, body, when])).rows[0].id;
          const recips = [...custs].sort(() => rnd() - 0.5).slice(0, int(2, custs.length));
          for (const r of recips) {
            const sent = rnd() < 0.9;
            await c.query("insert into message_recipients(tenant_id,store_id,message_id,customer_name,phone,status,sent_at) values ($1,$2,$3,$4,$5,$6,$7)",
              [t, s, msg, r.name, r.phone, sent ? "sent" : "pending", sent ? new Date(when.getTime() + int(1, 40) * 60000) : null]);
          }
        }
      }
    }
  }

  // enquiries: a mix of pending / approved / rejected, accounts + questions
  const enq = [
    ["Bansal Medical & General", "Ritu Bansal", "ritu@demo.invalid", "919877700011", "[ACCOUNT REQUEST] Stores: 2\nWe run two shops in Alwar and want to send daily rates to retailers.", "pending", 0],
    ["Rathore Hardware", "Bhanwar Rathore", "bhanwar@demo.invalid", null, "[QUESTION]\nCan I add GST-inclusive prices in the message?", "pending", 1],
    ["Sethi Wholesale Traders", "Gurpreet Sethi", "gurpreet@demo.invalid", "919888800013", "[ACCOUNT REQUEST] Stores: 5\nFive godowns across Bikaner. Please call before 6 pm.", "pending", 2],
    ["Khan Fruits & Veg", "Imran Khan", "imran@demo.invalid", "919866600006", "[ACCOUNT REQUEST] Stores: 3\nFruit and vegetable wholesale, Jodhpur.", "approved", 9],
    ["Mehta Mart", "Priya Mehta", "priya@demo.invalid", "919833300003", "[ACCOUNT REQUEST] Stores: 2", "approved", 20],
    ["Test Shop 123", "asdf", "asdf@demo.invalid", null, "[QUESTION]\nhello", "rejected", 4],
  ];
  for (const [b, n, e, p, note, status, d] of enq)
    await c.query("insert into access_requests(business_name,full_name,email,phone,note,status,created_at) values ($1,$2,$3,$4,$5,$6,$7)", [b, n, e, p, note, status, daysAgo(d)]);
  log(9, "request.approve", null, { name: "Khan Fruits & Veg", email: "imran@demo.invalid", days: 15 });
  log(4, "request.reject", null, { name: "Test Shop 123" });

  for (const [ts, action, target, meta] of audit)
    await c.query("insert into audit_log(actor_id,action,target,meta,created_at) values ($1,$2,$3,$4,$5)", [owner, action, target, JSON.stringify(meta), ts]);

  await c.query("commit");
  const n = (await c.query(`select (select count(*) from tenants where id in (select tenant_id from users where email like '%@demo.invalid')) shops,
    (select count(*) from stores where tenant_id in (select tenant_id from users where email like '%@demo.invalid')) stores,
    (select count(*) from products where tenant_id in (select tenant_id from users where email like '%@demo.invalid')) products,
    (select count(*) from customers where tenant_id in (select tenant_id from users where email like '%@demo.invalid')) customers,
    (select count(*) from messages where tenant_id in (select tenant_id from users where email like '%@demo.invalid')) messages,
    (select count(*) from access_requests where email like '%@demo.invalid') enquiries`)).rows[0];
  console.log("Demo data created:", n);
}

try {
  if (mode === "seed") await seed();
  else if (mode === "clear") { await clear(); console.log("Demo data removed."); }
  else console.log("Usage: node --env-file=.env demo-data.mjs seed|clear");
} catch (e) {
  await c.query("rollback").catch(() => {});
  console.error("Failed:", e.message);
  process.exitCode = 1;
} finally {
  await c.end();
}
