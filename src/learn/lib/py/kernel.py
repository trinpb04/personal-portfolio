# Notebook kernel of the Python track, imported as module _kernel. Runs in Pyodide (browser) and
# in CPython (tools/verify-py.mjs).
# Each notebook has its own namespace, so lessons and exercises never see each other's variables.
# run_cell returns JSON: {"count", "outputs": [...], "error": {...} | None}, where an output is
#   {"type": "stream", "name": "stdout"|"stderr", "text"}
#   {"type": "html", "html", "text"}     an object with _repr_html_ (DataFrame, Styler)
#   {"type": "text", "text"}             repr() of the last expression or of display(x)
#   {"type": "image", "png"}             a matplotlib figure (base64)
import ast
import base64
import inspect
import io
import json
import linecache
import os
import sys
import traceback

# matplotlib draws with Agg; plt.show() puts the figure into the cell output (like Jupyter inline).
_BACKEND = """from matplotlib.backends.backend_agg import FigureCanvasAgg as FigureCanvas
from matplotlib.backend_bases import FigureManagerBase as FigureManager


def show(*args, **kwargs):
    import _kernel
    _kernel._show()
"""
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "_nbbackend.py"), "w", encoding="utf8") as _f:
    _f.write(_BACKEND)
os.environ["MPLBACKEND"] = "module://_nbbackend"

_NS = {}
_COUNT = {}


class _Session:
    def __init__(self):
        self.outputs = []

    def stream(self, name, text):
        if not text:
            return
        last = self.outputs[-1] if self.outputs else None
        if last and last["type"] == "stream" and last["name"] == name:
            last["text"] += text
        else:
            self.outputs.append({"type": "stream", "name": name, "text": text})

    def rich(self, obj):
        if obj is None:
            return
        html = None
        if hasattr(obj, "_repr_html_") and not isinstance(obj, type):
            try:
                html = obj._repr_html_()
            except Exception:
                html = None
        if html:
            self.outputs.append({"type": "html", "html": html, "text": _safe_repr(obj)})
        else:
            self.outputs.append({"type": "text", "text": _safe_repr(obj)})

    def flush_figures(self):
        plt = sys.modules.get("matplotlib.pyplot")
        if plt is None:
            return
        try:
            for num in plt.get_fignums():
                fig = plt.figure(num)
                buf = io.BytesIO()
                fig.savefig(buf, format="png", dpi=100, bbox_inches="tight")
                self.outputs.append({"type": "image", "png": base64.b64encode(buf.getvalue()).decode("ascii")})
        finally:
            plt.close("all")  # a figure that cannot be drawn must not break every later cell


class _Writer(io.TextIOBase):
    def __init__(self, session, name):
        self.session = session
        self.name = name

    def write(self, text):
        self.session.stream(self.name, text)
        return len(text)

    def writable(self):
        return True


_current = None


def _safe_repr(obj):
    try:
        return repr(obj)
    except Exception as e:  # a broken __repr__ must not break the cell
        return f"<{type(obj).__name__}: repr lỗi {e!r}>"


def display(*objs):
    """Show objects in the output, like IPython.display.display."""
    for obj in objs:
        if _current is not None:
            _current.flush_figures()
            _current.rich(obj)
        else:
            print(_safe_repr(obj))


def _show(*args, **kwargs):
    if _current is not None:
        _current.flush_figures()


def new_namespace():
    return {"__name__": "__main__", "display": display}


def reset(ns_id):
    _NS.pop(ns_id, None)
    _COUNT.pop(ns_id, None)


def _split_last_expr(code, filename):
    tree = ast.parse(code, filename, "exec")
    if tree.body and isinstance(tree.body[-1], ast.Expr) and not code.rstrip().endswith(";"):
        last = ast.Expression(tree.body.pop().value)
        return tree, last
    return tree, None


