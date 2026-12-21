# Grader of the Python track, imported as module _grader next to _kernel.
# check(ns_id, slug, setup, code, solution, spec_json) runs the learner's code in a fresh notebook,
# the solution in another one (cached per exercise), then compares the variables named in spec.
# spec: {"vars": ["result"], "row_order": false, "column_order": false, "check_index": false,
#        "check_dtype": ["Col", ...], "rtol": 1e-6,
#        "probe": ["expr", ...]}   expressions evaluated in both notebooks after the code ran, e.g.
#                                   calls of a function the learner wrote; compared one by one
import json
import math

import _kernel

_EXPECTED = {}


class Mismatch(Exception):
    pass


def _lib():
    import numpy as np
    import pandas as pd

    return np, pd


def _is_num(x):
    np, _ = _lib()
    return isinstance(x, (int, float, np.integer, np.floating)) and not isinstance(x, (bool, np.bool_))


def _fmt(v, n=60):
    if hasattr(v, "item") and not hasattr(v, "__len__"):
        try:
            v = v.item()
        except (ValueError, AttributeError):
            pass
    s = repr(v)
    return s if len(s) <= n else s[: n - 3] + "..."


def _same_scalar(a, b, rtol):
    np, pd = _lib()
    try:
        if pd.isna(a) and pd.isna(b):
            return True
    except (TypeError, ValueError):
        pass
    if _is_num(a) and _is_num(b):
        return math.isclose(float(a), float(b), rel_tol=rtol, abs_tol=1e-9)
    if isinstance(a, (bool, np.bool_)) or isinstance(b, (bool, np.bool_)):
        return isinstance(a, (bool, np.bool_)) and isinstance(b, (bool, np.bool_)) and bool(a) == bool(b)
    if isinstance(a, pd.Timestamp) or isinstance(b, pd.Timestamp):
        try:
            return pd.Timestamp(a) == pd.Timestamp(b)
        except (TypeError, ValueError):
            return False
    try:
        return bool(a == b)
    except (TypeError, ValueError):
        return False


VALUE = "(giá trị)"


def _frame(obj, spec, keep_name=False):
    """DataFrame or Series -> DataFrame with the index turned into columns when it carries data.
    A Series becomes one column named VALUE (or its own name when keep_name)."""
    _, pd = _lib()
    if isinstance(obj, pd.Series):
        name = obj.name if ((keep_name or spec.get("check_name")) and obj.name is not None) else VALUE
        obj = obj.to_frame(name=name)
    df = obj.copy()
    idx = df.index
    default = isinstance(idx, pd.RangeIndex) and idx.name is None
    if not default:
        named = any(n is not None for n in (idx.names or []))
        if named or spec.get("check_index"):
            df = df.reset_index()
        else:
            df = df.reset_index(drop=True)
    else:
        df = df.reset_index(drop=True)
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = [" / ".join(str(p) for p in c if str(p) != "") for c in df.columns]
    df.columns = [str(c) for c in df.columns]
    return df


def _sort_rows(df):
    try:
        return df.sort_values(list(df.columns), kind="mergesort", na_position="last").reset_index(drop=True)
    except TypeError:
        keys = df.astype(str)
        order = keys.sort_values(list(keys.columns), kind="mergesort").index
        return df.loc[order].reset_index(drop=True)


