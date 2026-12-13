// Engine adapters shared by the browser worker and the Node verify script.
// Both engines return the same shape for a query:
//   { columns: string[], rows: any[][], truncated: boolean, ms: number }
// where `columns`/`rows` come from the LAST statement that returned a table.

export const MAX_ROWS = 5000;

// PostgreSQL parsers: keep dates/timestamps as text (same as SQLite), numbers as JS numbers.
const asText = (v) => v;
const asNumber = (v) => Number(v);
export const PG_PARSERS = {
  1082: asText, // date
  1083: asText, // time
  1114: asText, // timestamp
  1184: asText, // timestamptz
  1186: asText, // interval
  20: asNumber, // int8 (COUNT, SUM of int)
  1700: asNumber, // numeric
};

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export async function createSqlite(initSqlJs, config, datasetSql) {
  const SQL = await initSqlJs(config);
  const db = new SQL.Database();
  db.exec(datasetSql);
  db.exec('PRAGMA query_only = 1;');

  return {
    dialect: 'sqlite',
    version: db.exec('SELECT sqlite_version()')[0].values[0][0],
    run(sql) {
      const t0 = now();
      let last = null;
      for (const stmt of db.iterateStatements(sql)) {
        const columns = stmt.getColumnNames();
        const rows = [];
        let truncated = false;
        while (stmt.step()) {
          if (rows.length >= MAX_ROWS) {
            truncated = true;
            break;
          }
          rows.push(stmt.get());
        }
        if (columns.length) last = { columns, rows, truncated };
      }
      return { ...(last || { columns: [], rows: [], truncated: false }), ms: now() - t0 };
    },
  };
}

export async function createPostgres(PGlite, datasetSql) {
  const db = new PGlite();
  await db.exec(datasetSql);
  await db.exec('ANALYZE; SET default_transaction_read_only = on;');
  const version = (await db.query('SHOW server_version')).rows[0].server_version;

  return {
    dialect: 'postgres',
    version,
    async run(sql) {
      const t0 = now();
      const results = await db.exec(sql, { rowMode: 'array', parsers: PG_PARSERS });
      let last = null;
      for (const r of results) {
        if (r.fields && r.fields.length) last = r;
      }
      if (!last) return { columns: [], rows: [], truncated: false, ms: now() - t0 };
      const truncated = last.rows.length > MAX_ROWS;
      return {
        columns: last.fields.map((f) => f.name),
        rows: truncated ? last.rows.slice(0, MAX_ROWS) : last.rows,
        truncated,
        ms: now() - t0,
      };
    },
  };
}
