from __future__ import annotations

from contextvars import ContextVar, Token
from functools import lru_cache
import logging
from time import monotonic, perf_counter
from typing import Any

import httpx
from langchain_core.messages import AIMessage, HumanMessage
from langchain_core.output_parsers import PydanticOutputParser
from pydantic import BaseModel

from app.config.settings import Settings, get_settings
from app.providers.base import LLMProvider
from app.providers.gemini import GeminiProvider
from app.providers.openai_compatible import OpenAICompatibleProvider

logger = logging.getLogger("ai-orchestrator.providers")

T = type[BaseModel]
_provider_trace: ContextVar[list[dict[str, Any]] | None] = ContextVar(
    "provider_trace", default=None
)


class ProviderChainExhaustedError(RuntimeError):
    """Raised only after every configured provider has failed or is cooling down."""


def begin_provider_trace() -> Token:
    return _provider_trace.set([])


def get_provider_trace() -> list[dict[str, Any]]:
    return list(_provider_trace.get() or [])


def end_provider_trace(token: Token) -> None:
    _provider_trace.reset(token)


def _append_trace(event: dict[str, Any]) -> None:
    trace = _provider_trace.get()
    if trace is not None:
        trace.append(event)


def _safe_error(exc: Exception) -> str:
    if isinstance(exc, httpx.HTTPStatusError):
        return f"HTTP {exc.response.status_code}"
    return type(exc).__name__


def _should_cool_down(exc: Exception) -> bool:
    if isinstance(exc, (httpx.TimeoutException, httpx.NetworkError, httpx.HTTPStatusError)):
        return True
    text = f"{type(exc).__name__} {exc}".casefold()
    markers = (
        "429", "quota", "resourceexhausted", "rate limit", "timeout",
        "unavailable", "authentication", "permission", "api key",
    )
    return any(marker in text for marker in markers)


class ProviderRouter:
    def __init__(
        self,
        providers: list[LLMProvider],
        *,
        cooldown_seconds: int = 60,
    ):
        self.providers = providers
        self.cooldown_seconds = cooldown_seconds
        self._cooldown_until: dict[str, float] = {}

    @property
    def configured_providers(self) -> list[str]:
        return [provider.name for provider in self.providers if provider.configured]

    def status(self) -> dict[str, Any]:
        now = monotonic()
        return {
            "order": [provider.name for provider in self.providers],
            "configured": self.configured_providers,
            "providers": [
                {
                    "name": provider.name,
                    "model": provider.model,
                    "configured": provider.configured,
                    "coolingDown": self._cooldown_until.get(provider.name, 0) > now,
                }
                for provider in self.providers
            ],
        }

    async def ainvoke_structured(
        self,
        messages: list[Any],
        schema: type[BaseModel],
        *,
        temperature: float,
        max_output_tokens: int,
    ) -> BaseModel:
        parser = PydanticOutputParser(pydantic_object=schema)
        failures: list[str] = []
        attempted = 0

        for provider in self.providers:
            if not provider.configured:
                _append_trace({
                    "provider": provider.name,
                    "model": provider.model,
                    "status": "SKIPPED_NOT_CONFIGURED",
                    "schema": schema.__name__,
                })
                continue

            cooldown_remaining = self._cooldown_until.get(provider.name, 0) - monotonic()
            if cooldown_remaining > 0:
                _append_trace({
                    "provider": provider.name,
                    "model": provider.model,
                    "status": "SKIPPED_COOLDOWN",
                    "schema": schema.__name__,
                    "retryAfterSeconds": round(cooldown_remaining, 1),
                })
                continue

            attempted += 1
            provider_messages = list(messages)
            for format_attempt in range(2):
                started = perf_counter()
                response = None
                try:
                    response = await provider.ainvoke(
                        provider_messages,
                        schema,
                        temperature,
                        max_output_tokens,
                    )
                    result = parser.parse(response.content)
                    latency_ms = round((perf_counter() - started) * 1000, 2)
                    _append_trace({
                        "provider": response.provider,
                        "model": response.model,
                        "status": "SUCCESS",
                        "schema": schema.__name__,
                        "attempt": format_attempt + 1,
                        "latencyMs": latency_ms,
                    })
                    logger.info(
                        "Provider %s/%s completed schema %s in %.2fms",
                        response.provider, response.model, schema.__name__, latency_ms,
                    )
                    return result
                except Exception as exc:
                    latency_ms = round((perf_counter() - started) * 1000, 2)
                    error_name = _safe_error(exc)
                    failures.append(f"{provider.name}:{error_name}")
                    _append_trace({
                        "provider": provider.name,
                        "model": provider.model,
                        "status": "FAILED",
                        "schema": schema.__name__,
                        "attempt": format_attempt + 1,
                        "error": error_name,
                        "latencyMs": latency_ms,
                    })
                    logger.warning(
                        "Provider %s failed schema %s attempt %d: %s",
                        provider.name, schema.__name__, format_attempt + 1, error_name,
                    )

                    if _should_cool_down(exc):
                        self._cooldown_until[provider.name] = monotonic() + self.cooldown_seconds
                        break
                    if format_attempt == 0:
                        raw_content = str(getattr(response, "content", "")) if response else ""
                        if raw_content:
                            provider_messages.append(AIMessage(content=raw_content))
                        provider_messages.append(HumanMessage(content=(
                            "The previous response did not validate against the required JSON schema. "
                            "Correct it and return only one complete JSON object."
                        )))

        if attempted == 0 and not self.configured_providers:
            raise ProviderChainExhaustedError(
                "No AI provider is configured. Set at least one provider API key."
            )

        summary = ", ".join(failures[-6:]) or "all configured providers are cooling down"
        raise ProviderChainExhaustedError(
            f"All configured AI providers failed ({summary})."
        )


