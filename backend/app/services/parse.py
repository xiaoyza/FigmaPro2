import fitz  # PyMuPDF
import logging
from app.config import settings
from app.services.ai import extract_summary, extract_tags

logger = logging.getLogger(__name__)


def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF"""
    try:
        doc = fitz.open(file_path)
        text = ""
        for page in doc:
            text += page.get_text()
        doc.close()
        return text
    except Exception as e:
        logger.error(f"Failed to extract text from {file_path}: {e}")
        raise ParseError(f"Failed to extract text: {e}")


def extract_pages_from_pdf(file_path: str) -> int:
    """Get PDF page count"""
    try:
        doc = fitz.open(file_path)
        pages = len(doc)
        doc.close()
        return pages
    except Exception as e:
        logger.error(f"Failed to get page count from {file_path}: {e}")
        raise ParseError(f"Failed to get page count: {e}")


class ParseError(Exception):
    """Error during document parsing"""
    pass


async def parse_document(file_path: str, file_id: str) -> dict:
    """Parse document, extract modules and tags"""
    try:
        text = extract_text_from_pdf(file_path)
        pages = extract_pages_from_pdf(file_path)

        # AI extract summary
        summary = await extract_summary(text)

        # AI extract tags
        tags = await extract_tags(text)

        return {
            "pages": pages,
            "summary": summary,
            "tags": tags,
            "text_length": len(text),
        }
    except Exception as e:
        logger.error(f"Failed to parse document {file_id}: {e}")
        raise ParseError(f"Failed to parse document: {e}")