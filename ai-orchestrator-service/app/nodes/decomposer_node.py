import json
import logging
from typing import Any
from app.llm import ainvoke_structured_llm
from app.prompts.decomposer_prompt import DecomposerOutput, get_decomposer_prompt
from app.state import GraphState

logger = logging.getLogger("ai-orchestrator.nodes.decomposer")


async def decomposer_node(state: GraphState) -> dict[str, Any]:
    """
    LangGraph Node: Micro-Task Decomposer.
    
    Responsibility:
    - Slices milestone focus areas into atomic, daily 15-30 minute micro-tasks.
    - Calibrates task count and estimated minutes to fit within the student's daily_hours budget.
    - Assigns difficulty tiers (EASY, MEDIUM, HARD).
    - If looping back from a failed Critic review, incorporates review_feedback for self-correction.
    - Writes `formatted_tasks` and updated `milestones` into the shared GraphState.
    """
    logger.info("======================================================================")
    logger.info("NODE: MICRO-TASK DECOMPOSER (ATOMIC DAILY TASKS)")
    logger.info("======================================================================")

    milestones = state.get("milestones", [])
    target_days = state.get("target_days", 30)
    daily_hours = state.get("daily_hours", 2.0)
    skill_level = state.get("skill_level", "Beginner")
    review_feedback = state.get("review_feedback")
    max_daily_mins = int(daily_hours * 60)

    logger.info(
        "⚙️ Running Decomposer Node: %d milestones, daily_budget=%d mins, feedback=%s",
        len(milestones), max_daily_mins, bool(review_feedback)
    )

    if not milestones:
        logger.warning("No milestones found in state. Skipping decomposer.")
        return {
            "error_message": "Decomposer Node failed: Milestones list is empty in GraphState.",
            "agent_trace": [*state.get("agent_trace", []), {
                "agent": "Task Decomposer", "status": "BLOCKED",
                "detail": "No architect milestones were available",
            }],
        }

    try:
        semantic_feedback = review_feedback
        flat_tasks: list[dict[str, Any]] = []
        updated_milestones: list[dict[str, Any]] = []
        missing_days: list[int] = []

        # A syntactically valid empty response caused the production failure. Perform a
        # semantic retry and require complete day coverage before the next agent runs.
        for semantic_attempt in range(2):
            prompt_template = get_decomposer_prompt(review_feedback=semantic_feedback)
            prompt_value = prompt_template.format_messages(
                target_days=target_days,
                daily_hours=daily_hours,
                max_daily_mins=max_daily_mins,
                skill_level=skill_level,
                milestones_json=json.dumps(milestones, indent=2),
            )

            response: DecomposerOutput = await ainvoke_structured_llm(
                prompt=prompt_value,
                schema=DecomposerOutput,
                temperature=0.2,
            )

            flat_tasks = []
            updated_milestones = []
            for m_decomp in response.milestone_decompositions:
                m_dict = m_decomp.model_dump()
                updated_milestones.append(m_dict)
                for task in m_dict.get("tasks", []):
                    task["milestone_order_index"] = m_dict["order_index"]
                    task["milestone_title"] = m_dict["title"]
                    flat_tasks.append(task)

            covered_days = {int(task.get("day_number", 0)) for task in flat_tasks}
            missing_days = sorted(set(range(1, target_days + 1)) - covered_days)
            if flat_tasks and not missing_days:
                break

            semantic_feedback = (
                "The previous decomposition was incomplete. It produced "
                f"{len(flat_tasks)} tasks and omitted days {missing_days[:20]}. "
                f"Return non-empty milestone decompositions covering every day 1 through {target_days}."
            )
        else:
            raise ValueError(
                f"decomposition remained incomplete after retry; missing days: {missing_days[:20]}"
            )

        logger.info(
            "✅ Decomposer Node succeeded: Generated %d daily tasks across %d milestones.",
            len(flat_tasks), len(updated_milestones)
        )

        return {
            "milestones": updated_milestones,
            "formatted_tasks": flat_tasks,
            "review_feedback": None,  # Reset feedback after processing correction
            "agent_trace": [*state.get("agent_trace", []), {
                "agent": "Task Decomposer", "status": "PASSED",
                "detail": f"Created {len(flat_tasks)} tasks with complete {target_days}-day coverage",
            }],
        }

    except Exception as ex:
        logger.error("❌ Error in decomposer_node: %s", ex, exc_info=True)
        return {
            "error_message": f"Decomposer Node failed: {str(ex)}",
            "agent_trace": [*state.get("agent_trace", []), {
                "agent": "Task Decomposer", "status": "FAILED", "detail": str(ex)
            }],
        }
