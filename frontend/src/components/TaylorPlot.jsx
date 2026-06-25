/**
 * TaylorPlot — 泰勒展开 vs 原始函数对比图
 *
 * 实线 = 原始函数，虚线 = 泰勒多项式逼近。
 * 带 x₀ 展开点的垂直虚线 + 圆点标记。
 */

import React from "react";
import Latex from "./Latex";
import Plot from "react-plotly.js";

export default function TaylorPlot({ originalFunction, taylor, axisRange }) {
  if (!originalFunction || !taylor) return null;

  const origPoints = originalFunction.points;
  const taylorPoints = taylor.points;

  if (origPoints.length === 0 || taylorPoints.length === 0) return null;

  // 找到展开中心 x₀ 在原函数上的 y 值
  const xMin = origPoints[0].x;
  const xMax = origPoints[origPoints.length - 1].x;
  const idx = Math.round(
    ((taylor.center - xMin) / (xMax - xMin)) * (origPoints.length - 1)
  );
  const clampedIdx = Math.max(0, Math.min(origPoints.length - 1, idx));
  const fAtX0 = origPoints[clampedIdx]?.y;

  // 确定垂直线的 y 范围
  const allY = [...origPoints.map((p) => p.y), ...taylorPoints.map((p) => p.y)].filter(
    (v) => v !== null && Number.isFinite(v)
  );
  const yMin = Math.min(...allY);
  const yMax = Math.max(...allY);
  const yPad = (yMax - yMin) * 0.1 || 1;

  // 坐标轴范围（显示设置，不影响后端数据）
  const xAxisOpts = { title: "x", zeroline: true };
  const yAxisOpts = { title: "y", zeroline: true };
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

  const data = [
    {
      x: origPoints.map((p) => p.x),
      y: origPoints.map((p) => p.y),
      type: "scatter",
      mode: "lines",
      name: "f(x)",
      line: { color: "#3366cc", width: 2.5 },
      connectgaps: false,
    },
    {
      x: taylorPoints.map((p) => p.x),
      y: taylorPoints.map((p) => p.y),
      type: "scatter",
      mode: "lines",
      name: `P_${taylor.degree}(x)`,
      line: { color: "#ff6633", width: 2.5, dash: "dash" },
      connectgaps: false,
    },
    {
      x: [taylor.center],
      y: [fAtX0],
      type: "scatter",
      mode: "markers",
      name: `x₀ = ${taylor.center}`,
      marker: {
        color: "#33cc33",
        size: 12,
        symbol: "circle",
        line: { color: "#fff", width: 2 },
      },
      showlegend: true,
    },
  ];

  return (
    <div className="panel">
      <h2>泰勒展开逼近</h2>
      <p>
        <Latex math={`P_{${taylor.degree}}(x) = ${taylor.poly_latex}`} />
        {taylor.full_series_latex !== taylor.poly_latex &&
          taylor.full_series_latex && (
            <span className="full-series">
              {" "}
              ( <Latex math={taylor.full_series_latex} /> )
            </span>
          )}
      </p>

      <Plot
        data={data}
        layout={{
          title: `N = ${taylor.degree} 阶泰勒展开  (x₀ = ${taylor.center})`,
          xaxis: xAxisOpts,
          yaxis: yAxisOpts,
          hovermode: "x unified",
          margin: { t: 40, r: 20, b: 50, l: 50 },
          height: 400,
          legend: { orientation: "h", y: 1.1 },
          shapes: [
            {
              type: "line",
              x0: taylor.center,
              y0: yMin - yPad,
              x1: taylor.center,
              y1: yMax + yPad,
              line: { color: "#33cc33", width: 1, dash: "dot" },
            },
          ],
        }}
        config={{ responsive: true }}
        style={{ width: "100%" }}
        useResizeHandler
      />
    </div>
  );
}
