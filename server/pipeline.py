"""Tripo3D generation pipeline: generate → rig → animate."""

import asyncio
import uuid
import logging
from contextlib import asynccontextmanager
from pathlib import Path
from enum import Enum
from dataclasses import dataclass, field

from tripo3d import TripoClient, TaskStatus, Animation, RigType, RigSpec


@asynccontextmanager
async def safe_tripo_client(**kwargs):
    """Wrap TripoClient to suppress SSL shutdown timeout on close."""
    client = TripoClient(**kwargs)
    await client.__aenter__()
    try:
        yield client
    finally:
        try:
            await client.__aexit__(None, None, None)
        except (TimeoutError, OSError) as e:
            logging.getLogger(__name__).debug(f"Ignoring client close error: {e}")

from config import TRIPO_API_KEY, TRIPO_MODEL_VERSION, CACHE_DIR
from prompt_builder import build_prompt, build_random_prompt, NEGATIVE_PROMPT
from llm_augment import augment_prompt, augment_evolution_prompt, is_available as llm_available

logger = logging.getLogger(__name__)

# ── Pipeline State ────────────────────────────────


class PipelineStep(str, Enum):
    GENERATE = "generate"
    RIG = "rig"
    ANIMATE = "animate"
    COMPLETE = "complete"
    FAILED = "failed"


@dataclass
class StepStatus:
    step: PipelineStep
    task_id: str | None = None
    status: str = "PENDING"
    progress: int = 0


@dataclass
class PipelineState:
    pipeline_id: str
    status: str = "RUNNING"  # RUNNING | SUCCESS | FAILED
    current_step: PipelineStep = PipelineStep.GENERATE
    overall_progress: int = 0
    steps: list[StepStatus] = field(default_factory=list)
    result: dict | None = None
    error: str | None = None
    prompt_used: str = ""

    def to_dict(self) -> dict:
        return {
            "pipelineId": self.pipeline_id,
            "status": self.status,
            "currentStep": self.current_step.value,
            "overallProgress": self.overall_progress,
            "steps": [
                {"step": s.step.value, "taskId": s.task_id,
                 "status": s.status, "progress": s.progress}
                for s in self.steps
            ],
            "result": self.result,
            "error": self.error,
        }


# ── Active Pipelines ─────────────────────────────

_pipelines: dict[str, PipelineState] = {}


def get_pipeline(pipeline_id: str) -> PipelineState | None:
    return _pipelines.get(pipeline_id)


# ── Animations to generate ───────────────────────

GAME_ANIMATIONS = [
    Animation.IDLE,
    Animation.WALK,
    Animation.JUMP,
    Animation.FALL,
]


# ── Download helper ──────────────────────────────

async def download_model(client: TripoClient, task, prefix: str) -> dict[str, str]:
    """Download model files from a completed task, return local paths."""
    output_dir = CACHE_DIR / "models" / prefix
    output_dir.mkdir(parents=True, exist_ok=True)

    files = await client.download_task_models(task, str(output_dir))
    # Convert absolute paths to relative serve paths
    result = {}
    for key, path_str in files.items():
        if path_str:
            p = Path(path_str)
            result[key] = f"/api/model/{prefix}/{p.name}"
    return result


# ── Main Pipeline ────────────────────────────────

async def run_pipeline(
    mode: str,
    prompt: str,
    stage: int,
    stats: dict | None = None,
    image_token: str | None = None,
    is_evolution: bool = False,
) -> str:
    """Start a full generation pipeline. Returns pipeline_id."""
    pipeline_id = str(uuid.uuid4())[:8]
    prefix = f"{pipeline_id}_stage{stage}"

    state = PipelineState(
        pipeline_id=pipeline_id,
        steps=[
            StepStatus(step=PipelineStep.GENERATE),
            StepStatus(step=PipelineStep.RIG),
            StepStatus(step=PipelineStep.ANIMATE),
        ],
    )
    _pipelines[pipeline_id] = state

    asyncio.create_task(_execute_pipeline(state, mode, prompt, stage, stats, image_token, prefix, is_evolution))
    return pipeline_id


