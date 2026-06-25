"""API 契约 — Pydantic 请求/响应模型"""

from pydantic import BaseModel, Field, model_validator
from typing import Optional


# ─── 请求模型 ─────────────────────────────────────────────────────────

class ComputeAllRequest(BaseModel):
    expression: str = Field(..., description="数学表达式，如 sin(x), exp(x), x**2")
    variable: str = Field(default="x", description="自变量符号")
    center: float = Field(default=0.0, description="泰勒展开中心点 x₀")
    max_degree: int = Field(default=4, ge=1, le=20, description="最大展开阶数")
    x_range: list[float] = Field(
        default=[-6.28, 6.28],
        min_length=2,
        max_length=2,
        description="绘图区间 [x_min, x_max]",
    )
    num_points: int = Field(default=200, ge=10, le=2000, description="采样点数")

    @model_validator(mode="after")
    def validate_x_range(self):
        if self.x_range[0] >= self.x_range[1]:
            raise ValueError("x_range 必须满足 start < end")
        return self


# ─── 响应模型 ─────────────────────────────────────────────────────────

class Point(BaseModel):
    x: float
    y: Optional[float] = None  # None 表示奇异点


class DerivativeInfo(BaseModel):
    order: int
    latex: str
    points: list[Point]


class TaylorTerm(BaseModel):
    order: int
    latex: str
    coefficient: float


class TaylorInfo(BaseModel):
    degree: int
    center: float
    poly_latex: str          # 多项式部分 LaTeX
    full_series_latex: str   # 带 O 项的完整 LaTeX
    points: list[Point]
    terms: list[TaylorTerm]


class ErrorMetrics(BaseModel):
    mse: float                # 均方误差
    rmse: float               # 均方根误差
    max_abs_error: float      # 最大绝对误差


class ErrorInfo(BaseModel):
    has_error: bool
    pointwise: list[Point]    # 逐点绝对误差
    metrics: ErrorMetrics


class FunctionInfo(BaseModel):
    latex: str
    points: list[Point]


class MetaInfo(BaseModel):
    expression_raw: str
    expression_latex: str
    variable: str
    center: float
    max_degree: int
    x_range: list[float]
    num_points: int


class ComputeAllResponse(BaseModel):
    status: str = "ok"
    meta: MetaInfo
    original_function: FunctionInfo
    derivatives: list[DerivativeInfo]
    taylor: TaylorInfo
    error: ErrorInfo


# ─── 错误响应模型 ─────────────────────────────────────────────────────

class ErrorResponse(BaseModel):
    status: str = "error"
    error_type: str           # invalid_expression | unknown_symbol | singularity | computation_error | validation_error
    message: str
    meta: Optional[MetaInfo] = None
