// Web Worker that owns the SQL engines, so a slow query never freezes the page
// and can be stopped by terminating the worker.
// Engines load on first use: SQLite (sql.js, ~0.6 MB) or PostgreSQL (PGlite, ~15 MB).

import { createSqlite, createPostgres } from './engines.js';

const engines = {};

function load(dialect) {
  if (!engines[dialect]) {
    self.postMessage({ type: 'status', dialect, state: 'loading' });
    engines[dialect] = (async () => {
      if (dialect === 'sqlite') {
        const [{ default: initSqlJs }, { default: wasmUrl }, { default: data }] = await Promise.all([
          import('sql.js'),
          import('sql.js/dist/sql-wasm-browser.wasm?url'),
          import('../../tracks/sql/dataset.sqlite.sql?raw'),
        ]);
        return createSqlite(initSqlJs, { locateFile: () => wasmUrl }, data);
      }
      if (dialect === 'postgres') {
        const [{ PGlite }, { default: data }] = await Promise.all([
          import('@electric-sql/pglite'),
          import('../../tracks/sql/dataset.postgres.sql?raw'),
        ]);
        return createPostgres(PGlite, data);
      }
      throw new Error(`Unknown dialect ${dialect}`);
    })().then(
      (engine) => {
        self.postMessage({ type: 'status', dialect, state: 'ready', version: engine.version });
        return engine;
      },
      (err) => {
        delete engines[dialect];
        self.postMessage({ type: 'status', dialect, state: 'error', error: String(err?.message || err) });
        throw err;
      },
    );
  }
  return engines[dialect];
}

self.onmessage = async (e) => {
  const { id, type, dialect, sql } = e.data;
  try {
    const engine = await load(dialect);
    if (type === 'load') {
      self.postMessage({ id, ok: true, result: { version: engine.version } });
      return;
    }
    self.postMessage({ type: 'started', id });
    const result = await engine.run(sql);
    self.postMessage({ id, ok: true, result });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.message || err) });
  }
};
