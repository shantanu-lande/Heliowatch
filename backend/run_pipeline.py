
import sys
import subprocess
import logging

from pathlib import Path
from datetime import datetime


BACKEND_DIR = Path(__file__).resolve().parent
LOG_DIR = BACKEND_DIR / "logs"

LOG_DIR.mkdir(parents=True, exist_ok=True)

# Create a separate log file for every execution
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
LOG_FILE = LOG_DIR / f"pipeline_{timestamp}.log"


# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
    handlers=[
        logging.FileHandler(LOG_FILE, encoding="utf-8"),
        logging.StreamHandler(sys.stdout)
    ],
    force=True
)

logger = logging.getLogger("HELIOWATCH")


def run_stage(stage_name, command):
    logger.info("=" * 55)
    logger.info("STARTING: %s", stage_name)
    logger.info("=" * 55)

    try:
        result = subprocess.run(
            command,
            cwd=BACKEND_DIR,
            capture_output=True,
            text=True,
            check=False
        )

        # Save stage output in the pipeline log
        if result.stdout:
            for line in result.stdout.splitlines():
                logger.info("[%s] %s", stage_name, line)

        if result.stderr:
            for line in result.stderr.splitlines():
                logger.error("[%s] %s", stage_name, line)

        if result.returncode != 0:
            raise RuntimeError(
                f"{stage_name} failed with exit code "
                f"{result.returncode}"
            )

        logger.info("%s completed successfully!", stage_name)

    except OSError as error:
        raise RuntimeError(
            f"Could not execute {stage_name}: {error}"
        ) from error


def main():

    start_time = datetime.now()

    logger.info("HELIOWATCH DATA PIPELINE STARTED")
    logger.info("Log file: %s", LOG_FILE)

    stages = [
        (
            "NASA DATA INGESTION",
            [
                sys.executable,
                str(BACKEND_DIR / "ingestion" / "run.py")
            ]
        ),
        (
            "DATA PROCESSING",
            [
                sys.executable,
                "-m",
                "processing.processor"
            ]
        ),
        (
            "AWS S3 UPLOAD",
            [
                sys.executable,
                str(BACKEND_DIR / "storage" / "s3_uploader.py")
            ]
        )
    ]

    try:
        for stage_name, command in stages:
            run_stage(stage_name, command)

        duration = datetime.now() - start_time

        logger.info("=" * 55)
        logger.info("HELIOWATCH PIPELINE COMPLETED SUCCESSFULLY")
        logger.info("Total execution time: %s", duration)
        logger.info("=" * 55)

    except Exception:
        logger.exception("HELIOWATCH PIPELINE FAILED")
        sys.exit(1)


if __name__ == "__main__":
    main()
