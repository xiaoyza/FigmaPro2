import asyncio
import os
import uuid as uuid_lib
from fastapi import UploadFile
from app.config import settings

def secure_filename(filename: str) -> str:
    """Sanitize filename to prevent path traversal"""
    # Remove directory components and keep only basename
    filename = os.path.basename(filename)
    # Replace potentially dangerous characters
    filename = filename.replace('..', '_').replace('/', '_').replace('\\', '_')
    # If empty after sanitization, generate random name
    if not filename or filename.startswith('.'):
        filename = f"file_{uuid_lib.uuid4().hex[:8]}"
    return filename

async def save_file(upload_file: UploadFile, batch_id: str, file_id: str) -> str:
    upload_dir = os.path.join(settings.UPLOAD_DIR, batch_id, file_id)
    os.makedirs(upload_dir, exist_ok=True)

    safe_filename = secure_filename(upload_file.filename)
    file_path = os.path.join(upload_dir, safe_filename)
    content = await upload_file.read()
    # Run blocking I/O in thread pool
    await asyncio.to_thread(_write_file, file_path, content)
    return file_path

def _write_file(file_path: str, content: bytes) -> None:
    with open(file_path, "wb") as f:
        f.write(content)