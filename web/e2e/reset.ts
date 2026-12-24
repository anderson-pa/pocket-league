import { connect } from "../src/lib/connection.ts";

if (!process.env.DATABASE_URL?.endsWith("_test")) {
  throw new Error("Refusing to empty a database whose name doesn't end in _test.");
}
const sql = connect(1);
await sql.unsafe("drop schema public cascade; create schema public").simple();
await sql.end();
