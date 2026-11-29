from fastapi import APIRouter, HTTPException, status

from app.nodes.notes_node import generate_milestone_notes
from app.providers import begin_provider_trace, end_provider_trace, get_provider_trace
from app.schemas.request_schema import MilestoneNotesRequest

router = APIRouter(prefix="/notes", tags=["Milestone Notes"])


@router.post("/generate", status_code=status.HTTP_200_OK)
async def generate_notes(request: MilestoneNotesRequest) -> dict:
    trace_token = begin_provider_trace()
    try:
        notes = await generate_milestone_notes(
            goal_title=request.goal_title,
            milestone_title=request.milestone_title,
            skill_level=request.skill_level.value,
            tasks=[task.model_dump() for task in request.tasks],
        )
        return {
            "status": "SUCCESS",
            "agent": "Milestone Notes Synthesizer",
            "notes": notes.model_dump(by_alias=True),
            "providerTrace": get_provider_trace(),
        }
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Milestone notes generation failed: {exc}",
        ) from exc
    finally:
        end_provider_trace(trace_token)
