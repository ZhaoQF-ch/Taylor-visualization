/**
 * API 层 — 单一后端入口封装
 *
 * 前端所有数据仅通过此模块获取，无任何数学计算。
 */

import axios from "axios";

const API_BASE = "http://localhost:8000";

const client = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
});

/**
 * 调用后端单一计算入口 POST /api/compute_all
 *
 * @param {Object} params
 * @param {string} params.expression - 数学表达式
 * @param {string} [params.variable="x"] - 自变量
 * @param {number} [params.center=0] - 展开中心
 * @param {number} [params.max_degree=4] - 最大阶数
 * @param {number[]} [params.x_range=[-6.28, 6.28]] - 绘图区间
 * @param {number} [params.num_points=200] - 采样点数
 * @returns {Promise<Object>} 完整的计算响应
 */
export async function computeAll(params) {
  const payload = {
    expression: params.expression,
    variable: params.variable ?? "x",
    center: params.center ?? 0,
    max_degree: params.max_degree ?? 4,
    x_range: params.x_range ?? [-6.28, 6.28],
    num_points: params.num_points ?? 200,
  };

  const resp = await client.post("/api/compute_all", payload);
  return resp.data;
}
