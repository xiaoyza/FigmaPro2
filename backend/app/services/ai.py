import logging
from openai import AsyncOpenAI
from openai._types import NotGiven, Timeout
from app.config import settings

logger = logging.getLogger(__name__)

client = AsyncOpenAI(
    api_key=settings.AI_API_KEY,
    base_url=settings.AI_BASE_URL,
    timeout=Timeout(60.0, connect=10.0),
)

HIGH_THRESHOLD = settings.HIGH_THRESHOLD


class AIServiceError(Exception):
    pass


async def compare_modules(text_a: str, text_b: str) -> float:
    """Compare two modules' similarity, return 0-100"""
    try:
        response = await client.chat.completions.create(
            model=settings.AI_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": "你是一个专业的标书比对助手，返回 0-100 的相似度分数"
                },
                {
                    "role": "user",
                    "content": f"比对以下两个模块的相似度（只返回数字）：\n模块A: {text_a}\n模块B: {text_b}"
                }
            ],
            max_tokens=10,
        )
        content = response.choices[0].message.content.strip()
        try:
            return float(content)
        except ValueError:
            return 0.0
    except Exception as e:
        logger.error(f"AI API error in compare_modules: {e}")
        raise AIServiceError(f"Failed to compare modules: {e}")


async def extract_summary(text: str, length: int = 500) -> str:
    """Extract summary using AI"""
    try:
        response = await client.chat.completions.create(
            model=settings.AI_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": f"你是一个专业的标书助手，提取以下文本的摘要，控制在 {length} 字以内"
                },
                {
                    "role": "user",
                    "content": text
                }
            ],
            max_tokens=int(length * 2),
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"AI API error in extract_summary: {e}")
        raise AIServiceError(f"Failed to extract summary: {e}")


async def extract_tags(text: str) -> list[str]:
    """Extract tags using AI"""
    try:
        response = await client.chat.completions.create(
            model=settings.AI_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": "你是一个专业的标签提取助手，从文本中提取关键词标签，以逗号分隔"
                },
                {
                    "role": "user",
                    "content": text
                }
            ],
            max_tokens=100,
        )
        content = response.choices[0].message.content.strip()
        return [t.strip() for t in content.split(",") if t.strip()]
    except Exception as e:
        logger.error(f"AI API error in extract_tags: {e}")
        raise AIServiceError(f"Failed to extract tags: {e}")


def is_high_similarity(score: float) -> bool:
    """Check if score is high similarity (>= HIGH_THRESHOLD)"""
    return score >= HIGH_THRESHOLD


def calculate_avg_similarity(scores: list[float]) -> float:
    """Calculate average similarity for high consistency items only"""
    high_scores = [s for s in scores if is_high_similarity(s)]
    if not high_scores:
        return 0.0
    return sum(high_scores) / len(high_scores)