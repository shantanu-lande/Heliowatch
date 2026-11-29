import importlib.util
import json
from io import BytesIO
from pathlib import Path
from unittest import TestCase
from unittest.mock import MagicMock, patch


APP_PATH = (
    Path(__file__).resolve().parents[2]
    / "backend"
    / "read-api"
    / "app.py"
)

spec = importlib.util.spec_from_file_location("space_weather_read_api", APP_PATH)
read_api = importlib.util.module_from_spec(spec)
with patch("boto3.client", return_value=MagicMock()):
    spec.loader.exec_module(read_api)


class GetEventsTests(TestCase):
    def setUp(self):
        self.s3 = MagicMock()
        read_api.s3 = self.s3

    def test_combines_snapshots_and_keeps_latest_non_test_event_with_id(self):
        latest_key = "processed/CME/processed_CME_20261128_090000.json"
        older_key = "processed/CME/processed_CME_20261127_090000.json"
        pages = [
            {
                "Contents": [
                    {"Key": latest_key},
                    {"Key": "processed/CME/processed_CME_TEST_20261128.json"},
                    {"Key": "processed/CME/processed_CME_latest.json"},
                ]
            },
            {"Contents": [{"Key": older_key}]},
        ]
        snapshots = {
            latest_key: [
                {"event_id": "shared", "revision": "latest"},
                {"event_id": "new", "revision": "latest"},
                {"event_id": "test", "is_test": True},
                {"raw_data": {"is_test": True}, "event_id": "raw-test"},
                {"revision": "missing-id"},
                None,
            ],
            older_key: [
                {"event_id": "shared", "revision": "older"},
                {"event_id": "old", "revision": "older"},
            ],
        }
        bodies = []

        def get_object(*, Bucket, Key):
            body = BytesIO(json.dumps(snapshots[Key]).encode("utf-8"))
            bodies.append(body)
            return {"Body": body}

        self.s3.get_paginator.return_value.paginate.return_value = pages
        self.s3.get_object.side_effect = get_object

        events = read_api.get_events("CME")

        self.assertEqual(
            events,
            [
                {"event_id": "shared", "revision": "latest"},
                {"event_id": "new", "revision": "latest"},
                {"event_id": "old", "revision": "older"},
            ],
        )
        self.assertEqual(
            [call.kwargs["Key"] for call in self.s3.get_object.call_args_list],
            [latest_key, older_key],
        )
        self.assertTrue(all(body.closed for body in bodies))

    def test_returns_empty_list_when_no_production_files_match(self):
        self.s3.get_paginator.return_value.paginate.return_value = [
            {
                "Contents": [
                    {"Key": "processed/GST/processed_GST_TEST_20261128.json"},
                    {"Key": "processed/GST/unrelated.json"},
                ]
            }
        ]

        self.assertEqual(read_api.get_events("GST"), [])
        self.s3.get_object.assert_not_called()


if __name__ == "__main__":
    import unittest

    unittest.main()
