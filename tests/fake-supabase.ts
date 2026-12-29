import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { PGlite } from "@electric-sql/pglite";

/**
 * A stand-in for Supabase: a real Postgres database running in memory, set up
 * with our own setup.sql, behind the few web requests this site makes.
 */
export async function startFakeSupabase({ port = 0, key = "test-secret", withTables = true } = {}) {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  const setup = readFileSync("supabase/setup.sql", "utf8");
  if (withTables) {
    await db.exec(setup);
    await db.exec(setup); // Running it twice must be safe.
  }
  const requests: string[] = [];
  const quote = (name: string) => `"${name.replaceAll('"', "")}"`;

  const server = createServer(async (req, res) => {
    const url = new URL(req.url!, "http://localhost");
    const table = quote(url.pathname.replace("/rest/v1/", ""));
    const prefer = String(req.headers.prefer ?? "");
    requests.push(`${req.method} ${url.pathname}`);
    const reply = (status: number, body?: unknown, headers = {}) => {
      res.writeHead(status, { "content-type": "application/json", ...headers });
      res.end(body === undefined || req.method === "HEAD" ? undefined : JSON.stringify(body));
    };
    if (req.headers.apikey !== key) return reply(401, { message: "Invalid API key" });

    let text = "";
    for await (const chunk of req) text += chunk;
    const values: unknown[] = [];
    const param = (value: unknown) => `$${values.push(value)}`;
    const filters = [...url.searchParams]
      .filter(([, v]) => v.startsWith("eq."))
      .map(([k, v]) => `${quote(k)}::text = ${param(v.slice(3))}`);
    const where = () => (filters.length ? ` where ${filters.join(" and ")}` : "");

    try {
      const result = await db.transaction(async (tx) => {
        await tx.exec("set local role service_role");
        if (req.method === "HEAD") return tx.query(`select count(*)::int as n from ${table}${where()}`, values);
        if (req.method === "GET") {
          const page = ` limit ${Number(url.searchParams.get("limit") ?? 1000)} offset ${Number(url.searchParams.get("offset") ?? 0)}`;
          return tx.query(`select to_jsonb(t) as r from ${table} t${where()} order by 1${page}`, values);
        }
        if (req.method === "PATCH") {
          const set = Object.entries(JSON.parse(text)).map(([k, v]) => `${quote(k)} = ${param(v)}`).join(", ");
          return tx.query(`update ${table} as t set ${set}${where()} returning to_jsonb(t) as r`, values);
        }
        const rows = [JSON.parse(text)].flat() as Record<string, unknown>[];
        const columns = Object.keys(rows[0]);
        const list = rows.map((r) => `(${columns.map((c) => param(r[c])).join(", ")})`).join(", ");
        const conflict = prefer.includes("ignore-duplicates") ? " on conflict do nothing" : "";
        return tx.query(`insert into ${table} as t (${columns.map(quote).join(", ")}) values ${list}${conflict} returning to_jsonb(t) as r`, values);
      });
      const rows = result.rows as { r: unknown; n: number }[];
      if (req.method === "HEAD") return reply(200, undefined, { "content-range": `*/${rows[0].n}` });
      reply(200, rows.map((row) => row.r));
    } catch (error) {
      const { code, message } = error as { code: string; message: string };
      reply(code === "42P01" ? 404 : 400, { code: code === "42P01" ? "PGRST205" : code, message });
    }
  });
  await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    key, db, requests,
    stop: async () => {
      server.closeAllConnections();
      server.close();
      await db.close();
    },
  };
}
