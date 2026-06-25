/**
 * FunctionInput — 输入面板（React.memo 隔离，不随图形数据重新渲染）
 *
 * 用户输入：表达式、展开中心、阶数 (Slider)、绘图区间、坐标轴范围。
 */

import React from "react";
import Latex from "./Latex";

function FunctionInput({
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
  onCompute,
  axisRange,
  setAxisRange,
  resultLatex,
}) {
  const [xMin, xMax] = xRange;
  const { xAuto, xMin: axMin, xMax: axMax, yAuto, yMin: ayMin, yMax: ayMax } =
    axisRange;

  const set = (field, value) =>
    setAxisRange((prev) => ({ ...prev, [field]: value }));

  return (
    <div className="panel input-panel">
      <h2>输入</h2>

      <div className="form-row">
        <label>
          函数 f(x) =
          <input
            type="text"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            placeholder="sin(x)"
            className="input-expression"
          />
        </label>
      </div>

      <div className="form-row">
        <label>
          展开中心 x₀ =
          <input
            type="number"
            step={0.1}
            value={center}
            onChange={(e) => setCenter(parseFloat(e.target.value) || 0)}
            onWheel={(e) => e.target.blur()}
            className="input-number input-no-spinner"
          />
        </label>

        <label className="slider-label">
          阶数 N = {maxDegree}
          <input
            type="range"
            min={1}
            max={20}
            value={maxDegree}
            onChange={(e) => setMaxDegree(parseInt(e.target.value))}
            className="slider"
          />
          <span className="slider-range">1 — 20</span>
        </label>
      </div>

      <div className="form-row">
        <label className="range-label">
          x 范围 [
          <input
            type="number"
            step={0.5}
            value={xMin}
            onChange={(e) => setXRange([parseFloat(e.target.value) || 0, xMax])}
            onWheel={(e) => e.target.blur()}
            className="input-number input-range input-no-spinner"
          />,
          <input
            type="number"
            step={0.5}
            value={xMax}
            onChange={(e) => setXRange([xMin, parseFloat(e.target.value) || 0])}
            onWheel={(e) => e.target.blur()}
            className="input-number input-range input-no-spinner"
          />]
        </label>

        <label>
          采样点数 =
          <input
            type="number"
            min={10}
            max={2000}
            step={10}
            value={numPoints}
            onChange={(e) =>
              setNumPoints(
                Math.min(2000, Math.max(10, parseInt(e.target.value) || 200))
              )
            }
            className="input-number"
          />
        </label>
      </div>

      <button type="button" onClick={onCompute} className="btn-submit">
        计算
      </button>

      {/* 解析结果（纯文字，不触发渲染） */}
      {resultLatex && (
        <div className="result-meta">
          <p>
            解析结果: <Latex math={resultLatex} />
          </p>
        </div>
      )}

      {/* 坐标轴显示范围设置 */}
      <div className="axis-section">
        <h3>坐标轴范围</h3>

        <div className="axis-row">
          <label className="axis-check">
            <input
              type="checkbox"
              checked={xAuto}
              onChange={(e) => set("xAuto", e.target.checked)}
            />
            X 轴自动
          </label>
          {!xAuto && (
            <div className="axis-inputs">
              <input
                type="number"
                step={0.5}
                placeholder="min"
                value={axMin ?? ""}
                onChange={(e) => set("xMin", parseFloat(e.target.value) || null)}
                onWheel={(e) => e.target.blur()}
                className="input-number input-range input-no-spinner"
              />
              <span className="axis-sep">~</span>
              <input
                type="number"
                step={0.5}
                placeholder="max"
                value={axMax ?? ""}
                onChange={(e) => set("xMax", parseFloat(e.target.value) || null)}
                onWheel={(e) => e.target.blur()}
                className="input-number input-range input-no-spinner"
              />
            </div>
          )}
        </div>

        <div className="axis-row">
          <label className="axis-check">
            <input
              type="checkbox"
              checked={yAuto}
              onChange={(e) => set("yAuto", e.target.checked)}
            />
            Y 轴自动
          </label>
          {!yAuto && (
            <div className="axis-inputs">
              <input
                type="number"
                step={0.5}
                placeholder="min"
                value={ayMin ?? ""}
                onChange={(e) => set("yMin", parseFloat(e.target.value) || null)}
                onWheel={(e) => e.target.blur()}
                className="input-number input-range input-no-spinner"
              />
              <span className="axis-sep">~</span>
              <input
                type="number"
                step={0.5}
                placeholder="max"
                value={ayMax ?? ""}
                onChange={(e) => set("yMax", parseFloat(e.target.value) || null)}
                onWheel={(e) => e.target.blur()}
                className="input-number input-range input-no-spinner"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default React.memo(FunctionInput);
