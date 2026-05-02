import os
import uuid as uuid_lib
from fastapi import UploadFile
from app.config import settings

async def save_file(upload_file: UploadFile, batch_id: str, file_id: str) -> str:
    upload_dir = os.path.join(settings.UPLOAD_DIR, batch_id, file_id)
    os.makedirs(upload_dir, exist_ok=True)

    file_path = os.path.join(upload_dir, upload_file.filename)
    with open(file_path, "wb") as f:
        content = await upload_file.read()
        f.write(content)

    return file_path