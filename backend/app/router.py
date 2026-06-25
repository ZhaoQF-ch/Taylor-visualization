"""API 路由 — 仅含一个计算入口"""

import asyncio
import traceback

from fastapi import APIRouter, HTTPException
from sympy import SympifyError

from .models import (
    ComputeAllRequest,
    ComputeAllResponse,
    ErrorResponse,
    MetaInfo,
)
from .calculator import compute_all

router = APIRouter()

COMPUTE_TIMEOUT = 5.0  # 计算超时（秒）


@router.post(
    "/compute_all",
    response_model=ComputeAllResponse,
    responses={
        400: {"model": ErrorResponse, "description": "计算失败"},
        422: {"description": "参数校验失败"},
    },
)
async def handle_compute_all(req: ComputeAllRequest):
    """单一计算入口：解析表达式 → 求导 → 泰勒展开 → 采样 → 误差分析。

    所有数学计算在单次请求中完成，前端零计算。
    """
    try:
        # 在异步线程中运行耗时计算，避免阻塞事件循环
        result = await asyncio.wait_for(
            asyncio.to_thread(compute_all, req.model_dump()),
            timeout=COMPUTE_TIMEOUT,
        )
        return ComputeAllResponse(
            status="ok",
            meta=MetaInfo(**result["meta"]),
            original_function=result["original_function"],
            derivatives=result["derivatives"],
            taylor=result["taylor"],
            error=result["error"],
        )

    except asyncio.TimeoutError:
        raise HTTPException(
            status_code=400,
            detail=ErrorResponse(
                error_type="computation_error",
                message=f"计算超时（{COMPUTE_TIMEOUT}秒），请简化表达式。",
                meta=_build_error_meta(req),
            ).model_dump(),
        )

    except ValueError as e:
        # calculator.py 抛出的各类计算错误
        error_type = _classify_error(str(e))
        raise HTTPException(
            status_code=400,
            detail=ErrorResponse(
                error_type=error_type,
                message=str(e),
                meta=_build_error_meta(req),
            ).model_dump(),
        )

    except Exception as e:
        # 未预料的错误
        traceback.print_exc()
        raise HTTPException(
            status_code=400,
            detail=ErrorResponse(
                error_type="computation_error",
                message=f"未知计算错误: {type(e).__name__}: {e}",
                meta=_build_error_meta(req),
            ).model_dump(),
        )


def _classify_error(msg: str) -> str:
    """根据错误信息分类错误类型。"""
    if msg.startswith("invalid_expression"):
        return "invalid_expression"
    if msg.startswith("taylor_error") or "series" in msg.lower():
        return "computation_error"
    if "unknown" in msg.lower() or "符号" in msg:
        return "unknown_symbol"
    return "computation_error"


def _build_error_meta(req: ComputeAllRequest) -> dict:
    """构建错误响应中的 meta 信息。"""
    return {
        "expression_raw": req.expression,
        "expression_latex": "",
        "variable": req.variable,
        "center": req.center,
        "max_degree": req.max_degree,
        "x_range": req.x_range,
        "num_points": req.num_points,
    }
