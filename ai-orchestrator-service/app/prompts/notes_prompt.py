from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field


class NoteConcept(BaseModel):
    title: str = Field(..., min_length=3, max_length=100)
    explanation: str = Field(..., min_length=20, max_length=700)


class MilestoneNotesOutput(BaseModel):
    title: str = Field(..., min_length=5, max_length=160)
    overview: str = Field(..., min_length=40, max_length=1200)
    key_concepts: list[NoteConcept] = Field(..., min_length=2, max_length=8)
    practical_checklist: list[str] = Field(..., min_length=2, max_length=10)
    review_questions: list[str] = Field(..., min_length=2, max_length=8)
    next_step: str = Field(..., min_length=20, max_length=500)


SYSTEM_PROMPT = """You are the PathPilot Milestone Notes Synthesizer, an expert teacher who turns completed learning work into concise, durable revision notes.

Write notes only from the supplied milestone and task content. Do not invent APIs, claims, or facts that are not supported by the learning scope. Use clear student-friendly language, concrete examples, and short explanations. The result should feel like a polished revision sheet—not a transcript and not generic AI prose. Prioritize recall, practical application, and preparation for the next milestone.

Return only the requested structured output."""

USER_PROMPT = """Create a revision pack for this completed learning milestone.

Goal: {goal_title}
Milestone: {milestone_title}
Learner level: {skill_level}
Completed tasks:
{tasks_json}

Synthesize the most important concepts, a practical checklist, review questions, and a short bridge to the next learning step."""


def get_notes_prompt() -> ChatPromptTemplate:
    return ChatPromptTemplate.from_messages([
        ("system", SYSTEM_PROMPT),
        ("human", USER_PROMPT),
    ])
