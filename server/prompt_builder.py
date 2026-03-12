"""Prompt construction for monster generation at each evolution stage."""

import random

STYLE_PREFIX = (
    "3D game character, chibi proportions, cartoon style, "
    "simple clean geometry, single character, centered, "
    "neutral background, tamagotchi style virtual pet"
)

NEGATIVE_PROMPT = (
    "realistic, photorealistic, human, multiple characters, "
    "complex background, text, watermark, low quality, blurry, "
    "NSFW, violent, scary, horror"
)

STAGE_MODIFIERS = [
    # Stage 0: Egg
    "a mysterious magical egg, smooth oval shape, glowing softly, "
    "slight cracks with light coming through, mystical energy aura",
    # Stage 1: Baby
    "a tiny baby monster, just hatched, small and round body, "
    "big cute eyes, stubby limbs, adorable and helpless",
    # Stage 2: Child
    "a young monster, growing up, developing features, "
    "visible teeth and small horns, playful energetic pose, medium size",
    # Stage 3: Adult
    "a majestic fully grown monster, impressive and powerful, "
    "detailed wings or armor, dynamic confident pose, large size",
]

CREATURE_TYPES = [
    "dragon", "slime", "cat", "fox", "bunny", "bear",
    "owl", "penguin", "robot", "ghost", "mushroom",
    "dinosaur", "unicorn", "phoenix", "turtle",
]

COLORS = [
    "blue", "red", "green", "purple", "gold",
    "pink", "orange", "teal", "white", "rainbow",
]

FEATURES = [
    "horns", "wings", "tail", "antennae", "spikes",
    "fur", "scales", "shell", "crystal", "flames",
]


def build_stat_influence(stats: dict) -> str:
    """Convert current stats to appearance modifiers."""
    traits = []
    happiness = stats.get("happiness", 50)
    hunger = stats.get("hunger", 50)
    cleanliness = stats.get("cleanliness", 50)
    energy = stats.get("energy", 50)

    if happiness > 80:
        traits.append("happy expression, bright vibrant colors")
    elif happiness < 30:
        traits.append("sad droopy expression, muted desaturated colors")

    if hunger < 30:
        traits.append("thin, slightly gaunt")

    if cleanliness < 30:
        traits.append("a bit messy, rough texture")

    if energy > 80:
        traits.append("energetic dynamic pose, glowing eyes")

    return ", ".join(traits) if traits else "neutral expression"


def build_prompt(base_prompt: str, stage: int, stats: dict | None = None) -> str:
    """Build a full generation prompt for the given stage."""
    stage = min(stage, len(STAGE_MODIFIERS) - 1)
    parts = []

    if base_prompt:
        parts.append(base_prompt)

    parts.append(STAGE_MODIFIERS[stage])

    if stats:
        influence = build_stat_influence(stats)
        if influence:
            parts.append(influence)

    parts.append(STYLE_PREFIX)

    return ", ".join(parts)


def build_random_prompt() -> str:
    """Generate a random base prompt for a new monster."""
    creature = random.choice(CREATURE_TYPES)
    color = random.choice(COLORS)
    feature = random.choice(FEATURES)
    return f"a cute {color} {creature} with {feature}"
