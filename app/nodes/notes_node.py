import json
import logging
from typing import Any

from app.llm import ainvoke_structured_llm
from app.prompts.notes_prompt import MilestoneNotesOutput, get_notes_prompt

logger = logging.getLogger("ai-orchestrator.nodes.notes")


async def generate_milestone_notes(
    goal_title: str,
    milestone_title: str,
    skill_level: str,
    tasks: list[dict[str, Any]],
) -> MilestoneNotesOutput:
    """Specialized optional agent invoked only when a learner requests notes."""
    logger.info(
        "📝 Notes Synthesizer started for milestone='%s' with %d tasks",
        milestone_title,
        len(tasks),
    )
    prompt = get_notes_prompt().format_messages(
        goal_title=goal_title,
        milestone_title=milestone_title,
        skill_level=skill_level,
        tasks_json=json.dumps(tasks, indent=2),
    )
    result = await ainvoke_structured_llm(
        prompt=prompt,
        schema=MilestoneNotesOutput,
        temperature=0.2,
    )
    logger.info("✅ Notes Synthesizer completed for milestone='%s'", milestone_title)
    return result
