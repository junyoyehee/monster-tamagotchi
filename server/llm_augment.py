"""LLM-based prompt augmentation for monster generation.

Converts short user input into detailed Tripo3D-optimized prompts.
Falls back gracefully if no LLM API key is configured.
"""

import logging
import ssl
import httpx

from config import LLM_API_KEY, LLM_MODEL

# Create a permissive SSL context for Windows compatibility
_ssl_ctx = ssl.create_default_context()
_ssl_ctx.check_hostname = False
_ssl_ctx.verify_mode = ssl.CERT_NONE
_TIMEOUT = httpx.Timeout(30.0, connect=10.0)

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a 3D model prompt engineer for a virtual pet game.
Convert the user's short monster description into a detailed 3D model generation prompt.

Rules:
- Output ONLY the English prompt, no explanation or extra text
- Keep chibi/cartoon/game style
- Include: body shape, color, notable features, expression, pose
- Keep it under 150 words
- Always include: "chibi proportions, cartoon style, simple clean geometry, game character"
- Never include: realistic, photorealistic, human, scary, horror, NSFW"""

EVOLVE_SYSTEM_PROMPT = """You are a 3D model prompt engineer for a virtual pet evolution system.
Given a base monster description and evolution stage, create an evolved version prompt.

Rules:
- Output ONLY the English prompt, no explanation
- Maintain core identity (species, color scheme) from the base description
- Stage progression: baby (small, round, simple) → child (growing, more features) → adult (majestic, detailed)
- Keep chibi/cartoon/game style, under 150 words
- Always include: "chibi proportions, cartoon style, simple clean geometry, game character"
"""


def is_available() -> bool:
    """Check if LLM augmentation is configured."""
    return bool(LLM_API_KEY)


async def augment_prompt(user_input: str) -> str:
    """Augment a short user prompt into a detailed 3D generation prompt.

    Returns the original input if LLM is not available or fails.
    """
    if not LLM_API_KEY:
        return user_input

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT, verify=_ssl_ctx) as client:
            response = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": LLM_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": LLM_MODEL,
                    "max_tokens": 300,
                    "system": SYSTEM_PROMPT,
                    "messages": [
                        {"role": "user", "content": user_input}
                    ],
                },
            )

            if response.status_code == 200:
                data = response.json()
                content = data.get("content", [])
                if content and content[0].get("type") == "text":
                    augmented = content[0]["text"].strip()
                    logger.info(f"LLM augmented: '{user_input}' → '{augmented[:80]}...'")
                    return augmented

            logger.warning(f"LLM augment failed: status={response.status_code}")
            return user_input

    except Exception as e:
        logger.warning(f"LLM augment error: {e}")
        return user_input


async def augment_evolution_prompt(
    base_prompt: str,
    target_stage: int,
    stats: dict | None = None,
) -> str:
    """Generate an evolved version of the monster prompt.

    Returns a stage-modified version of the base prompt if LLM is unavailable.
    """
    if not LLM_API_KEY:
        return base_prompt

    stage_names = ["egg", "baby", "child", "adult"]
    stage_name = stage_names[min(target_stage, len(stage_names) - 1)]

    stat_desc = ""
    if stats:
        parts = []
        if stats.get("happiness", 50) > 80:
            parts.append("very happy")
        elif stats.get("happiness", 50) < 30:
            parts.append("sad")
        if stats.get("hunger", 50) < 30:
            parts.append("hungry")
        if stats.get("energy", 50) > 80:
            parts.append("energetic")
        stat_desc = f" The monster is currently {', '.join(parts)}." if parts else ""

    user_msg = (
        f"Base monster: {base_prompt}\n"
        f"Evolving to stage: {stage_name} (stage {target_stage})\n"
        f"{stat_desc}\n"
        f"Create the evolved version prompt."
    )

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT, verify=_ssl_ctx) as client:
            response = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": LLM_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": LLM_MODEL,
                    "max_tokens": 300,
                    "system": EVOLVE_SYSTEM_PROMPT,
                    "messages": [
                        {"role": "user", "content": user_msg}
                    ],
                },
            )

            if response.status_code == 200:
                data = response.json()
                content = data.get("content", [])
                if content and content[0].get("type") == "text":
                    augmented = content[0]["text"].strip()
                    logger.info(f"LLM evolution: stage={target_stage} → '{augmented[:80]}...'")
                    return augmented

            return base_prompt

    except Exception as e:
        logger.warning(f"LLM evolution augment error: {e}")
        return base_prompt
