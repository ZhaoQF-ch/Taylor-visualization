/**
 * ErrorAnalysis — 误差分析面板
 *
 * 展示逐点误差曲线 + 三个指标卡片 (MSE / RMSE / Max Error)
 */

import React from "react";
import Plot from "react-plotly.js";

export default function ErrorAnalysis({ error, axisRange }) {
  if (!error || !error.pointwise || error.pointwise.length === 0) return null;

  const pts = error.pointwise;
  const metrics = error.metrics;

  // 提取有效误差（过滤 None）
  const xValid = [];
  const yValid = [];
  for (const p of pts) {
    if (p.abs_error !== null) {
      xValid.push(p.x);
      yValid.push(p.abs_error);
    }
  }

  const trace = {
    x: xValid,
    y: yValid,
    type: "scatter",
    mode: "lines",
    name: "|f(x) - P_N(x)|",
    line: { color: "#ff7f0e", width: 2 },
    fill: "tozeroy",
    fillcolor: "rgba(255, 127, 14, 0.15)",
  };

  // 坐标轴范围
  const xAxisOpts = { title: "x" };
  const yAxisOpts = {
    title: "|f(x) - P_N(x)|",
    type: yValid.length > 0 && yValid[0] > 0 ? "log" : "linear",
    zeroline: true,
  };
  if (axisRange && !axisRange.xAuto) {
    xAxisOpts.range = [
      axisRange.xMin ?? undefined,
      axisRange.xMax ?? undefined,
    ];
  }
  if (axisRange && !axisRange.yAuto) {
    yAxisOpts.range = [
      axisRange.yMin ?? undefined,
      axisRange.yMax ?? undefined,
    ];
  }

  return (
    <div className="panel">
      <h2>误差分析</h2>

      <div className="error-metrics">
        <div className="metric-card">
          <span className="metric-label">MSE</span>
          <span className="metric-value">{metrics.mse.toExponential(4)}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">RMSE</span>
          <span className="metric-value">{metrics.rmse.toExponential(4)}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Max |Error|</span>
          <span className="metric-value">
            {metrics.max_abs_error.toExponential(4)}
          </span>
        </div>
      </div>

      <Plot
        data={[trace]}
        layout={{
          title: "逐点绝对误差",
          xaxis: xAxisOpts,
          yaxis: yAxisOpts,
          hovermode: "x unified",
          margin: { t: 40, r: 20, b: 50, l: 60 },
          height: 300,
        }}
        config={{ responsive: true }}
        style={{ width: "100%" }}
        useResizeHandler
      />
    </div>
  );
}
