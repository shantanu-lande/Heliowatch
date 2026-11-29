
import os
import json
import re
import boto3

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from botocore.exceptions import ClientError

# AWS S3 configuration
BUCKET_NAME = os.getenv(
    "S3_BUCKET_NAME",
    "space-weather-platform-data-2026"
)

AWS_REGION = os.getenv("AWS_REGION", "ap-south-1")

s3 = boto3.client(
    "s3",
    region_name=AWS_REGION
)

# Initialize FastAPI
app = FastAPI(
    title="NASA Space Weather API",
    description="API for retrieving processed CME and GST events",
    version="1.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "message": "NASA Space Weather API is running",
        "status": "healthy"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "space-weather-read-api"
    }


def get_events(event_type: str):
    """Load production snapshots and return the latest unique event records."""
    prefix = f"processed/{event_type}/"
    pattern = re.compile(
        rf"^processed_{re.escape(event_type)}_(\d{{8}})_(\d{{6}})\.json$"
    )
    paginator = s3.get_paginator("list_objects_v2")
    matching_keys = []

    try:
        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix=prefix
        ):
            for obj in page.get("Contents", []):
                key = obj.get("Key")
                if not isinstance(key, str):
                    continue

                filename = key.rsplit("/", 1)[-1]
                match = pattern.match(filename)
                if not match:
                    continue

                timestamp = match.group(1) + match.group(2)
                matching_keys.append((timestamp, key))

    except ClientError as error:
        print(f"S3 listing error: {error}")
        raise HTTPException(
            status_code=502,
            detail="Unable to list S3 data files"
        )

    if not matching_keys:
        return []

    matching_keys.sort(key=lambda item: item[0], reverse=True)
    unique_events = {}

    for _, key in matching_keys:
        try:
            response = s3.get_object(
                Bucket=BUCKET_NAME,
                Key=key
            )
            body = response["Body"]
            try:
                data = json.loads(body.read())
            finally:
                body.close()

        except ClientError as error:
            print(f"S3 read error: {error}")
            raise HTTPException(
                status_code=502,
                detail=f"Unable to retrieve {event_type} data from S3"
            )

        except (json.JSONDecodeError, UnicodeDecodeError) as error:
            print(f"Invalid JSON in {key}: {error}")
            raise HTTPException(
                status_code=500,
                detail=f"Invalid JSON in {event_type} snapshot"
            )

        if isinstance(data, dict):
            data = [data]
        elif not isinstance(data, list):
            raise HTTPException(
                status_code=500,
                detail="Invalid snapshot format"
            )

        for event in data:
            if not isinstance(event, dict):
                continue

            raw_data = event.get("raw_data")
            if not isinstance(raw_data, dict):
                raw_data = {}

            if event.get("is_test") is True or raw_data.get("is_test") is True:
                continue

            event_id = next(
                (
                    value
                    for value in (
                        event.get("event_id"),
                        raw_data.get("event_id"),
                        raw_data.get("activityID"),
                        raw_data.get("gstID"),
                        raw_data.get("eventID"),
                        raw_data.get("id"),
                    )
                    if value is not None and value != ""
                ),
                None,
            )

            if event_id is None:
                print(
                    f"Skipping {event_type} record without event ID"
                )
                continue

            event_id = str(event_id)
            if event_id not in unique_events:
                unique_events[event_id] = event

    events = list(unique_events.values())
    print(
        f"{event_type}: loaded {len(events)} unique events "
        f"from {len(matching_keys)} production snapshots"
    )
    return events


@app.get("/api/events/cme")
def get_cme_events():
    events = get_events("CME")

    return {
        "event_type": "CME",
        "count": len(events),
        "events": events
    }


@app.get("/api/events/gst")
def get_gst_events():
    events = get_events("GST")

    return {
        "event_type": "GST",
        "count": len(events),
        "events": events
    }


@app.get("/api/events")
def get_all_events():
    cme_events = get_events("CME")
    gst_events = get_events("GST")

    all_events = cme_events + gst_events

    return {
        "total_events": len(all_events),
        "cme_count": len(cme_events),
        "gst_count": len(gst_events),
        "events": all_events
    }
