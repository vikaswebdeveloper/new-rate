// Creates the one-and-only owner account.
// Usage:  node --env-file=.env create-owner.mjs owner@example.com "Your Full Name"
// The password is asked interactively (hidden) - it never appears in shell history.
import pg from "pg";
import readline from "node:readline";
import { randomBytes, scrypt } from "node:crypto";

const [email, fullName = "Owner"] = process.argv.slice(2);
if (!email || !process.env.DATABASE_URL) {
  console.error('Usage: node --env-file=.env create-owner.mjs <email> ["Full Name"]  (DATABASE_URL must be set)');
  process.exit(1);
}

function askHidden(prompt) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const write = rl._writeToOutput;
    rl._writeToOutput = (s) => { if (s.startsWith(prompt)) write.call(rl, s); };
    rl.question(prompt, (a) => { rl.close(); process.stdout.write("\n"); resolve(a); });
  });
}

const password = await askHidden("Choose a strong owner password (min 12 chars): ");
if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
  console.error("Password must be 12+ characters with upper case, lower case and a number.");
  process.exit(1);
}

const salt = randomBytes(16);
const key = await new Promise((res, rej) =>
  scrypt(password, salt, 64, { N: 2 ** 15, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }, (e, k) => (e ? rej(e) : res(k))));
const hash = `scrypt$${2 ** 15}$8$1$${salt.toString("base64")}$${key.toString("base64")}`;

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(
    "insert into users (email, password_hash, role, full_name, must_change_password) values ($1, $2, 'owner', $3, false)",
    [email.trim().toLowerCase(), hash, fullName],
  );
  console.log("Owner created. You can log in at /login");
} catch (e) {
  console.error(e.code === "23505" ? "An owner (or this email) already exists." : e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
