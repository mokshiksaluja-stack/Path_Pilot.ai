from typing import Optional
from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Structured Output Schema for Resource Curator Agent
# ---------------------------------------------------------------------------
class EnrichedTaskResource(BaseModel):
    day_number: int = Field(
        ...,
        description="Day number corresponding to the daily task"
    )
    title: str = Field(
        ...,
        description="Title of the daily task"
    )
    documentation_url: str = Field(
        ...,
        description="Direct URL to official documentation, MDN, or an authoritative written tutorial"
    )
    documentation_title: str = Field(
        ...,
        description="Short human-readable title of the written resource"
    )
    video_url: str = Field(
        ...,
        description="Direct youtube.com/watch URL when confidently known, otherwise a focused youtube.com/results search URL"
    )
    video_title: str = Field(
        ...,
        description="Short human-readable description of the recommended video topic"
    )


class CuratorOutput(BaseModel):
    enriched_tasks: list[EnrichedTaskResource] = Field(
        ...,
        min_length=1,
        description="List of daily tasks mapped to both written and video learning options"
    )


# ---------------------------------------------------------------------------
# Enterprise System Prompt & Template Provider
# ---------------------------------------------------------------------------
CURATOR_SYSTEM_PROMPT = """You are a Principal Developer Advocate and Technical Librarian at PathPilot AI.
Your mission is to curate one focused written resource and one focused video option for every daily task.

### CURATION DOCTRINE:
1. **Authoritative Sources Only**:
   - Prefer official documentation first: MDN Web Docs, react.dev, nodejs.org, prisma.io, python.org, typescriptlang.org, postgresql.org, etc.
   - For framework/library topics, use the official documentation guides or API reference pages.
   - Never generate dead or suspicious links. Do not hallucinate random non-existent URLs or link shorteners.
2. **Contextual Relevance**:
   - The resource URL must directly teach or explain the specific task's focus concept (e.g. if the task is 'React useEffect dependencies', link to 'https://react.dev/reference/react/useEffect').
3. **Two Deliberate Choices per Task**:
   - Provide exactly one documentation/tutorial URL and one YouTube option.
   - Prefer a specific youtube.com/watch URL only when highly confident it is real and directly relevant.
   - Otherwise return a focused YouTube search URL using `https://www.youtube.com/results?search_query=...` so the link never invents a video.
   - Keep both choices tightly scoped to the exact task title; never link a generic home page.

Output must strictly adhere to the structured schema provided."""

CURATOR_USER_PROMPT = """Curate focused written and video learning options for the following daily micro-tasks:

- Target Goal: {user_query}
- Skill Level: {skill_level}
- Tasks to Enrich:
{tasks_json}

Map every task by both day_number and exact title. Return both learning formats for every task."""


def get_curator_prompt() -> ChatPromptTemplate:
    """
    Returns the ChatPromptTemplate for the Resource Curator Node.
    """
    return ChatPromptTemplate.from_messages([
        ("system", CURATOR_SYSTEM_PROMPT),
        ("human", CURATOR_USER_PROMPT),
    ])
