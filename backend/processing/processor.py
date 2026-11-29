
import json
import re

from pathlib import Path

from .normalizer import normalize_event


BASE_DIR = Path(__file__).resolve().parents[1]
RAW_DIR = BASE_DIR / "ingestion" / "data" / "raw"
PROCESSED_DIR = BASE_DIR / "data" / "processed"

PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

# Accept only timestamped production CME and GST files.
PRODUCTION_PATTERN = re.compile(
    r"^(CME|GST)_(\d{8})_(\d{6})\.json$"
)


def process_file(filepath):
    """Load and normalize NASA production event data."""

    match = PRODUCTION_PATTERN.match(filepath.name)

    if not match:
        raise ValueError(
            f"Not a valid production filename: {filepath.name}"
        )

    event_type = match.group(1)

    with open(filepath, "r", encoding="utf-8") as file:
        events = json.load(file)

    # Support both single events and event lists.
    if isinstance(events, dict):
        events = [events]
    elif not isinstance(events, list):
        raise ValueError(
            f"Invalid JSON format: {filepath.name}"
        )

    normalized_events = []

    for event in events:
        if not isinstance(event, dict):
            raise ValueError(
                f"Invalid event record in {filepath.name}"
            )

        normalized_events.append(
            normalize_event(event, event_type)
        )

    return normalized_events


def process_all_files():
    """Process valid production NASA JSON files."""

    if not RAW_DIR.exists():
        raise FileNotFoundError(
            f"Raw data directory not found: {RAW_DIR}"
        )

    raw_files = sorted(RAW_DIR.glob("*.json"))

    production_files = [
        filepath
        for filepath in raw_files
        if PRODUCTION_PATTERN.match(filepath.name)
    ]

    for filepath in raw_files:
        if not PRODUCTION_PATTERN.match(filepath.name):
            print(f"Skipping non-production file: {filepath.name}")

    if not production_files:
        raise RuntimeError(
            "No valid production CME/GST files found."
        )

    total_processed = 0
    failed_files = []

    for filepath in production_files:

        output_file = (
            PROCESSED_DIR / f"processed_{filepath.name}"
        )

        # Skip files already processed
        if output_file.exists():
            print(f"Already processed. Skipping: {filepath.name}")
            continue

        print(f"\nProcessing: {filepath.name}")

        try:
            normalized_events = process_file(filepath)

            if not normalized_events:
                print("No events found.")
                continue

            with open(output_file, "w", encoding="utf-8") as file:
                json.dump(
                    normalized_events,
                    file,
                    indent=4
                )

            total_processed += len(normalized_events)

            print(f"Processed events: {len(normalized_events)}")
            print(f"Saved: {output_file.name}")

        except (
            OSError,
            json.JSONDecodeError,
            ValueError,
            TypeError
        ) as error:

            print(f"Processing failed: {filepath.name}: {error}")
            failed_files.append(filepath.name)

    print("\n" + "=" * 45)
    print(f"Total events processed: {total_processed}")
    print(f"Production files found: {len(production_files)}")
    print(f"Files failed: {len(failed_files)}")
    print("=" * 45)

    if failed_files:
        raise RuntimeError(
            f"Processing failed for {len(failed_files)} file(s). "
            "S3 upload must not continue."
        )

    print("Data processing completed successfully!")


if __name__ == "__main__":
    process_all_files()
