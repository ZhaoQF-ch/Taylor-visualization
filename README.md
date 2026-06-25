# 泰勒展开与导数可视化

> 前后端分离的数学可视化系统。后端 FastAPI + SymPy 负责所有符号计算，前端 React + Plotly 只做展示，零数学计算。

## 系统架构

```
┌─────────────┐     POST /api/compute_all     ┌──────────────┐
│  前端 React  │  ──────────────────────────→  │ 后端 FastAPI │
│  (展示层)    │  ←─── JSON (全部计算结果) ──  │  (计算层)    │
│  零数学计算  │                               │  SymPy 引擎  │
└─────────────┘                               └──────────────┘
```

### 后端 (backend/)

| 文件 | 职责 |
|---|---|
| `app/main.py` | FastAPI 入口，CORS 配置 |
| `app/models.py` | Pydantic 请求/响应模型（API 契约） |
| `app/calculator.py` | **核心计算层** — SymPy 解析、求导、泰勒展开、采样、误差 |
| `app/router.py` | **单一路由** `POST /api/compute_all` |

### 前端 (frontend/)

| 文件 | 职责 |
|---|---|
| `src/api/taylorApi.js` | axios 封装，仅 1 个 `computeAll()` 调用 |
| `src/hooks/useTaylorData.js` | 核心状态 Hook，ref 隔离避免闭包过期 |
| `src/components/FunctionInput.jsx` | 输入面板（React.memo，不随图形数据重渲染） |
| `src/components/TaylorPlot.jsx` | 原始函数 vs 泰勒展开叠加图 |
| `src/components/DerivativePanel.jsx` | 各阶导数公式列表 |
| `src/components/Latex.jsx` | KaTeX 安全渲染包装组件 |

## API 契约

### `POST /api/compute_all`

单一入口，所有参数一次提交，所有结果一次返回。

**请求：**
```json
{
  "expression": "sin(x)",
  "variable": "x",
  "center": 0,
  "max_degree": 4,
  "x_range": [-6.28, 6.28],
  "num_points": 200
}
```

**响应（成功）：**
```json
{
  "status": "ok",
  "meta": { "expression_latex": "\\sin(x)", ... },
  "original_function": { "latex": "...", "points": [...] },
  "derivatives": [ { "order": 1, "latex": "...", "points": [...] }, ... ],
  "taylor": { "poly_latex": "...", "points": [...], "terms": [...] },
  "error": { "pointwise": [...], "metrics": { "mse": ..., "rmse": ..., "max_abs_error": ... } }
}
```

## 快速开始

### 前置要求

- Python ≥ 3.12
- Node.js ≥ 20

### 启动后端

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API 文档自动生成于 [http://localhost:8000/docs](http://localhost:8000/docs)

### 启动前端

```bash
cd frontend
npm install
npm run dev
```

打开 [http://localhost:5173](http://localhost:5173)

## 功能特色

- **函数输入** — 自由输入数学表达式（如 `sin(x)`, `exp(x)`, `x**2 + 2*x + 1`）
- **泰勒展开** — 滑块调节阶数 N (1~20)，自动实时计算
- **导数展示** — 1~N 阶导数公式列表
- **x₀ 标记** — 展开中心点的垂直线 + 圆点可视化
- **动态演示** — 自动从 N=1 步进到 N=20，展示逐阶逼近过程
- **坐标轴控制** — 手动锁定 X/Y 轴显示范围
- **自动提交** — 参数变化 300ms 防抖自动提交，无需点击按钮
- **局部刷新** — GraphArea 独立加载状态，输入面板不受影响

## 技术栈

| 层 | 技术 |
|---|---|
| 符号计算 | [SymPy](https://www.sympy.org/) |
| Web 框架 | [FastAPI](https://fastapi.tiangolo.com/) |
| 数值采样 | NumPy `lambdify` |
| 前端框架 | [React](https://react.dev/) + [Vite](https://vitejs.dev/) |
| 图表 | [Plotly.js](https://plotly.com/javascript/) |
| LaTeX 渲染 | [KaTeX](https://katex.org/) |
| HTTP | Axios |
