/**
 * Latex — 安全地渲染 LaTeX 公式
 *
 * 使用 KaTeX 直接渲染，带错误兜底。
 * sanitize 仅处理实际存在的控制字符（charCode < 32 且非 \n \t），
 * 不匹配正则 \b（单词边界），不破坏正常 LaTeX。
 */

import React, { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

/**
 * 修复 LaTeX 字符串中可能被 JS 解释为控制字符的序列。
 * 只能通过 charCodeAt 检测，不能用 /\b/（匹配单词边界）。
 */
function sanitizeLatex(raw) {
  if (!raw) return "";
  let s = String(raw);
  let result = "";
  for (const ch of s) {
    const code = ch.charCodeAt(0);
    // 实际控制字符（< 32 且不是 \t \n \r）→ 还原为字面反斜杠序列
    if (code < 32 && code !== 9 && code !== 10 && code !== 13) {
      const names = {
        8: "b",   // backspace
        12: "f",  // form feed
        11: "v",  // vertical tab
        0: "0",
      };
      result += "\\" + (names[code] || "x" + code.toString(16));
    } else {
      result += ch;
    }
  }
  return result;
}

export default function Latex({ math, inline = true, ...props }) {
  const html = useMemo(() => {
    const clean = sanitizeLatex(math);
    if (!clean) return "";
    try {
      return katex.renderToString(clean, {
        throwOnError: false,
        displayMode: !inline,
      });
    } catch {
      return `<code style="color:#c33">${clean
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")}</code>`;
    }
  }, [math, inline]);

  if (!html) return null;
  const Tag = inline ? "span" : "div";
  return <Tag dangerouslySetInnerHTML={{ __html: html }} {...props} />;
}
