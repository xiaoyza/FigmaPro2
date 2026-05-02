from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import (
    batches_router,
    files_router,
    tags_router,
    modules_router,
    candidate_groups_router,
)

app = FastAPI(
    title="投标标书智能助手 API",
    description="投标标书全生命周期管理后端 API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(batches_router)
app.include_router(files_router)
app.include_router(tags_router)
app.include_router(modules_router)
app.include_router(candidate_groups_router)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/")
async def root():
    return {"message": "投标标书智能助手 API", "version": "1.0.0"}