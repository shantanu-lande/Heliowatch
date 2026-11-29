
from datetime import datetime, timezone


def get_first_value(event, *keys):
    """Return the first available, non-empty event field."""
    for key in keys:
        value = event.get(key)
        if value is not None and value != "":
            return value
    return None


def normalize_event(event, event_type="UNKNOWN"):
    """
    Normalize NASA space weather event data
    into a consistent structure.
    """

    if not isinstance(event, dict):
        raise ValueError("Event must be a dictionary")

    normalized = {
        "event_id": get_first_value(
            event,
            "event_id",
            "activityID",
            "gstID",
            "eventID"
        ),

        "event_type": get_first_value(
            event,
            "event_type",
            "eventType",
            "type"
        ) or event_type,

        "event_time": get_first_value(
            event,
            "start_time",
            "startTime",
            "beginTime",
            "submissionTime"
        ),

        "source": get_first_value(
            event,
            "source",
            "source_name"
        ),

        "source_url": get_first_value(
            event,
            "source_url",
            "link"
        ),

        "processed_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "raw_data": event
    }

    return normalized
