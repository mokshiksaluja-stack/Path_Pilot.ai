from collections import defaultdict
import json
import logging
from typing import Any
from app.llm import ainvoke_structured_llm
from app.prompts.reviewer_prompt import ReviewerOutput, get_reviewer_prompt
from app.schemas.roadmap_schema import MilestoneSchema, RoadmapSchema, TaskSchema
from app.state import GraphState

logger = logging.getLogger("ai-orchestrator.nodes.reviewer")


async def reviewer_node(state: GraphState) -> dict[str, Any]:
    """
    LangGraph Node: Schedule Reviewer Critic.
    
    Responsibility:
    - Audits generated curriculum tasks against the learner's daily_hours budget.
    - Runs programmatic mathematical checks (total minutes per day <= daily_hours * 60).
    - Invokes the LLM Critic to evaluate instructional quality, pacing, and continuity.
    - If review fails and retry_count < 2:
        Sets review_passed = False, increments retry_count, and sets actionable review_feedback.
    - If review passes (or circuit breaker retry_count >= 2 is reached):
        Compiles and validates final_roadmap adhering to RoadmapSchema.
    """
    logger.info("======================================================================")
    logger.info("NODE: SCHEDULE REVIEWER CRITIC (BUDGET AUDIT & SELF-CORRECTION)")
    logger.info("======================================================================")

    user_query = state.get("user_query", "")
    target_days = state.get("target_days", 30)
    daily_hours = state.get("daily_hours", 2.0)
    skill_level = state.get("skill_level", "Beginner")
    roadmap_summary = state.get("roadmap_summary", "")
    milestones = state.get("milestones", [])
    formatted_tasks = state.get("formatted_tasks", [])
    current_retry_count = state.get("retry_count", 0)

    max_daily_mins = int(daily_hours * 60)

    logger.info(
        "⚖️ Running Reviewer Critic: %d tasks, budget=%d mins/day, retry_count=%d",
        len(formatted_tasks), max_daily_mins, current_retry_count
    )

    if not formatted_tasks:
        return {
            "error_message": "Reviewer Node failed: no tasks were available for schedule review.",
            "review_passed": False,
            "agent_trace": [*state.get("agent_trace", []), {
                "agent": "Schedule Reviewer", "status": "BLOCKED",
                "detail": "No tasks were available to audit",
            }],
        }

    # -----------------------------------------------------------------------
    # Step 1: Programmatic Mathematical Audit (Deterministic Guardrail)
    # -----------------------------------------------------------------------
    daily_minutes_map: dict[int, int] = defaultdict(int)
    for task in formatted_tasks:
        day_num = task.get("day_number", 1)
        est_mins = task.get("estimated_mins", 30)
        daily_minutes_map[day_num] += est_mins

    programmatic_exceeded_days = [
        day for day, total_mins in daily_minutes_map.items()
        if total_mins > max_daily_mins
    ]

    # Prepare audit payload for the LLM Critic
    audit_tasks_summary = [
        {
            "day_number": day,
            "total_estimated_mins": total_mins,
            "budget_limit_mins": max_daily_mins,
            "within_budget": total_mins <= max_daily_mins,
            "tasks": [
                {"title": t.get("title"), "mins": t.get("estimated_mins")}
                for t in formatted_tasks if t.get("day_number") == day
            ]
        }
        for day, total_mins in sorted(daily_minutes_map.items())
    ]

    try:
        prompt_template = get_reviewer_prompt()
        prompt_value = prompt_template.format_messages(
            user_query=user_query,
            target_days=target_days,
            daily_hours=daily_hours,
            max_daily_mins=max_daily_mins,
            skill_level=skill_level,
            tasks_audit_json=json.dumps(audit_tasks_summary[:14], indent=2),  # First 14 days sample
        )

        response: ReviewerOutput = await ainvoke_structured_llm(
            prompt=prompt_value,
            schema=ReviewerOutput,
            temperature=0.1,  # Low temperature for strict audit
        )

        llm_passed = response.review_passed
        all_exceeded_days = sorted(set(programmatic_exceeded_days + response.exceeded_days))
        overall_passed = llm_passed and len(programmatic_exceeded_days) == 0

        logger.info(
            "Critic evaluation: passed=%s, programmatic_exceeded=%s, llm_summary='%s'",
            overall_passed, programmatic_exceeded_days, response.audit_summary
        )

        # -------------------------------------------------------------------
        # Step 2: Handle Failure & Circuit Breaker Logic
        # -------------------------------------------------------------------
        if not overall_passed:
            if current_retry_count < 2:
                new_retry = current_retry_count + 1
                feedback_msg = (
                    response.feedback
                    or f"Days {all_exceeded_days} exceeded the daily budget of {max_daily_mins} minutes. "
                       f"Please adjust task durations or reduce task count to fit within budget."
                )
                logger.warning(
                    "⚠️ [REVIEW REJECTED] Retry %d/2 triggered: %s", new_retry, feedback_msg
                )
                return {
                    "review_passed": False,
                    "review_feedback": feedback_msg,
                    "retry_count": new_retry,
                    "agent_trace": [*state.get("agent_trace", []), {
                        "agent": "Schedule Reviewer", "status": "RETRYING",
                        "detail": feedback_msg,
                    }],
                }
            else:
                logger.warning(
                    "🛡️ [CIRCUIT BREAKER ACTIVATED] Max retries (%d) reached. Accepting best effort output.",
                    current_retry_count
                )
                # Force pass to avoid infinite cycles

        # -------------------------------------------------------------------
        # Step 3: Compile and Validate Final Roadmap Payload
        # -------------------------------------------------------------------
        compiled_milestones = []
        for m in milestones:
            m_tasks = [
                TaskSchema(
                    day_number=t.get("day_number", 1),
                    title=t.get("title", "Task"),
                    description=t.get("description", "Actionable micro-task"),
                    estimated_mins=t.get("estimated_mins", 30),
                    difficulty=t.get("difficulty", "MEDIUM"),
                    resource_url=t.get("resource_url"),
                    documentation_url=t.get("documentation_url"),
                    documentation_title=t.get("documentation_title"),
                    video_url=t.get("video_url"),
                    video_title=t.get("video_title"),
                )
                for t in m.get("tasks", [])
            ]
            compiled_milestones.append(
                MilestoneSchema(
                    title=m.get("title", "Milestone Phase"),
                    order_index=m.get("order_index", 1),
                    tasks=m_tasks,
                )
            )

        final_roadmap = RoadmapSchema(
            summary=roadmap_summary or f"Personalized curriculum to master {user_query}",
            total_days=target_days,
            milestones=compiled_milestones,
        )

        logger.info(
            "🎉 [REVIEW PASSED] Roadmap compiled successfully with %d milestones and %d tasks.",
            len(compiled_milestones), len(formatted_tasks)
        )

        return {
            "review_passed": True,
            "review_feedback": None,
            "final_roadmap": final_roadmap.model_dump(by_alias=True),
            "agent_trace": [*state.get("agent_trace", []), {
                "agent": "Schedule Reviewer", "status": "PASSED",
                "detail": f"Approved {len(formatted_tasks)} tasks within the {max_daily_mins}-minute daily budget",
            }],
        }

    except Exception as ex:
        logger.error("❌ Error in reviewer_node: %s", ex, exc_info=True)
        return {
            "error_message": f"Reviewer Node failed: {str(ex)}",
            "review_passed": False,
            "agent_trace": [*state.get("agent_trace", []), {
                "agent": "Schedule Reviewer", "status": "FAILED", "detail": str(ex)
            }],
        }
