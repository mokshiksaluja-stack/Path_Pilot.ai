from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Protocol

from pydantic import BaseModel


@dataclass(frozen=True)
class ProviderResponse:
    content: str
    provider: str
    model: str


class LLMProvider(Protocol):
    name: str
    model: str

    @property
    def configured(self) -> bool: ...

    async def ainvoke(
        self,
        messages: list[Any],
        schema: type[BaseModel],
        temperature: float,
        max_output_tokens: int,
    ) -> ProviderResponse: ...
