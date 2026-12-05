import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

const directory = process.env.WEBMORPH_DATA_DIR || fileURLToPath(new URL("../../local-data/", import.meta.url));
mkdirSync(directory, { recursive: true, mode: 0o700 });
export const database = new DatabaseSync(join(directory, "workspace.sqlite"));
database.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, salt TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS preferences (
    account_id TEXT PRIMARY KEY REFERENCES accounts(id), content TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS configuration (name TEXT PRIMARY KEY, value TEXT NOT NULL);
`);
database.prepare("INSERT OR IGNORE INTO configuration VALUES ('signing_key', ?)").run(randomBytes(32).toString("hex"));
export const signingKey = Buffer.from(database.prepare("SELECT value FROM configuration WHERE name='signing_key'").get().value, "hex");