def _compare_frames(e, a, spec, label):
    rtol = spec.get("rtol", 1e-6)
    ecols, acols = list(e.columns), list(a.columns)
    missing = [c for c in ecols if c not in acols]
    extra = [c for c in acols if c not in ecols]
    if missing or extra:
        parts = []
        if missing:
            parts.append("thiếu cột " + ", ".join(missing))
        if extra:
            parts.append("thừa cột " + ", ".join(extra))
        raise Mismatch(f"{label}: {'; '.join(parts)}. Cần các cột: {', '.join(ecols)}.")
    if spec.get("column_order") and ecols != acols:
        raise Mismatch(f"{label}: thứ tự cột cần là {', '.join(ecols)}.")
    a = a[ecols]
    if len(e) != len(a):
        raise Mismatch(f"{label}: có {len(a)} dòng, cần {len(e)} dòng.")
    _, pd = _lib()
    if not spec.get("check_dtype"):
        try:  # fast path: equal tables need no cell-by-cell walk
            x, y = (e, a) if spec.get("row_order") else (_sort_rows(e), _sort_rows(a))
            pd.testing.assert_frame_equal(x, y, check_dtype=False, check_exact=False, rtol=rtol, atol=1e-9, check_index_type=False, check_column_type=False)
            return
        except AssertionError:
            pass
    for c in spec.get("check_dtype", []):
        ek, ak = e[c].dtype.kind, a[c].dtype.kind
        same = ek == ak or (ek in "iuf" and ak in "iuf")
        if not same:
            raise Mismatch(f"{label}: cột {c} có kiểu {a[c].dtype}, cần kiểu {e[c].dtype}.")
    if not spec.get("row_order"):
        e, a = _sort_rows(e), _sort_rows(a)
    for i in range(len(e)):
        for c in ecols:
            ev, av = e.at[i, c], a.at[i, c]
            if not _same_scalar(ev, av, rtol):
                where = f"dòng {i + 1}" if spec.get("row_order") else "một dòng (sau khi xếp lại)"
                raise Mismatch(f"{label}: cột {c}, {where}: nhận {_fmt(av)}, cần {_fmt(ev)}.")


def compare(exp, act, spec, label="result"):
    np, pd = _lib()
    rtol = spec.get("rtol", 1e-6)
    if isinstance(exp, (pd.DataFrame, pd.Series)):
        if not isinstance(act, (pd.DataFrame, pd.Series)):
            kind = "DataFrame" if isinstance(exp, pd.DataFrame) else "Series"
            raise Mismatch(f"{label} cần là một {kind}, đang là {type(act).__name__}.")
        e = _frame(exp, spec)
        a = _frame(act, spec, keep_name=isinstance(exp, pd.DataFrame))
        if isinstance(exp, pd.Series) and isinstance(act, pd.Series) and list(e.columns) != list(a.columns):
            # two Series that differ only in what their index is called: keep both indexes and
            # match them by position, so value_counts() and groupby(...).size() grade the same
            keep = {**spec, "check_index": True}
            e2, a2 = _frame(exp, keep), _frame(act, keep)
            if len(e2.columns) == len(a2.columns):
                e, a = e2, a2.set_axis(list(e2.columns), axis=1)
        if isinstance(exp, pd.Series) and isinstance(act, pd.DataFrame):
            # a Series result may also come as a table: the index columns plus one value column
            rest = [c for c in a.columns if c not in e.columns]
            if len(rest) == 1 and len(a.columns) == len(e.columns):
                a = a.rename(columns={rest[0]: VALUE})
            elif len(rest) != 1 or len(a.columns) != len(e.columns):
                raise Mismatch(f"{label} cần là một Series (hoặc bảng gồm {', '.join(e.columns)}), đang có các cột {', '.join(a.columns)}.")
        _compare_frames(e, a, spec, label)
        return
    if isinstance(exp, np.ndarray):
        exp = exp.tolist()
        act = act.tolist() if isinstance(act, np.ndarray) else act
    if isinstance(exp, dict):
        if not isinstance(act, dict):
            raise Mismatch(f"{label} cần là dict, đang là {type(act).__name__}.")
        if set(map(str, exp)) != set(map(str, act)):
            miss = [k for k in exp if k not in act]
            extra = [k for k in act if k not in exp]
            msg = []
            if miss:
                msg.append("thiếu khóa " + ", ".join(map(_fmt, miss)))
            if extra:
                msg.append("thừa khóa " + ", ".join(map(_fmt, extra)))
            raise Mismatch(f"{label}: {'; '.join(msg)}.")
        for k in exp:
            compare(exp[k], act[k], spec, f"{label}[{k!r}]")
        return
    if isinstance(exp, (set, frozenset)):
        if not isinstance(act, (set, frozenset, list, tuple)) or set(act) != set(exp):
            raise Mismatch(f"{label}: nhận {_fmt(act)}, cần các phần tử {_fmt(exp)}.")
        return
    if isinstance(exp, (list, tuple)):
        if isinstance(act, (pd.Series, pd.Index)):
            act = act.tolist()
        if not isinstance(act, (list, tuple)):
            raise Mismatch(f"{label} cần là {type(exp).__name__}, đang là {type(act).__name__}.")
        if len(exp) != len(act):
            raise Mismatch(f"{label}: có {len(act)} phần tử, cần {len(exp)}.")
        if not spec.get("row_order", True) and not any(isinstance(x, (list, dict)) for x in exp):
            exp, act = sorted(exp, key=repr), sorted(act, key=repr)
        for i, (x, y) in enumerate(zip(exp, act)):
            compare(x, y, spec, f"{label}[{i}]")
        return
    if not _same_scalar(exp, act, rtol):
        if _is_num(exp) and isinstance(act, str):
            raise Mismatch(f"{label} đang là chuỗi {_fmt(act)}, cần là số {_fmt(exp)}.")
        raise Mismatch(f"{label}: nhận {_fmt(act)}, cần {_fmt(exp)}.")


