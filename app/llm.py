import logging
from typing import Any, TypeVar
from langchain_core.messages import HumanMessage
from langchain_core.output_parsers import PydanticOutputParser
from pydantic import BaseModel
from app.providers import get_provider_router

logger = logging.getLogger("ai-orchestrator.llm")

T = TypeVar("T", bound=BaseModel)


async def ainvoke_structured_llm(
    prompt: Any,
    schema: type[T],
    temperature: float = 0.2
) -> T:
    """
    Executes an asynchronous LLM call enforcing native structured JSON schema.
    
    Args:
        prompt: ChatPromptValue, list of messages, or formatted prompt.
        schema: The Pydantic BaseModel class defining expected output structure.
        temperature: Sampling temperature (default 0.2 for deterministic output).
        
    Returns:
        Instance of schema (Pydantic model) populated with validated model predictions.
    """
    parser = PydanticOutputParser(pydantic_object=schema)
    if hasattr(prompt, "to_messages"):
        messages = list(prompt.to_messages())
    elif isinstance(prompt, list):
        messages = list(prompt)
    else:
        messages = [HumanMessage(content=str(prompt))]

    messages.append(HumanMessage(content=(
        "Return only one valid JSON object. Do not use Markdown fences or commentary. "
        "Follow this nested schema exactly:\n" + parser.get_format_instructions()
    )))

    return await get_provider_router().ainvoke_structured(
        messages,
        schema,
        temperature=temperature,
        max_output_tokens=8192,
    )


def invoke_structured_llm(
    prompt: Any,
    schema: type[T],
    temperature: float = 0.2
) -> T:
    """
    Synchronous variant for test scripts or blocking invocations.
    """
    raise RuntimeError(
        "Synchronous LLM invocation is disabled; use ainvoke_structured_llm so provider failover remains active."
    )
