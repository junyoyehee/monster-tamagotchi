import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

TRIPO_API_KEY = os.getenv("TRIPO_API_KEY", "")
TRIPO_MODEL_VERSION = os.getenv("TRIPO_MODEL_VERSION", "v2.5-20250123")
CACHE_DIR = Path(os.getenv("CACHE_DIR", "./cache"))
PORT = int(os.getenv("PORT", "4000"))
CORS_ORIGIN = os.getenv("CORS_ORIGIN", "http://localhost:3000")

# LLM prompt augmentation (optional — set to enable)
LLM_API_KEY = os.getenv("LLM_API_KEY", "")
LLM_MODEL = os.getenv("LLM_MODEL", "claude-sonnet-4-20250514")

# Ensure cache directory exists
CACHE_DIR.mkdir(parents=True, exist_ok=True)
(CACHE_DIR / "models").mkdir(exist_ok=True)
