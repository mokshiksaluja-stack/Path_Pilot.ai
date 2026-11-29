from __future__ import annotations

from typing import Any
from urllib.parse import quote

import httpx
from pydantic import BaseModel

from app.providers.base import ProviderResponse
from app.providers.openai_compatible import normalize_chat_messages


class GeminiProvider:
    name = "gemini"

    def __init__(self, api_key: str, model: str, timeout_seconds: float):
        self.api_key = api_key.strip()
        self.model = model
        self.timeout_seconds = timeout_seconds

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
        normalized = normalize_chat_messages(messages)
        system_text = "\n\n".join(
            message["content"] for message in normalized if message["role"] == "system"
        )
        contents = [
            {
                "role": "model" if message["role"] == "assistant" else "user",
                "parts": [{"text": message["content"]}],
            }
            for message in normalized
            if message["role"] != "system"
        ]
        payload: dict[str, Any] = {
            "contents": contents,
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_output_tokens,
                "responseMimeType": "application/json",
                "responseJsonSchema": schema.model_json_schema(),
            },
        }
        if system_text:
            payload["systemInstruction"] = {"parts": [{"text": system_text}]}

        model_name = quote(self.model, safe="")
        async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
            response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent",
                headers={"x-goog-api-key": self.api_key, "Content-Type": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            body = response.json()

        candidates = body.get("candidates") or []
        if not candidates:
            raise ValueError("gemini returned no candidates")
        parts = candidates[0].get("content", {}).get("parts") or []
        content = "\n".join(str(part.get("text", "")) for part in parts if part.get("text"))
        if not content:
            raise ValueError("gemini returned an empty completion")
        return ProviderResponse(
            content=content,
            provider=self.name,
            model=self.model,
        )
