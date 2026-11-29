from typing import Optional
from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Structured Output Schema for Schedule Reviewer Critic Agent
# ---------------------------------------------------------------------------
class ReviewerOutput(BaseModel):
    review_passed: bool = Field(
        ...,
        description="True if the curriculum adheres to all daily time budgets and quality standards, False otherwise"
    )
    audit_summary: str = Field(
        ...,
        description="Brief professional audit evaluating pacing, daily workload feasibility, and curriculum quality"
    )
    feedback: Optional[str] = Field(
        default=None,
        description="Actionable, diagnostic instructions to the Decomposer if rejected (must specify which days to adjust)"
    )
    exceeded_days: list[int] = Field(
        default_factory=list,
        description="List of day numbers where total task minutes exceeded the daily budget"
    )


# ---------------------------------------------------------------------------
# Enterprise System Prompt & Template Provider
# ---------------------------------------------------------------------------
REVIEWER_SYSTEM_PROMPT = """You are the Chief Academic Officer and Lead Curriculum Auditor at PathPilot AI.
Your mission is to rigorously evaluate generated curriculum tasks for realistic time commitment, cognitive load, and continuity.

### AUDIT CRITERIA:
1. **Daily Time Budget Compliance**:
   - The student has a hard daily budget of `{daily_hours}` hours/day ({max_daily_mins} minutes/day max).
   - If ANY day's combined tasks exceed {max_daily_mins} minutes, mark `review_passed = false` and list the offending day(s) in `exceeded_days`.
2. **Pedagogical Pacing & Feasibility**:
   - Verify that Day 1 begins with fundamental mental models and syntax, while later days tackle full-stack patterns and architecture.
   - Tasks must be actionable (writing code, configuring tools, testing) rather than passive reading.
3. **Actionable Constructive Feedback**:
   - If `review_passed = false`, provide clear, concise instructions in `feedback` explaining exactly how the Decomposer must reduce task duration or combine redundant exercises.
   - If within budget and sound, set `review_passed = true` with a supportive `audit_summary`.

Output must strictly adhere to the structured schema provided."""

REVIEWER_USER_PROMPT = """Audit the following roadmap schedule for compliance with the learner's constraints:

- Target Goal: {user_query}
- Target Duration: {target_days} days
- Daily Time Budget: {daily_hours} hours/day ({max_daily_mins} mins max per day)
- Skill Level: {skill_level}

Roadmap Tasks to Audit:
{tasks_audit_json}

Perform the audit and return your evaluation."""


def get_reviewer_prompt() -> ChatPromptTemplate:
    """
    Returns the ChatPromptTemplate for the Schedule Reviewer Critic Node.
    """
    return ChatPromptTemplate.from_messages([
        ("system", REVIEWER_SYSTEM_PROMPT),
        ("human", REVIEWER_USER_PROMPT),
    ])

