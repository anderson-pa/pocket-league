import postgres from "postgres";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function connect(max: number) {
  const value = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!value) throw new Error("Set DATABASE_URL to a Postgres connection string.");

  // Hosted strings carry query parameters meant for other drivers, which this
  // one would forward to the server as unknown settings.
  const url = new URL(value);
  url.search = "";

  return postgres(url.toString(), {
    max,
    ssl: LOCAL_HOSTS.has(url.hostname) ? false : "require",
    // Transaction poolers such as Supabase's don't support prepared statements.
    prepare: false,
  });
}
