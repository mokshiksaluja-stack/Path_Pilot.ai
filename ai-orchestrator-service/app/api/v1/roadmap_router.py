import logging
from time import perf_counter
from fastapi import APIRouter, HTTPException, status
from app.graph import run_roadmap_pipeline
from app.config.settings import get_settings
from app.schemas.request_schema import GoalRequest
from app.schemas.roadmap_schema import GeneratedRoadmapEnvelope, RoadmapSchema
from app.services.redis_cache import (
    generate_roadmap_cache_key,
    get_cached_roadmap,
    set_cached_roadmap,
)

logger = logging.getLogger("ai-orchestrator.api.roadmap")

router = APIRouter(prefix="/roadmap", tags=["Roadmap Generation"])


@router.post(
    "/generate",
    response_model=GeneratedRoadmapEnvelope,
    status_code=status.HTTP_200_OK,
    summary="Generate Personalized Learning Roadmap",
    description=(
        "Executes the multi-agent LangGraph curriculum generation pipeline. "
        "Checks Redis for deterministic cache hits before invoking LLM agents."
    ),
)
async def generate_roadmap(request: GoalRequest) -> GeneratedRoadmapEnvelope:
    logger.info(
        "📥 Received roadmap generation request: title='%s', days=%d, hours=%.1f, level=%s",
        request.title, request.target_days, request.daily_hours, request.skill_level.value
    )

    # -----------------------------------------------------------------------
    # Step 1: Check deterministic SHA-256 Redis cache.
    # -----------------------------------------------------------------------
    cache_key = generate_roadmap_cache_key(
        title=request.title,
        target_days=request.target_days,
        daily_hours=request.daily_hours,
        skill_level=request.skill_level.value,
    )

    lookup_started = perf_counter()
    cached_roadmap = await get_cached_roadmap(cache_key)
    lookup_ms = round((perf_counter() - lookup_started) * 1000, 2)
    key_fingerprint = cache_key.rsplit(":", 1)[-1][:12]
    if cached_roadmap:
        logger.info("⚡ Serving cached roadmap for key: %s (0 LLM Tokens Consumed)", cache_key)
        validated_roadmap = RoadmapSchema.model_validate(cached_roadmap)
        return GeneratedRoadmapEnvelope(
            status="SUCCESS",
            cached=True,
            roadmap=validated_roadmap,
            agent_trace=[{
                "agent": "Redis Cache",
                "status": "HIT",
                "detail": "Returned a roadmap previously approved by the full four-agent pipeline",
            }],
            provider_trace=[],
            cache={
                "status": "HIT",
                "lookupMs": lookup_ms,
                "keyFingerprint": key_fingerprint,
                "ttlSeconds": get_settings().CACHE_TTL_SECONDS,
            },
        )

    # -----------------------------------------------------------------------
    # Step 2: Cache Miss -> Invoke LangGraph Multi-Agent Pipeline
    # -----------------------------------------------------------------------
    logger.info("🤖 Executing LangGraph state machine for goal: '%s'", request.title)
    final_state = await run_roadmap_pipeline(
        user_query=request.title,
        target_days=request.target_days,
        daily_hours=request.daily_hours,
        skill_level=request.skill_level.value,
    )

    if final_state.get("error_message"):
        error_msg = final_state.get("error_message")
        logger.error("Pipeline reported error: %s", error_msg)
        provider_limited = "429" in error_msg or "quota" in error_msg.lower() or "resourceexhausted" in error_msg.lower()
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS if provider_limited else status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=(
                "The AI planning service has reached its current usage limit. Please try again later or configure a paid Gemini key."
                if provider_limited
                else f"Roadmap generation pipeline failed: {error_msg}"
            ),
        )

    raw_final_roadmap = final_state.get("final_roadmap")
    if not raw_final_roadmap:
        logger.error("Pipeline completed without generating a final roadmap.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to compile structured roadmap from agent pipeline.",
        )

    validated_roadmap = RoadmapSchema.model_validate(raw_final_roadmap)

    # -----------------------------------------------------------------------
    # Step 3: Write Output to Redis Cache (7-Day TTL)
    # -----------------------------------------------------------------------
    cache_saved = await set_cached_roadmap(
        cache_key=cache_key,
        roadmap_data=validated_roadmap.model_dump(by_alias=True),
    )

    return GeneratedRoadmapEnvelope(
        status="SUCCESS",
        cached=False,
        roadmap=validated_roadmap,
        agent_trace=final_state.get("agent_trace", []),
        provider_trace=final_state.get("provider_trace", []),
        cache={
            "status": "MISS_STORED" if cache_saved else "MISS_NOT_STORED",
            "lookupMs": lookup_ms,
            "keyFingerprint": key_fingerprint,
            "ttlSeconds": get_settings().CACHE_TTL_SECONDS if cache_saved else 0,
        },
    )