async def _execute_pipeline(
    state: PipelineState,
    mode: str,
    prompt: str,
    stage: int,
    stats: dict | None,
    image_token: str | None,
    prefix: str,
    is_evolution: bool = False,
):
    gen_step, rig_step, anim_step = state.steps

    try:
        async with safe_tripo_client(api_key=TRIPO_API_KEY) as client:

            # ── Step 1: Generate 3D Model ─────────
            state.current_step = PipelineStep.GENERATE
            gen_step.status = "RUNNING"

            if mode == "image" and image_token:
                gen_step.task_id = await client.image_to_model(
                    image=image_token,
                    model_version=TRIPO_MODEL_VERSION,
                )
                state.prompt_used = "(image-based)"
            else:
                if mode == "random":
                    prompt = build_random_prompt()

                # LLM augmentation: enrich user prompt before building
                if llm_available() and prompt:
                    logger.info(f"[{state.pipeline_id}] LLM augmenting prompt...")
                    if is_evolution:
                        prompt = await augment_evolution_prompt(prompt, stage, stats)
                    else:
                        prompt = await augment_prompt(prompt)

                final_prompt = build_prompt(prompt, stage, stats)

                # Sanitize: strip non-ASCII, limit length (Tripo max ~1024 chars)
                final_prompt = final_prompt.encode("ascii", "ignore").decode("ascii").strip()
                if len(final_prompt) > 900:
                    final_prompt = final_prompt[:900].rsplit(",", 1)[0]

                state.prompt_used = final_prompt
                logger.info(f"[{state.pipeline_id}] Final prompt ({len(final_prompt)} chars): {final_prompt[:200]}...")

                gen_step.task_id = await client.text_to_model(
                    prompt=final_prompt,
                    model_version=TRIPO_MODEL_VERSION,
                    texture=True,
                    pbr=True,
                )

            logger.info(f"[{state.pipeline_id}] Generate task: {gen_step.task_id}")

            # Poll generation
            gen_task = await _poll_task(client, gen_step, state, weight_start=0, weight_end=50)
            if gen_task.status != TaskStatus.SUCCESS:
                raise RuntimeError(f"Generation failed: {gen_task.status}")

            gen_step.status = "SUCCESS"
            gen_step.progress = 100

            # Download model
            model_files = await download_model(client, gen_task, prefix)
            logger.info(f"[{state.pipeline_id}] Model downloaded: {model_files}")

            # ── Step 2: Rig ───────────────────────
            state.current_step = PipelineStep.RIG
            rig_step.status = "RUNNING"

            rig_step.task_id = await client.rig_model(
                original_model_task_id=gen_step.task_id,
                out_format="glb",
                rig_type=RigType.BIPED,
                spec=RigSpec.TRIPO,
            )
            logger.info(f"[{state.pipeline_id}] Rig task: {rig_step.task_id}")

            rig_task = await _poll_task(client, rig_step, state, weight_start=50, weight_end=70)
            if rig_task.status != TaskStatus.SUCCESS:
                # Rigging failed — still usable without animation
                logger.warning(f"[{state.pipeline_id}] Rig failed, continuing without animation")
                rig_step.status = "FAILED"
                anim_step.status = "SKIPPED"
                state.status = "SUCCESS"
                state.current_step = PipelineStep.COMPLETE
                state.overall_progress = 100
                state.result = {**model_files, "animations": {}}
                return

            rig_step.status = "SUCCESS"
            rig_step.progress = 100

            # ── Step 3: Animate ───────────────────
            state.current_step = PipelineStep.ANIMATE
            anim_step.status = "RUNNING"

            animations: dict[str, str] = {}
            total_anims = len(GAME_ANIMATIONS)

            for i, anim in enumerate(GAME_ANIMATIONS):
                anim_name = anim.name.lower()
                anim_prefix = f"{prefix}_{anim_name}"

                anim_task_id = await client.retarget_animation(
                    original_model_task_id=rig_step.task_id,
                    animation=anim,
                    out_format="glb",
                    bake_animation=True,
                )

                anim_task = await client.wait_for_task(anim_task_id)
                if anim_task.status == TaskStatus.SUCCESS:
                    anim_files = await download_model(client, anim_task, anim_prefix)
                    animations[anim_name] = anim_files.get("model", "")

                frac = int(70 + (30 * (i + 1) / total_anims))
                state.overall_progress = frac
                anim_step.progress = int(100 * (i + 1) / total_anims)

            anim_step.status = "SUCCESS"
            anim_step.progress = 100

            # ── Complete ──────────────────────────
            state.status = "SUCCESS"
            state.current_step = PipelineStep.COMPLETE
            state.overall_progress = 100
            state.result = {
                **model_files,
                "animations": animations,
                "prompt": state.prompt_used,
            }
            logger.info(f"[{state.pipeline_id}] Pipeline complete!")

    except Exception as e:
        logger.error(f"[{state.pipeline_id}] Pipeline error: {e}")
        state.status = "FAILED"
        state.current_step = PipelineStep.FAILED
        state.error = str(e)


async def _poll_task(
    client: TripoClient,
    step: StepStatus,
    state: PipelineState,
    weight_start: int,
    weight_end: int,
):
    """Poll a Tripo task, updating progress along the way."""
    while True:
        task = await client.wait_for_task(step.task_id, timeout=600)
        step.progress = task.progress or 0
        state.overall_progress = weight_start + int(
            (weight_end - weight_start) * (step.progress / 100)
        )
        return task
