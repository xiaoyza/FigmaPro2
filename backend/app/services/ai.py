from openai import AsyncOpenAI
from app.config import settings

client = AsyncOpenAI(
    api_key=settings.AI_API_KEY,
    base_url=settings.AI_BASE_URL,
)

HIGH_THRESHOLD = settings.HIGH_THRESHOLD


async def compare_modules(text_a: str, text_b: str) -> float:
    """Compare two modules' similarity, return 0-100"""
    response = await client.chat.completions.create(
        model="glm-4",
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


async def extract_summary(text: str, length: int = 500) -> str:
    """Extract summary using AI"""
    response = await client.chat.completions.create(
        model="glm-4",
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


async def extract_tags(text: str) -> list[str]:
    """Extract tags using AI"""
    response = await client.chat.completions.create(
        model="glm-4",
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


def is_high_similarity(score: float) -> bool:
    """Check if score is high similarity (>= HIGH_THRESHOLD)"""
    return score >= HIGH_THRESHOLD


def calculate_avg_similarity(scores: list[float]) -> float:
    """Calculate average similarity for high consistency items only"""
    high_scores = [s for s in scores if is_high_similarity(s)]
    if not high_scores:
        return 0.0
    return sum(high_scores) / len(high_scores)