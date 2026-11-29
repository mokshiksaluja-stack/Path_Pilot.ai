import unittest

import httpx
from pydantic import ValidationError
from pydantic import BaseModel

from app.providers.base import ProviderResponse
from app.providers.router import (
    ProviderChainExhaustedError,
    ProviderRouter,
    begin_provider_trace,
    end_provider_trace,
    get_provider_trace,
)
from app.prompts.decomposer_prompt import DecomposerOutput
from app.schemas.request_schema import GoalRequest, MilestoneNotesRequest, ReAdaptRequest
from app.schemas.roadmap_schema import TaskSchema
from app.services.redis_cache import generate_roadmap_cache_key


class ContractTests(unittest.TestCase):
    def test_goal_request_accepts_frontend_aliases(self):
        request = GoalRequest.model_validate({
            "goalTitle": "Learn Rust",
            "targetDays": 14,
            "dailyHours": 1.5,
            "skillLevel": "Beginner",
        })
        self.assertEqual(request.title, "Learn Rust")
        self.assertEqual(request.target_days, 14)

    def test_goal_request_rejects_invalid_bounds(self):
        with self.assertRaises(ValidationError):
            GoalRequest.model_validate({"goalTitle": "Go", "targetDays": 1})

    def test_readapt_requires_a_meaningful_reason(self):
        with self.assertRaises(ValidationError):
            ReAdaptRequest.model_validate({"goalId": "goal-1", "missedDays": 2, "reason": "no"})

    def test_cache_key_is_normalized_and_deterministic(self):
        first = generate_roadmap_cache_key(" Learn Rust ", 14, 1.5, "Beginner")
        second = generate_roadmap_cache_key("learn rust", 14, 1.5, "beginner")
        self.assertEqual(first, second)
        self.assertTrue(first.startswith("roadmap:cache:"))

    def test_cache_key_collapses_whitespace_and_numeric_formatting(self):
        first = generate_roadmap_cache_key("Master   high level\nsystem design", 30, 1, "Beginner")
        second = generate_roadmap_cache_key("master high level system design", 30, 1.000, " beginner ")
        self.assertEqual(first, second)

    def test_empty_decomposition_is_rejected_before_curator(self):
        with self.assertRaises(ValidationError):
            DecomposerOutput.model_validate({"milestone_decompositions": []})

    def test_task_supports_written_and_video_resources(self):
        task = TaskSchema.model_validate({
            "dayNumber": 1,
            "title": "Practice semantic form labels",
            "description": "Build a labelled field and verify its accessible name.",
            "estimatedMins": 25,
            "documentationUrl": "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/label",
            "videoUrl": "https://www.youtube.com/results?search_query=semantic+forms",
        })
        payload = task.model_dump(by_alias=True)
        self.assertIn("documentationUrl", payload)
        self.assertIn("videoUrl", payload)

    def test_notes_request_requires_completed_task_context(self):
        request = MilestoneNotesRequest.model_validate({
            "goalTitle": "Learn accessible React",
            "milestoneTitle": "Semantic forms",
            "skillLevel": "Intermediate",
            "tasks": [{"title": "Label an input", "description": "Associate a label and input."}],
        })
        self.assertEqual(len(request.tasks), 1)


class _ExampleOutput(BaseModel):
    value: str


class _FakeProvider:
    def __init__(self, name, responses, configured=True):
        self.name = name
        self.model = f"{name}-test-model"
        self.configured = configured
        self.responses = list(responses)
        self.call_count = 0

    async def ainvoke(self, messages, schema, temperature, max_output_tokens):
        self.call_count += 1
        response = self.responses.pop(0)
        if isinstance(response, Exception):
            raise response
        return ProviderResponse(
            content=response,
            provider=self.name,
            model=self.model,
        )


class ProviderFallbackTests(unittest.IsolatedAsyncioTestCase):
    async def test_primary_provider_success_does_not_call_fallback(self):
        primary = _FakeProvider("primary", ['{"value":"primary"}'])
        fallback = _FakeProvider("fallback", ['{"value":"fallback"}'])
        router = ProviderRouter([primary, fallback])

        result = await router.ainvoke_structured(
            [], _ExampleOutput, temperature=0.1, max_output_tokens=100
        )

        self.assertEqual(result.value, "primary")
        self.assertEqual(primary.call_count, 1)
        self.assertEqual(fallback.call_count, 0)

    async def test_rate_limited_primary_falls_back_and_enters_cooldown(self):
        request = httpx.Request("POST", "https://primary.test/chat/completions")
        response = httpx.Response(429, request=request)
        primary = _FakeProvider("primary", [httpx.HTTPStatusError("limited", request=request, response=response)])
        fallback = _FakeProvider("fallback", ['{"value":"fallback"}', '{"value":"again"}'])
        router = ProviderRouter([primary, fallback], cooldown_seconds=60)
        token = begin_provider_trace()
        try:
            first = await router.ainvoke_structured(
                [], _ExampleOutput, temperature=0.1, max_output_tokens=100
            )
            second = await router.ainvoke_structured(
                [], _ExampleOutput, temperature=0.1, max_output_tokens=100
            )
            trace = get_provider_trace()
        finally:
            end_provider_trace(token)

        self.assertEqual(first.value, "fallback")
        self.assertEqual(second.value, "again")
        self.assertEqual(primary.call_count, 1)
        self.assertTrue(any(event["status"] == "SKIPPED_COOLDOWN" for event in trace))

    async def test_invalid_json_retries_then_uses_next_provider(self):
        primary = _FakeProvider("primary", ["not json", "still not json"])
        fallback = _FakeProvider("fallback", ['{"value":"valid"}'])
        router = ProviderRouter([primary, fallback])

        result = await router.ainvoke_structured(
            [], _ExampleOutput, temperature=0.1, max_output_tokens=100
        )

        self.assertEqual(result.value, "valid")
        self.assertEqual(primary.call_count, 2)
        self.assertEqual(fallback.call_count, 1)

    async def test_no_configured_provider_fails_with_actionable_error(self):
        router = ProviderRouter([_FakeProvider("disabled", [], configured=False)])
        with self.assertRaisesRegex(ProviderChainExhaustedError, "No AI provider is configured"):
            await router.ainvoke_structured(
                [], _ExampleOutput, temperature=0.1, max_output_tokens=100
            )


if __name__ == "__main__":
    unittest.main()
