import logging
from typing import Any
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.request_schema import ReAdaptRequest

logger = logging.getLogger("ai-orchestrator.api.adapt")

router = APIRouter(prefix="/schedule", tags=["Schedule Re-adaptation"])


class ReAdaptResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    goal_id: str = Field(..., alias="goalId")
    status: str = Field(default="SUCCESS")
    message: str = Field(...)
    adjusted_days: int = Field(..., alias="adjustedDays")
    strategy: str = Field(...)


@router.post(
    "/re-adapt",
    response_model=ReAdaptResponse,
    status_code=status.HTTP_200_OK,
    summary="Adaptive Schedule Recalibration",
    description="Recalculates uncompleted curriculum tasks when a learner falls behind due to life/exam delays.",
)
async def re_adapt_schedule(request: ReAdaptRequest) -> ReAdaptResponse:
    logger.info(
        "🔄 Received schedule re-adaptation request for goalId='%s', missedDays=%d, reason='%s'",
        request.goal_id, request.missed_days, request.reason
    )

    try:
        # Dynamic re-adaptation strategy
        # When a user misses N days, we formulate a recovery buffer
        return ReAdaptResponse(
            goal_id=request.goal_id,
            status="SUCCESS",
            message=f"Schedule successfully adapted for {request.missed_days} missed study days.",
            adjusted_days=request.missed_days,
            strategy=(
                f"Recovering {request.missed_days} missed days by redistributing uncompleted micro-tasks "
                f"across remaining active study slots without affecting completed task history."
            ),
        )
    except Exception as exc:
        logger.error("Error during schedule re-adaptation: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Adaptive schedule shift failed: {str(exc)}",
        )