def _run(ns_id, code):
    return json.loads(_kernel.run_cell(ns_id, code))


def check(ns_id, slug, setup, code, solution, spec_json):
    spec = json.loads(spec_json)
    want = spec.get("vars")
    if want is None:
        want = ["result"]
    probe = spec.get("probe") or []
    if isinstance(probe, str):
        probe = [probe]
    if slug not in _EXPECTED:
        sol_ns = f"__solution__{slug}"
        _kernel.reset(sol_ns)
        for part in (setup, solution):
            if part and part.strip():
                r = _run(sol_ns, part)
                if r["error"]:
                    raise RuntimeError(f"Lời giải mẫu bị lỗi: {r['error']['traceback']}")
        _EXPECTED[slug] = {v: _kernel._NS[sol_ns].get(v) for v in want}
        _EXPECTED[slug]["__probe__"] = [eval(p, _kernel._NS[sol_ns]) for p in probe]
        _kernel.reset(sol_ns)
    _kernel.reset(ns_id)
    if setup and setup.strip():
        r = _run(ns_id, setup)
        if r["error"]:
            return json.dumps({"ok": False, "message": "Phần dữ liệu có sẵn chạy lỗi: " + r["error"]["evalue"], "run": r}, ensure_ascii=False)
    run = _run(ns_id, code)
    if run["error"]:
        e = run["error"]
        return json.dumps({"ok": False, "message": f"Code bị lỗi {e['ename']}: {e['evalue']}", "run": run}, ensure_ascii=False)
    ns = _kernel._NS.get(ns_id, {})
    try:
        for v in want:
            if v not in ns:
                raise Mismatch(f"Chưa có biến {v}. Hãy gán kết quả vào {v} = ...")
            compare(_EXPECTED[slug][v], ns[v], spec, v)
        for p, want_value in zip(probe, _EXPECTED[slug]["__probe__"]):
            try:
                got = eval(p, ns)
            except Exception as ex:  # noqa: BLE001
                raise Mismatch(f"Gọi thử {p} bị lỗi {type(ex).__name__}: {ex}") from None
            compare(want_value, got, spec, p)
    except Mismatch as m:
        return json.dumps({"ok": False, "message": str(m), "run": run}, ensure_ascii=False)
    names = ", ".join(want + (["các lần gọi thử"] if probe else []))
    return json.dumps({"ok": True, "message": f"{names} khớp với kết quả mong đợi.", "run": run}, ensure_ascii=False)
