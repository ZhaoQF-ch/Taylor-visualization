/**
 * App — 主组件
 *
 * 架构：输入面板 (React.memo) ↔ 图形区域 (GraphArea) 完全隔离。
 * 点击"计算"或改变 N 仅触发 GraphArea 局部更新，输入面板不重渲染。
 * "动态显示过程"自动从 N=1 步进到 N=20。
 */

import { useEffect, useRef, useCallback, useState, memo } from "react";
import "./App.css";
import { useTaylorData } from "./hooks/useTaylorData";
import FunctionInput from "./components/FunctionInput";
import DerivativePanel from "./components/DerivativePanel";
import TaylorPlot from "./components/TaylorPlot";

// ─── GraphArea：隔离图形区域的 loading 状态 ─────────────────────

const GraphArea = memo(function GraphArea({ result, graphLoading, axisRange, animLabel }) {
  if (!result) {
    if (graphLoading) {
      return (
        <div className="loading-overlay">
          <div className="spinner" />
          <p>计算中...</p>
        </div>
      );
    }
    return (
      <div className="empty-state">
        <p>输入函数表达式后点击"计算"</p>
      </div>
    );
  }

  return (
    <div className="graph-area">
      {graphLoading && <div className="loading-bar" />}
      {animLabel && <div className="anim-badge">{animLabel}</div>}

      <TaylorPlot
        originalFunction={result.original_function}
        taylor={result.taylor}
        axisRange={axisRange}
      />

      <DerivativePanel derivatives={result.derivatives} />
    </div>
  );
});

// ─── App ──────────────────────────────────────────────────────

const MAX_ANIM_DEGREE = 20;
const ANIM_INTERVAL_MS = 800;

export default function App() {
  const {
    expression,
    setExpression,
    center,
    setCenter,
    maxDegree,
    setMaxDegree,
    xRange,
    setXRange,
    numPoints,
    setNumPoints,
    result,
    graphLoading,
    error,
    setError,
    submit,
  } = useTaylorData();

  // 坐标轴显示范围
  const [axisRange, setAxisRange] = useState({
    xAuto: true, xMin: null, xMax: null,
    yAuto: true, yMin: null, yMax: null,
  });

  // ── 动画播放状态 ──
  const [animating, setAnimating] = useState(false);
  const animRef = useRef(null);          // 持有 setTimeout 引用

  // 首次加载自动提交
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      submit();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // N 变化自动提交（300ms 防抖）
  useEffect(() => {
    if (isFirstRender.current) return;
    const timer = setTimeout(submit, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxDegree]);

  // ── 动画步进逻辑 ──
  useEffect(() => {
    if (!animating) return;
    if (maxDegree >= MAX_ANIM_DEGREE) {
      setAnimating(false);
      return;
    }
    // 当前这次 API 完成后，延迟再进下一阶
    if (graphLoading) return;
    animRef.current = setTimeout(() => {
      setMaxDegree((prev) => prev + 1);
    }, ANIM_INTERVAL_MS);
    return () => clearTimeout(animRef.current);
  }, [animating, maxDegree, graphLoading, setMaxDegree]);

  const startAnimation = useCallback(() => {
    setAnimating(true);
    setMaxDegree(1);
  }, [setMaxDegree]);

  const stopAnimation = useCallback(() => {
    setAnimating(false);
    if (animRef.current) clearTimeout(animRef.current);
  }, []);

  const handleCompute = useCallback(() => {
    submit();
  }, [submit]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>泰勒展开与导数可视化</h1>
        <p className="subtitle">
          后端 FastAPI + SymPy · 前端 React + Plotly（零数学计算）
        </p>
      </header>

      {error && (
        <div className="error-banner" onClick={() => setError(null)}>
          ⚠️ {error}
        </div>
      )}

      <div className="main-layout">
        <aside className="sidebar">
          <FunctionInput
            expression={expression}
            setExpression={setExpression}
            center={center}
            setCenter={setCenter}
            maxDegree={maxDegree}
            setMaxDegree={setMaxDegree}
            xRange={xRange}
            setXRange={setXRange}
            numPoints={numPoints}
            setNumPoints={setNumPoints}
            onCompute={handleCompute}
            axisRange={axisRange}
            setAxisRange={setAxisRange}
            resultLatex={result?.meta?.expression_latex}
          />

          {/* ── 动态显示过程 ── */}
          <div className="panel anim-panel">
            <h3>动态显示过程</h3>
            <p className="anim-desc">
              自动从 N=1 步进到 N={MAX_ANIM_DEGREE}，展示泰勒展开逐阶逼近的过程
            </p>
            {animating ? (
              <div className="anim-controls">
                <div className="anim-progress">
                  <span className="anim-degree">
                    N = {maxDegree} / {MAX_ANIM_DEGREE}
                  </span>
                  <div className="anim-bar-track">
                    <div
                      className="anim-bar-fill"
                      style={{ width: `${(maxDegree / MAX_ANIM_DEGREE) * 100}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={stopAnimation}
                  className="btn-stop"
                >
                  ■ 停止
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startAnimation}
                className="btn-anim"
              >
                ▶ 动态显示过程
              </button>
            )}
          </div>
        </aside>

        <main className="content">
          <GraphArea
            result={result}
            graphLoading={graphLoading}
            axisRange={axisRange}
            animLabel={animating ? `N = ${maxDegree}` : null}
          />
        </main>
      </div>

      <footer className="app-footer">
        <p>
          后端端点: <code>POST /api/compute_all</code> · 全部计算由 SymPy 完成
        </p>
      </footer>
    </div>
  );
}
