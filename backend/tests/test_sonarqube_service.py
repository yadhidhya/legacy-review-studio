import json
import unittest
from unittest.mock import AsyncMock, patch

from services.sonarqube_service import SonarQubeService


class ComputeEngineTaskTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.service = SonarQubeService()

    def test_service_uses_configured_project_key(self):
        with patch("services.sonarqube_service.settings.SONARQUBE_PROJECT_KEY", "existing-project"):
            service = SonarQubeService()

        self.assertEqual(service.project_key, "existing-project")

    async def test_wait_returns_only_after_task_succeeds(self):
        self.service._http_get = AsyncMock(return_value=(200, '{"task":{"status":"SUCCESS"}}'))

        await self.service._wait_for_compute_engine_task("task-1")

        self.service._http_get.assert_awaited_once_with(
            f"{self.service.server_url}/api/ce/task?id=task-1",
            timeout=10.0
        )

    async def test_wait_polls_pending_task_until_success(self):
        self.service._http_get = AsyncMock(side_effect=[
            (200, '{"task":{"status":"PENDING"}}'),
            (200, '{"task":{"status":"SUCCESS"}}')
        ])

        with patch("services.sonarqube_service.asyncio.sleep", new_callable=AsyncMock) as sleep:
            await self.service._wait_for_compute_engine_task("task-2")

        self.assertEqual(self.service._http_get.await_count, 2)
        sleep.assert_awaited_once_with(1.0)

    async def test_missing_task_id_fails(self):
        self.service._http_get = AsyncMock()

        with self.assertRaisesRegex(RuntimeError, "without a ceTaskId"):
            await self.service._wait_for_compute_engine_task(None)

        self.service._http_get.assert_not_awaited()

    async def test_failed_task_fails(self):
        self.service._http_get = AsyncMock(
            return_value=(200, json.dumps({"task": {"status": "FAILED", "errorMessage": "analysis failed"}}))
        )

        with self.assertRaisesRegex(RuntimeError, "analysis failed"):
            await self.service._wait_for_compute_engine_task("task-3")

    async def test_task_request_http_error_fails(self):
        self.service._http_get = AsyncMock(return_value=(403, "forbidden"))

        with self.assertRaisesRegex(RuntimeError, "HTTP 403"):
            await self.service._wait_for_compute_engine_task("task-4")

    async def test_timeout_fails_instead_of_returning_success(self):
        with self.assertRaisesRegex(RuntimeError, "did not complete"):
            await self.service._wait_for_compute_engine_task("task-5", timeout_seconds=0)


if __name__ == "__main__":
    unittest.main()
