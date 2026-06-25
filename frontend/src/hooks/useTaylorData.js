/**
 * useTaylorData — 核心数据 Hook
 *
 * 管理用户输入状态 + 后端 API 调用。
 * 使用 ref 避免 stale closure，submit 回调永远不变。
 */

import { useState, useCallback, useRef, useEffect } from "react";
import { computeAll } from "../api/taylorApi";

const DEFAULTS = {
  expression: "sin(x)",
  center: 0,
  max_degree: 4,
  x_range: [-6.28, 6.28],
  num_points: 200,
};

export function useTaylorData() {
  // ── 输入状态 ──
  const [expression, setExpression] = useState(DEFAULTS.expression);
  const [center, setCenter] = useState(DEFAULTS.center);
  const [maxDegree, setMaxDegree] = useState(DEFAULTS.max_degree);
  const [xRange, setXRange] = useState(DEFAULTS.x_range);
  const [numPoints, setNumPoints] = useState(DEFAULTS.num_points);

  // ── 图形数据状态 ──
  const [result, setResult] = useState(null);
  const [graphLoading, setGraphLoading] = useState(false);
  const [error, setError] = useState(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // ref 保存最新输入值，submit 通过 ref 读取（避免闭包过期）
  const paramsRef = useRef({ ...DEFAULTS, variable: "x" });
  // 每次渲染同步最新输入值到 ref（不触发重渲染）
  paramsRef.current = { expression, center, maxDegree: maxDegree, xRange, numPoints, variable: "x" };

  // 永远不变的 submit 回调
  const submit = useCallback(async () => {
    const p = paramsRef.current;

    setGraphLoading(true);
    setError(null);

    try {
      const data = await computeAll({
        expression: p.expression,
        variable: "x",
        center: p.center,
        max_degree: p.maxDegree,
        x_range: p.xRange,
        num_points: p.numPoints,
      });

      if (!mountedRef.current) return;

      if (data.status === "ok") {
        setResult(data);
      } else {
        setError(data.message || "后端返回错误");
      }
    } catch (err) {
      if (!mountedRef.current) return;
      const detail = err.response?.data?.detail;
      const msg =
        typeof detail === "string"
          ? detail
          : detail?.message || err.message || "请求失败";
      setError(msg);
    } finally {
      if (mountedRef.current) setGraphLoading(false);
    }
  }, []);

  return {
    expression, setExpression,
    center, setCenter,
    maxDegree, setMaxDegree,
    xRange, setXRange,
    numPoints, setNumPoints,
    result,
    graphLoading,
    error, setError,
    submit,
  };
}
