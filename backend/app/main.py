"""泰勒展开与导数可视化系统 — FastAPI 应用入口"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .router import router

app = FastAPI(
    title="Taylor Visualization API",
    description="泰勒展开与导数可视化 — 符号计算后端 (SymPy)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Vite 开发服务器
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")


@app.get("/")
async def root():
    return {
        "service": "Taylor Visualization API",
        "version": "1.0.0",
        "endpoints": {
            "compute_all": "POST /api/compute_all",
            "docs": "GET /docs",
        },
    }