def _build_provider(name: str, settings: Settings) -> LLMProvider | None:
    if name == "gemini":
        return GeminiProvider(
            settings.GEMINI_API_KEY,
            settings.GEMINI_MODEL,
            settings.AI_PROVIDER_TIMEOUT_SECONDS,
        )
    if name == "groq":
        return OpenAICompatibleProvider(
            name="groq",
            api_key=settings.GROQ_API_KEY,
            model=settings.GROQ_MODEL,
            base_url="https://api.groq.com/openai/v1",
            timeout_seconds=settings.AI_PROVIDER_TIMEOUT_SECONDS,
        )
    if name == "openrouter":
        return OpenAICompatibleProvider(
            name="openrouter",
            api_key=settings.OPENROUTER_API_KEY,
            model=settings.OPENROUTER_MODEL,
            base_url="https://openrouter.ai/api/v1",
            timeout_seconds=settings.AI_PROVIDER_TIMEOUT_SECONDS,
            extra_headers={
                "HTTP-Referer": settings.OPENROUTER_SITE_URL,
                "X-Title": settings.OPENROUTER_APP_NAME,
            },
        )
    if name == "xai":
        return OpenAICompatibleProvider(
            name="xai",
            api_key=settings.XAI_API_KEY,
            model=settings.XAI_MODEL,
            base_url="https://api.x.ai/v1",
            timeout_seconds=settings.AI_PROVIDER_TIMEOUT_SECONDS,
        )
    logger.warning("Ignoring unknown AI provider in AI_PROVIDER_ORDER: %s", name)
    return None


@lru_cache()
def get_provider_router() -> ProviderRouter:
    settings = get_settings()
    names = [name.strip().casefold() for name in settings.AI_PROVIDER_ORDER.split(",") if name.strip()]
    providers = [provider for name in names if (provider := _build_provider(name, settings))]
    return ProviderRouter(providers, cooldown_seconds=settings.AI_PROVIDER_COOLDOWN_SECONDS)
