from app.routers.batches import router as batches_router
from app.routers.files import router as files_router
from app.routers.tags import router as tags_router
from app.routers.modules import router as modules_router
from app.routers.candidate_groups import router as candidate_groups_router

__all__ = [
    "batches_router",
    "files_router",
    "tags_router",
    "modules_router",
    "candidate_groups_router",
]