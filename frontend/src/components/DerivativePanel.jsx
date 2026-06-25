/**
 * DerivativePanel — 导数展示面板（仅公式列表，无图像）
 *
 * 列表展示各阶导数的 LaTeX 公式。
 */

import React from "react";
import Latex from "./Latex";

function orderSuffix(n) {
  if (n === 1) return "′";
  if (n === 2) return "″";
  if (n === 3) return "‴";
  return `⁽${n}⁾`;
}

export default function DerivativePanel({ derivatives }) {
  if (!derivatives || derivatives.length === 0) return null;

  return (
    <div className="panel">
      <h2>导数公式</h2>

      <div className="derivative-list">
        {derivatives.map((d) => (
          <div key={d.order} className="derivative-item">
            <span className="derivative-order">N = {d.order}</span>
            <Latex math={`f${orderSuffix(d.order)}(x) = ${d.latex}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
