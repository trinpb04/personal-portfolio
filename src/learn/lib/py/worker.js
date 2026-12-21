// Web Worker that owns Pyodide (CPython compiled to WebAssembly). Loaded from the jsDelivr CDN
// the first time a Python cell runs; the browser caches it afterwards. Messages are handled one
// at a time, in order. A cell that never ends is stopped by terminating this worker (client.js).
import kernelSrc from './kernel.py?raw';
import graderSrc from './grader.py?raw';

export const PYODIDE_VERSION = '314.0.8';
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const HOME = '/home/pyodide';

let py = null;
let booting = null;
let queue = Promise.resolve();

const status = (text) => self.postMessage({ type: 'status', text });

async function boot({ dataBase, files }) {
  status('Đang tải Python (lần đầu khoảng 10 đến 20 MB)...');
  const { loadPyodide } = await import(/* @vite-ignore */ `${INDEX_URL}pyodide.mjs`);
  const pyodide = await loadPyodide({ indexURL: INDEX_URL });
  status('Đang tải pandas...');
  await pyodide.loadPackage(['numpy', 'pandas']);
  status('Đang chép dữ liệu của khóa...');
  const fs = pyodide.FS;
  fs.mkdirTree(HOME);
  const texts = await Promise.all(
    files.map((f) =>
      fetch(dataBase + f).then((r) => {
        if (!r.ok) throw new Error(`Không tải được ${f}`);
        return r.arrayBuffer();
      }),
    ),
  );
  files.forEach((f, i) => {
    const full = `${HOME}/${f}`;
    fs.mkdirTree(full.slice(0, full.lastIndexOf('/')));
    fs.writeFile(full, new Uint8Array(texts[i]));
  });
  fs.writeFile(`${HOME}/_kernel.py`, kernelSrc);
  fs.writeFile(`${HOME}/_grader.py`, graderSrc);
  pyodide.runPython(`
import os, sys
os.chdir(${JSON.stringify(HOME)})
sys.path.insert(0, ${JSON.stringify(HOME)})
import _kernel, _grader
import pandas as pd
pd.options.display.max_columns = 30
`);
  py = pyodide;
  status('');
}

// Load the Pyodide packages a piece of code imports (matplotlib, scipy...).
async function packagesFor(code) {
  const before = new Set(Object.keys(py.loadedPackages));
  let imports;
  try {
    const found = py.pyimport('pyodide.code').find_imports(code);
    imports = found.toJs();
    found.destroy();
  } catch {
    return; // a syntax error: the kernel reports it
  }
  const want = imports.filter((m) => !before.has(m));
  if (want.length) {
    status(`Đang tải ${want.join(', ')}...`);
    try {
      await py.loadPackagesFromImports(code);
    } finally {
      status('');
    }
  }
  // pure-Python libraries Pyodide does not ship: installed from PyPI once, on first import
  const fromPypi = imports.filter((m) => FROM_PYPI[m] && !pypiDone.has(m));
  if (fromPypi.length) {
    status(`Đang cài ${fromPypi.join(', ')}...`);
    try {
      await py.loadPackage('micropip');
      const micropip = py.pyimport('micropip');
      try {
        await micropip.install(fromPypi.map((m) => FROM_PYPI[m]));
      } finally {
        micropip.destroy();
      }
      fromPypi.forEach((m) => pypiDone.add(m));
    } catch {
      // offline or PyPI unreachable: the import itself reports ModuleNotFoundError
    } finally {
      status('');
    }
  }
}

const FROM_PYPI = { seaborn: 'seaborn', openpyxl: 'openpyxl' };
const pypiDone = new Set();

// Call a Python function; async ones (run_cell_async) return an awaitable proxy.
async function call({ module, name }, ...args) {
  const mod = py.pyimport(module);
  const f = mod[name];
  try {
    let out = f(...args);
    if (out && typeof out.then === 'function') out = await out;
    return typeof out === 'string' ? JSON.parse(out) : out;
  } finally {
    f.destroy?.();
    mod.destroy?.();
  }
}

const kernel = (name) => ({ module: '_kernel', name });
const grader = (name) => ({ module: '_grader', name });

const handlers = {
  async run({ ns, code }) {
    await packagesFor(code);
    return call(kernel('run_cell_async'), ns, code);
  },
  async reset({ ns }) {
    call(kernel('reset'), ns);
    return true;
  },
  async names({ ns }) {
    return call(kernel('names'), ns);
  },
  async check({ ns, slug, setup, code, solution, spec }) {
    await packagesFor(`${setup}\n${code}\n${solution}`);
    return call(grader('check'), ns, slug, setup || '', code, solution, JSON.stringify(spec || {}));
  },
  async writeFile({ path, bytes }) {
    const full = `${HOME}/${path}`;
    py.FS.mkdirTree(full.slice(0, full.lastIndexOf('/')));
    py.FS.writeFile(full, new Uint8Array(bytes));
    return true;
  },
  async readFile({ path }) {
    return py.FS.readFile(`${HOME}/${path}`);
  },
  async listFiles() {
    const out = [];
    const walk = (dir, rel) => {
      for (const name of py.FS.readdir(dir)) {
        if (name === '.' || name === '..' || name.startsWith('_') || name === '__pycache__') continue;
        const full = `${dir}/${name}`;
        const st = py.FS.stat(full);
        if (py.FS.isDir(st.mode)) walk(full, `${rel}${name}/`);
        else out.push({ path: `${rel}${name}`, size: st.size });
      }
    };
    walk(HOME, '');
    return out;
  },
};

self.onmessage = (e) => {
  const { id, type, payload } = e.data;
  queue = queue.then(async () => {
    try {
      if (type === 'boot') {
        if (!booting) booting = boot(payload);
        await booting;
        self.postMessage({ id, ok: true, result: true });
        return;
      }
      if (!booting) throw new Error('Python chưa khởi động.');
      await booting;
      self.postMessage({ type: 'started', id });
      const result = await handlers[type](payload);
      self.postMessage({ id, ok: true, result });
    } catch (err) {
      self.postMessage({ id, ok: false, error: String(err?.message || err) });
    }
  });
};
