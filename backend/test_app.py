import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from app import DEMOS, STAGES, app, demo_stage


def frames(response):
    return [(lines[0][7:], json.loads(lines[1][6:]))
            for frame in response.text.split("\n\n")
            if (lines := frame.splitlines()) and lines[0].startswith("event: ")]


class SimulationTests(unittest.TestCase):
    def setUp(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, {"AEGIS_DB": str(Path(folder) / "test.db"), "GEMINI_API_KEY": ""}))
        self.client = self.enterContext(TestClient(app))

    def run_demo(self, demo_id):
        return self.client.post("/api/simulations/stream", json={"mode": "demo", "demo_id": demo_id})

    def test_all_demos_stream_validate_and_save(self):
        ids = [demo["id"] for demo in self.client.get("/api/demos").json()]
        self.assertEqual(ids, ["water", "supplier", "fleet"])
        for demo_id in ids:
            with self.subTest(demo=demo_id):
                response = self.run_demo(demo_id)
                self.assertIn("text/event-stream", response.headers["content-type"])
                events = frames(response)
                self.assertEqual([(row["role"], row["status"]) for _, row in events[:-1]],
                                 [(role, status) for role, _, _ in STAGES for status in ("running", "complete")])
                kind, result = events[-1]
                self.assertEqual(kind, "result")
                self.assertEqual(result["mode"], "demo")
                self.assertEqual(len(result["outputs"]["Revision"]["futures"]), 9)
                self.assertNotEqual(result["outputs"]["Simulation"]["futures"], result["outputs"]["Revision"]["futures"])
                self.assertEqual(self.client.get("/api/simulations/" + result["id"]).json(), result)
        self.assertEqual(len(self.client.get("/api/simulations").json()), 3)

    def test_review_persists_only_valid_status_and_index(self):
        _, result = frames(self.run_demo("water"))[-1]
        url = "/api/simulations/" + result["id"]
        self.assertEqual(self.client.patch(url + "/actions/0", json={"status": "approved"}).status_code, 200)
        self.assertEqual(self.client.patch(url + "/actions/1", json={"status": "invalid"}).status_code, 422)
        self.assertEqual(self.client.patch(url + "/actions/-1", json={"status": "rejected"}).status_code, 404)
        self.assertEqual(self.client.get(url).json()["approvals"], ["approved", "pending"])

    def test_missing_live_key_does_not_run_a_demo(self):
        response = self.client.post("/api/simulations/stream", json={"mode": "live", "scenario": "A city will change its bus fleet."})
        self.assertEqual(response.status_code, 503)
        self.assertEqual(self.client.get("/api/simulations").json(), [])

    def test_live_makes_six_distinct_calls_with_shared_validated_context(self):
        calls = []
        original_client = httpx.AsyncClient

        def provider(request):
            payload = json.loads(request.content)
            prior = json.loads(payload["contents"][0]["parts"][0]["text"])["prior"]
            role = STAGES[len(calls)][0]
            self.assertEqual(list(prior), [stage[0] for stage in STAGES[:len(calls)]])
            self.assertIn(role + " agent", payload["systemInstruction"]["parts"][0]["text"])
            self.assertEqual(request.headers["x-goog-api-key"], "mock-key")
            response_schema = payload["generationConfig"]["responseJsonSchema"]
            self.assertEqual(response_schema["type"], "object")
            self.assertTrue(response_schema["required"])
            calls.append(role)
            text = json.dumps(demo_stage(role, DEMOS["fleet"]))
            return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": text}]}}]})

        with patch.dict(os.environ, {"GEMINI_API_KEY": "mock-key"}), patch(
            "app.httpx.AsyncClient", side_effect=lambda **kwargs: original_client(transport=httpx.MockTransport(provider), **kwargs)
        ):
            result = frames(self.client.post("/api/simulations/stream", json={"mode": "live", "scenario": "A city will change its bus fleet."}))[-1]
        self.assertEqual(calls, [role for role, _, _ in STAGES])
        self.assertEqual(result[0], "result")
        self.assertEqual(result[1]["mode"], "live")

    def test_invalid_provider_output_ends_stream_without_saving(self):
        original_client = httpx.AsyncClient
        invalid = httpx.MockTransport(lambda _: httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "{}"}]}}]}))
        with patch.dict(os.environ, {"GEMINI_API_KEY": "mock-key"}), patch(
            "app.httpx.AsyncClient", side_effect=lambda **kwargs: original_client(transport=invalid, **kwargs)
        ):
            events = frames(self.client.post("/api/simulations/stream", json={"mode": "live", "scenario": "A city will change its bus fleet."}))
        self.assertEqual(events[-1][0], "failure")
        self.assertIn("structured response", events[-1][1]["message"])
        self.assertEqual(self.client.get("/api/simulations").json(), [])