def _error_info(exc, filename):
    etype = type(exc).__name__
    if isinstance(exc, SyntaxError):
        line = exc.lineno or 0
        text = (exc.text or "").rstrip("\n")
        caret = ""
        if text and exc.offset:
            caret = " " * (exc.offset - 1 - (len(text) - len(text.lstrip()))) + "^"
        tb = f"  Dòng {line}\n    {text.strip()}\n    {caret}\n{etype}: {exc.msg}"
        return {"ename": etype, "evalue": exc.msg, "line": line, "traceback": tb}
    frames = traceback.extract_tb(exc.__traceback__)
    # drop the frames of this kernel; keep the cell and the libraries it called
    frames = [f for f in frames if not f.filename.endswith("kernel.py") and f.filename != "<exec>"]
    lines = []
    cell_line = None
    for f in frames:
        if f.filename == filename:
            cell_line = f.lineno
            lines.append(f"  Dòng {f.lineno} trong cell\n    {(f.line or '').strip()}")
        else:
            short = f.filename.replace("\\", "/").split("site-packages/")[-1]
            lines.append(f"  {short}, dòng {f.lineno}, trong {f.name}")
    if len(lines) > 6:
        lines = lines[:2] + [f"  ... ({len(lines) - 4} lớp bên trong thư viện) ..."] + lines[-2:]
    msg = str(exc)
    if isinstance(exc, KeyError) and exc.args:
        msg = repr(exc.args[0])
    lines.append(f"{etype}: {msg}")
    return {"ename": etype, "evalue": msg, "line": cell_line, "traceback": "\n".join(lines)}


_AWAIT = ast.PyCF_ALLOW_TOP_LEVEL_AWAIT


async def _evaluate(co, ns):
    value = eval(co, ns)
    if co.co_flags & inspect.CO_COROUTINE:  # the cell uses top-level await (micropip.install...)
        value = await value
    return value


def run_cell(ns_id, code):
    """Synchronous run (grader, local tools): works as long as nothing really has to wait."""
    coro = run_cell_async(ns_id, code)
    try:
        coro.send(None)
    except StopIteration as done:
        return done.value
    coro.close()
    raise RuntimeError("Cell này cần chờ (await): hãy chạy trong notebook.")


async def run_cell_async(ns_id, code):
    global _current
    ns = _NS.setdefault(ns_id, new_namespace())
    count = _COUNT.get(ns_id, 0) + 1
    _COUNT[ns_id] = count
    filename = f"<cell-{ns_id}-{count}>"
    linecache.cache[filename] = (len(code), None, code.splitlines(True), filename)
    session = _Session()
    _current = session
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = _Writer(session, "stdout"), _Writer(session, "stderr")
    error = None
    try:
        tree, last = _split_last_expr(code, filename)
        await _evaluate(compile(tree, filename, "exec", flags=_AWAIT), ns)
        if last is not None:
            value = await _evaluate(compile(last, filename, "eval", flags=_AWAIT), ns)
            if value is not None:
                ns["_"] = value
                session.rich(value)
        session.flush_figures()
    except BaseException as exc:  # noqa: BLE001 - every error goes back to the notebook
        sys.stdout, sys.stderr = old_out, old_err
        try:
            session.flush_figures()
        except Exception:
            pass
        error = _error_info(exc, filename)
    finally:
        sys.stdout, sys.stderr = old_out, old_err
        _current = None
    return json.dumps({"count": count, "outputs": session.outputs, "error": error}, ensure_ascii=False)


def names(ns_id):
    """Variables of a notebook for autocomplete: {name: kind, ...} plus DataFrame columns."""
    ns = _NS.get(ns_id, {})
    out = {}
    cols = {}
    for k, v in ns.items():
        if k.startswith("_") or k in ("display",):
            continue
        t = type(v).__name__
        out[k] = t
        if t == "DataFrame":
            try:
                cols[k] = [str(c) for c in list(v.columns)[:200]]
            except Exception:
                pass
    return json.dumps({"names": out, "columns": cols}, ensure_ascii=False)
