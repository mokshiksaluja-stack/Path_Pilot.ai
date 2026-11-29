import logging
from langgraph.graph import END
from app.state import GraphState

logger = logging.getLogger("ai-orchestrator.router")


def route_after_review(state: GraphState) -> str:
    """
    Conditional Edge Router for the Schedule Reviewer Critic.
    
    Determines whether execution should:
    1. Terminate successfully at END (review passed or circuit breaker tripped).
    2. Loop back to 'decomposer' for self-correction with diagnostic feedback.
    
    Args:
        state: Current GraphState snapshot.
        
    Returns:
        Node name string to transition to: 'decomposer' or END.
    """
    review_passed = state.get("review_passed", False)
    retry_count = state.get("retry_count", 0)
    has_error = bool(state.get("error_message"))

    logger.info(
        "🔀 [ROUTER] Evaluating transition: review_passed=%s, retry_count=%d, has_error=%s",
        review_passed, retry_count, has_error
    )

    # If review passed or an unrecoverable error occurred, exit to END
    if review_passed or has_error:
        logger.info("🏁 [ROUTER] Routing to END (Workflow Completed)")
        return END

    # In-Memory Circuit Breaker: prevent runaway retry loops
    if retry_count >= 2:
        logger.warning(
            "🛡️ [ROUTER] Circuit breaker tripped (retry_count=%d >= 2). Routing to END to avoid infinite cycles.",
            retry_count
        )
        return END

    # Self-Correction Loop: Route back to Decomposer Node
    logger.info("🔄 [ROUTER] Routing back to 'decomposer' for self-correction loop.")
    return "decomposer"

