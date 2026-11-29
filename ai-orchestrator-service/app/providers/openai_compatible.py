from __future__ import annotations

import json
from typing import Any

import httpx
from pydantic import BaseModel

from app.providers.base import ProviderResponse


def _message_content(content: Any) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict):
                parts.append(str(block.get("text") or block.get("content") or json.dumps(block)))
            else:
                parts.append(str(block))
        return "\n".join(parts)
    return str(content)


def normalize_chat_messages(messages: list[Any]) -> list[dict[str, str]]:
    role_map = {"human": "user", "ai": "assistant", "system": "system"}
    normalized: list[dict[str, str]] = []
    for message in messages:
        if isinstance(message, dict):
            role = str(message.get("role", "user"))
            content = message.get("content", "")
        else:
            role = role_map.get(str(getattr(message, "type", "human")), "user")
            content = getattr(message, "content", message)
        normalized.append({"role": role, "content": _message_content(content)})
    return normalized


class OpenAICompatibleProvider:
    def __init__(
        self,
        *,
        name: str,
        api_key: str,
        model: str,
        base_url: str,
        timeout_seconds: float,
        extra_headers: dict[str, str] | None = None,
    ):
        self.name = name
        self.api_key = api_key.strip()
        self.model = model
        self.base_url = base_url.rstrip("/")
        self.timeout_seconds = timeout_seconds
        self.extra_headers = {key: value for key, value in (extra_headers or {}).items() if value}

    @property
    def configured(self) -> bool:
        return bool(self.api_key)

    async def ainvoke(
        self,
        messages: list[Any],
        schema: type[BaseModel],
        temperature: float,
        max_output_tokens: int,
    ) -> ProviderResponse:
        payload = {
            "model": self.model,
            "messages": normalize_chat_messages(messages),
            "temperature": temperature,
            "max_tokens": max_output_tokens,
            "response_format": {
                "type": "json_schema",
                "json_schema": {
                    "name": schema.__name__,
                    "strict": False,
                    "schema": schema.model_json_schema(),
                },
            },
        }
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            **self.extra_headers,
        }
        async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
            response = await client.post(
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            body = response.json()

        choices = body.get("choices") or []
        if not choices:
            raise ValueError(f"{self.name} returned no completion choices")
        content = choices[0].get("message", {}).get("content")
        if not content:
            raise ValueError(f"{self.name} returned an empty completion")
        return ProviderResponse(content=str(content), provider=self.name, model=self.model)
