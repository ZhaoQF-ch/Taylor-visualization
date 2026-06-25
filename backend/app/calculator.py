"""SymPy 核心计算逻辑 — 纯函数，无 HTTP 依赖

单一对外入口: compute_all(params) → dict
"""

from typing import Any
import numpy as np
import sympy as sp
from sympy.parsing.sympy_parser import (
    parse_expr,
    standard_transformations,
    implicit_multiplication_application,
    convert_xor,
    TokenError,
)


# ─── 内部工具 ─────────────────────────────────────────────────────────

_TRANSFORMATIONS = (
    standard_transformations + (implicit_multiplication_application, convert_xor)
)
"""解析变换集：隐式乘法 (2x → 2*x) + ^ 转 **"""


def _parse(expr_str: str, var: str) -> tuple[sp.Expr, sp.Symbol]:
    """解析表达式字符串为 SymPy 表达式。

    Returns:
        (sympy_expr, sympy_symbol)

    Raises:
        ValueError: 表达式无效或含未知变量。
    """
    symbol = sp.Symbol(var)
    try:
        # local_dict={} 防止变量泄漏
        expr = parse_expr(
            expr_str,
            local_dict={var: symbol},
            transformations=_TRANSFORMATIONS,
        )
    except (sp.SympifyError, SyntaxError, TypeError, TokenError) as e:
        raise ValueError(f"invalid_expression: {e}") from e

    # 检查是否包含未知的自由变量
    free = {s.name for s in expr.free_symbols}
    expected = {var}
    unexpected = free - expected
    if unexpected:
        raise ValueError(
            f"表达式含有未知变量: {', '.join(sorted(unexpected))}。"
            f"请使用 '{var}' 作为自变量。"
        )
    return expr, symbol


def _extract_taylor_terms(poly: sp.Expr, symbol: sp.Symbol, degree: int) -> list[dict]:
    """从泰勒多项式逐项提取系数和 LaTeX。

    对于非多项式结果（如 1/x 在 0 处的 Laurent 级数），所有系数返回 0。
    """
    # 检测是否是真多项式
    try:
        sp.Poly(poly, symbol)
        is_poly = True
    except (sp.PolynomialError, ValueError):
        is_poly = False

    if not is_poly:
        return [{"order": n, "latex": "0", "coefficient": 0.0} for n in range(degree + 1)]

    poly_expanded = sp.expand(poly)

    def _safe_numeric(expr: sp.Expr) -> float:
        """安全地将 SymPy 表达式转为 float，失败返回 0.0"""
        try:
            val = sp.N(expr)
            if val.is_complex and not val.is_real:
                return 0.0
            return float(val)
        except (TypeError, ValueError):
            return 0.0

    terms: list[dict] = []
    for n in range(degree + 1):
        coeff = poly_expanded.coeff(symbol, n)

        if n == 0 and poly_expanded.has(symbol):
            coeff_val = _safe_numeric(poly_expanded.subs(symbol, 0))
        elif n == 0:
            coeff_val = _safe_numeric(poly_expanded)
        elif coeff == 0:
            coeff_val = 0.0
        else:
            coeff_val = _safe_numeric(coeff)

        if coeff_val == 0.0:
            latex_term = "0"
        elif n == 0:
            latex_term = sp.latex(coeff)
        elif n == 1:
            latex_term = sp.latex(coeff * symbol) if coeff_val != 1 else symbol.name
        else:
            latex_term = sp.latex(coeff * symbol**n) if coeff_val != 1 else sp.latex(symbol**n)

        terms.append({"order": n, "latex": latex_term, "coefficient": coeff_val})
    return terms


# ─── 对外入口 ─────────────────────────────────────────────────────────

