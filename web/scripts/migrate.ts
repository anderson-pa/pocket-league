import { readdir, readFile } from "node:fs/promises";
import { connect } from "../src/lib/connection.ts";

const folder = new URL("../db/migrations/", import.meta.url);
const files = (await readdir(folder)).filter((name) => name.endsWith(".sql")).sort();
const sql = connect(1);

try {
  await sql.begin(async (tx) => {
    // Two deploys at once must not both apply the same file.
    await tx`select pg_advisory_xact_lock(70617)`;
    const [{ exists }] = await tx`select to_regclass('schema_migrations') is not null as exists`;
    if (!exists) {
      await tx`create table schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
      await tx`alter table schema_migrations enable row level security`;
    }
    const applied = new Set((await tx`select name from schema_migrations`).map((row) => row.name));
    for (const name of files.filter((file) => !applied.has(file))) {
      await tx.unsafe(await readFile(new URL(name, folder), "utf8")).simple();
      await tx`insert into schema_migrations (name) values (${name})`;
      console.log(`Applied ${name}`);
    }
  });
  console.log("Database is up to date.");
} finally {
  await sql.end();
}
