import logging
from typing import Any
from langgraph.graph import END, START, StateGraph

from app.nodes import (
    architect_node,
    curator_node,
    decomposer_node,
    reviewer_node,
)
from app.router import route_after_review
from app.state import GraphState
from app.providers import begin_provider_trace, end_provider_trace, get_provider_trace

logger = logging.getLogger("ai-orchestrator.graph")


def build_roadmap_graph() -> Any:
    """
    Constructs and compiles the cyclic LangGraph StateGraph workflow
    for the multi-agent curriculum generation pipeline.
    
    Graph Topology:
        START -> architect -> decomposer -> curator -> reviewer
                     ^                                    |
                     |-------- (if review fails) ---------| (conditional edge)
                                                          |
                                                          v (if review passes / circuit breaker)
                                                         END
    """
    workflow = StateGraph(GraphState)

    # 1. Register Specialized Processing Nodes
    workflow.add_node("architect", architect_node)
    workflow.add_node("decomposer", decomposer_node)
    workflow.add_node("curator", curator_node)
    workflow.add_node("reviewer", reviewer_node)

    # 2. Wire guarded edges. An upstream agent error must terminate immediately;
    # continuing with partial state was the root cause of misleading downstream errors.
    workflow.add_edge(START, "architect")
    workflow.add_conditional_edges(
        "architect",
        lambda state: END if state.get("error_message") else "decomposer",
        {"decomposer": "decomposer", END: END},
    )
    workflow.add_conditional_edges(
        "decomposer",
        lambda state: END if state.get("error_message") else "curator",
        {"curator": "curator", END: END},
    )
    workflow.add_conditional_edges(
        "curator",
        lambda state: END if state.get("error_message") else "reviewer",
        {"reviewer": "reviewer", END: END},
    )

    # 3. Wire Conditional Self-Correction Edge with In-Memory Circuit Breaker
    workflow.add_conditional_edges(
        "reviewer",
        route_after_review,
        {
            "decomposer": "decomposer",
            END: END,
        },
    )

    compiled_graph = workflow.compile()
    logger.info("✅ PathPilot AI LangGraph multi-agent StateGraph compiled successfully.")
    return compiled_graph


# Singleton compiled graph instance for application-wide reuse
roadmap_graph = build_roadmap_graph()


async def run_roadmap_pipeline(
    user_query: str,
    target_days: int = 30,
    daily_hours: float = 2.0,
    skill_level: str = "Beginner",
) -> dict[str, Any]:
    """
    Asynchronous runner invoking the compiled StateGraph.
    
    Args:
        user_query: Goal title / prompt from user.
        target_days: Total curriculum span in days.
        daily_hours: Available study hours per day.
        skill_level: Starting proficiency (Beginner, Intermediate, Advanced).
        
    Returns:
        Final GraphState dictionary containing compiled 'final_roadmap' or 'error_message'.
    """
    logger.info(
        "🚀 Invoking LangGraph StateGraph for query='%s', days=%d, hours=%.1f, level=%s",
        user_query, target_days, daily_hours, skill_level
    )

    initial_state: GraphState = {
        "user_query": user_query,
        "target_days": target_days,
        "daily_hours": daily_hours,
        "skill_level": skill_level,
        "retry_count": 0,
        "review_passed": False,
        "review_feedback": None,
        "agent_trace": [],
    }

    trace_token = begin_provider_trace()
    try:
        final_state: dict[str, Any] = await roadmap_graph.ainvoke(initial_state)
        final_state["provider_trace"] = get_provider_trace()
        return final_state
    except Exception as exc:
        logger.error("❌ Unhandled exception during LangGraph execution: %s", exc, exc_info=True)
        return {
            "error_message": f"Pipeline execution failed: {str(exc)}",
            "review_passed": False,
            "final_roadmap": None,
            "provider_trace": get_provider_trace(),
        }
    finally:
        end_provider_trace(trace_token)