def compute_all(params: dict) -> dict:
    """主计算入口 — 串联解析 → 求导 → 泰勒展开 → 采样的全流程。

    Args:
        params: 符合 ComputeAllRequest 的 dict，包含
            expression, variable, center, max_degree, x_range, num_points

    Returns:
        完整的响应 dict，结构与 ComputeAllResponse 一致。

    Raises:
        ValueError: 表达式无效或计算失败。
    """
    expr_str: str = params["expression"]
    var: str = params.get("variable", "x")
    center: float = params.get("center", 0.0)
    max_degree: int = params.get("max_degree", 4)
    x_range: list[float] = params.get("x_range", [-6.28, 6.28])
    num_points: int = params.get("num_points", 200)

    # ── Step 1: 解析 ──
    expr, symbol = _parse(expr_str, var)
    expr_latex = sp.latex(expr)

    # ── Step 2: 求导 (0 ~ max_degree) ──
    derivative_exprs: list[sp.Expr] = [expr]
    for n in range(1, max_degree + 1):
        derivative_exprs.append(sp.diff(derivative_exprs[-1], symbol))

    # ── Step 3: 泰勒展开 ──
    try:
        series_full = sp.series(expr, symbol, center, max_degree + 1)
        poly = series_full.removeO()
    except (TypeError, ValueError, sp.PoleError, NotImplementedError) as e:
        raise ValueError(f"taylor_error: 无法在 x₀={center} 处展开 — {e}") from e

    terms = _extract_taylor_terms(poly, symbol, max_degree)
    poly_latex = sp.latex(poly)
    full_series_latex = sp.latex(series_full)

    # ── Step 4: 统一采样 ──
    # 一次 x 网格，多次求值
    x_vals = np.linspace(x_range[0], x_range[1], num_points)
    x_list = [float(x) for x in x_vals]

    def _safe_sample(expr_to_sample: sp.Expr) -> list[Any | None]:
        """对单个表达式在 x_vals 上采样，返回 y 列表（None 为奇异点）。"""
        try:
            f = sp.lambdify(symbol, expr_to_sample, modules="numpy")
            y = f(x_vals)
        except Exception:
            return [None] * num_points

        # 先转数组，再处理复数
        y = np.asarray(y)
        if np.issubdtype(y.dtype, np.complexfloating):
            y = np.real(y)
        y = y.astype(float)

        result = []
        for yi in np.nditer(y):
            yi_f = float(yi)
            result.append(None if np.isinf(yi_f) or np.isnan(yi_f) else yi_f)
        return result

    # 原函数 + 泰勒多项式
    orig_y = _safe_sample(expr)
    taylor_y = _safe_sample(poly)

    # 各阶导数
    deriv_y_list = [_safe_sample(de) for de in derivative_exprs]

    # ── 组装原始函数 points ──
    original_points = [
        {"x": xi, "y": yi}
        for xi, yi in zip(x_list, orig_y)
    ]

    # ── 组装导数 points ──
    derivatives_output = []
    for n in range(1, max_degree + 1):
        derivatives_output.append({
            "order": n,
            "latex": sp.latex(derivative_exprs[n]),
            "points": [
                {"x": xi, "y": yi}
                for xi, yi in zip(x_list, deriv_y_list[n])
            ],
        })

    # ── 组装泰勒 points ──
    taylor_points = [
        {"x": xi, "y": yi}
        for xi, yi in zip(x_list, taylor_y)
    ]

    # ── Step 5: 误差计算 ──
    valid_orig = [y for y in orig_y if y is not None]
    valid_taylor = [y for y in taylor_y if y is not None]
    common_min = min(len(valid_orig), len(valid_taylor))

    pointwise = []
    for xi, oy, ty in zip(x_list, orig_y, taylor_y):
        if oy is not None and ty is not None:
            pointwise.append({"x": xi, "abs_error": abs(oy - ty)})
        else:
            pointwise.append({"x": xi, "abs_error": None})

    if common_min > 0:
        errors = np.array([abs(valid_orig[i] - valid_taylor[i]) for i in range(common_min)])
        mse = float(np.mean(errors**2))
        rmse = float(np.sqrt(mse))
        max_abs = float(np.max(errors))
        has_error = True
    else:
        mse = rmse = max_abs = 0.0
        has_error = False

    # ── 组装最终响应 ──
    return {
        "meta": {
            "expression_raw": expr_str,
            "expression_latex": expr_latex,
            "variable": var,
            "center": center,
            "max_degree": max_degree,
            "x_range": x_range,
            "num_points": num_points,
        },
        "original_function": {
            "latex": expr_latex,
            "points": original_points,
        },
        "derivatives": derivatives_output,
        "taylor": {
            "degree": max_degree,
            "center": center,
            "poly_latex": poly_latex,
            "full_series_latex": full_series_latex,
            "points": taylor_points,
            "terms": terms,
        },
        "error": {
            "has_error": has_error,
            "pointwise": pointwise,
            "metrics": {
                "mse": mse,
                "rmse": rmse,
                "max_abs_error": max_abs,
            },
        },
    }
