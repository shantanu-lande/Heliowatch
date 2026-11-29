
import os
import re
import boto3

from pathlib import Path
from botocore.exceptions import ClientError


class S3Uploader:

    def __init__(self):
        self.bucket_name = os.getenv(
            "S3_BUCKET_NAME",
            "space-weather-platform-data-2026"
        )

        self.region = os.getenv(
            "AWS_REGION",
            "ap-south-1"
        )

        self.s3 = boto3.client(
            "s3",
            region_name=self.region
        )

    def upload_file(self, file_path, s3_key):
        """Upload a production JSON file to Amazon S3."""

        try:
            self.s3.upload_file(
                str(file_path),
                self.bucket_name,
                s3_key,
                ExtraArgs={
                    "ContentType": "application/json"
                }
            )

            print(f"Uploaded successfully: {s3_key}")

        except ClientError as error:
            print(f"Upload failed: {s3_key}")
            raise


def upload_processed_data():
    """Upload only new production JSON files to S3."""

    backend_dir = Path(__file__).resolve().parents[1]
    processed_dir = backend_dir / "data" / "processed"

    if not processed_dir.exists():
        raise FileNotFoundError(
            f"Processed directory not found: {processed_dir}"
        )

    production_pattern = re.compile(
        r"^processed_(CME|GST)_(\d{8})_(\d{6})\.json$"
    )

    production_files = []

    for file_path in processed_dir.glob("*.json"):
        match = production_pattern.match(file_path.name)
        if not match:
            print(f"Skipping non-production file: {file_path.name}")
            continue

        event_type = match.group(1)
        production_files.append((file_path, event_type))

    if not production_files:
        print("No valid production JSON files found.")
        return

    uploader = S3Uploader()

    uploaded_count = 0
    skipped_count = 0

    for file_path, event_type in sorted(production_files):
        s3_key = f"processed/{event_type}/{file_path.name}"

        # Check whether this object already exists.
        try:
            uploader.s3.head_object(
                Bucket=uploader.bucket_name,
                Key=s3_key
            )

            print(f"Already exists in S3. Skipping: {s3_key}")
            skipped_count += 1
            continue

        except ClientError as error:
            error_code = error.response.get(
                "Error", {}
            ).get("Code", "")

            # Only treat a genuine missing object as absent.
            if error_code not in ("404", "NoSuchKey", "NotFound"):
                raise

        uploader.upload_file(file_path, s3_key)
        uploaded_count += 1

    print("\n" + "=" * 45)
    print("S3 UPLOAD COMPLETED")
    print(f"New files uploaded: {uploaded_count}")
    print(f"Existing files skipped: {skipped_count}")
    print("=" * 45)


if __name__ == "__main__":
    upload_processed_data()
