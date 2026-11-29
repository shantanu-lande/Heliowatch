# HELIOWATCH — Space Weather Monitoring Platform

A NASA DONKI-powered space weather monitoring platform that automates event ingestion, data processing, AWS S3 storage, and visualization through a React dashboard.

## Overview

HELIOWATCH is a cloud-focused data engineering and monitoring project designed to collect and process space weather events from NASA's DONKI (Database Of Notifications, Knowledge, Information) API.

The platform uses a Python-based ingestion and processing pipeline, Amazon S3 for data storage, FastAPI for serving processed event data, and React for dashboard visualization.

The project demonstrates practical implementation of cloud storage, API integration, automation, data processing, and application deployment concepts.

## Architecture

```text
          NASA DONKI API
                 |
                 v
        Python Data Ingestion
                 |
                 v
          Raw JSON Data
                 |
                 v
       Data Processing Layer
          (Normalization)
                 |
                 v
       Processed JSON Data
                 |
                 v
          Amazon S3
                 |
                 v
          FastAPI Read API
                 |
                 v
          React Dashboard
```

## Key Features

- **NASA API Integration:** Retrieves Coronal Mass Ejection (CME) and Geomagnetic Storm (GST) event data from NASA DONKI.
- **Incremental Data Ingestion:** Collects new events while avoiding duplicate records.
- **Data Processing:** Normalizes raw NASA event records into a consistent structure.
- **AWS S3 Storage:** Uploads processed JSON files to Amazon S3 and skips files that already exist.
- **REST API:** Provides endpoints to retrieve processed space weather events.
- **Interactive Dashboard:** Displays event information and analytical metrics using React.
- **Automated Pipeline:** Runs ingestion, processing, and S3 upload as sequential stages.
- **Logging and Error Handling:** Records pipeline execution details and stops processing when a stage fails.
- **Scheduled Execution:** Uses Windows Task Scheduler for periodic local pipeline execution.

## Technology Stack

| Category | Technologies |
|---|---|
| Data Source | NASA DONKI API |
| Programming | Python |
| Backend API | FastAPI |
| Frontend | React, JavaScript, CSS |
| Cloud Storage | Amazon S3 |
| AWS SDK | Boto3 |
| Data Format | JSON |
| Automation | Python subprocess, Windows Task Scheduler |
| Testing | Pytest |
| Development Tools | VS Code, Git, GitHub |

## Project Structure

```text
HELIOWATCH/
│
├── backend/
│   ├── ingestion/
│   │   ├── app/
│   │   │   └── nasa_client.py
│   │   └── run.py
│   │
│   ├── processing/
│   │   ├── normalizer.py
│   │   └── processor.py
│   │
│   ├── read-api/
│   │   └── app.py
│   │
│   ├── storage/
│   │   └── s3_uploader.py
│   │
│   ├── logs/
│   ├── requirements.txt
│   └── run_pipeline.py
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── tests/
│   └── unit/
│
├── infrastructure/
├── docs/
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.12
- Node.js and npm
- An AWS account
- AWS credentials with the required S3 permissions
- NASA API key

### 1. Clone the Repository

```bash
git clone https://github.com/shantanu-lande/Heliowatch.git
cd Heliowatch
```

### 2. Configure the Backend

Install Python dependencies:

```bash
pip install -r backend/requirements.txt
```

Create a `.env` file inside the `backend/` directory:

```env
NASA_API_KEY=your_nasa_api_key
S3_BUCKET_NAME=your_s3_bucket_name
AWS_REGION=ap-south-1
```

Configure AWS credentials using your preferred secure method, such as AWS CLI profiles or an IAM role.

Do not commit `.env` files or AWS credentials to GitHub.

### 3. Run the Data Pipeline

From the backend directory:

```bash
cd backend
python run_pipeline.py
```

The pipeline executes these stages in sequence:

1. NASA data ingestion
2. JSON data processing and normalization
3. Processed data upload to Amazon S3

Execution logs are stored in the backend logs directory.

### 4. Start the FastAPI Backend

From the backend directory:

```bash
uvicorn app:app --app-dir read-api --reload
```

The API will be available at:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 5. Start the React Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your terminal.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API root |
| GET | `/health` | Health check |
| GET | `/api/events` | Retrieve available events |
| GET | `/api/events/cme` | Retrieve CME events |
| GET | `/api/events/gst` | Retrieve GST events |

## AWS Storage

Amazon S3 is used to store processed event data in JSON format.

The uploader checks whether an object already exists before uploading it, helping avoid unnecessary duplicate uploads.

The FastAPI read API retrieves processed event files from S3 to serve the dashboard.

## Testing

Run the unit tests from the project root:

```bash
python -m pytest tests/unit
```

## Future Improvements

- Deploy the backend API to AWS.
- Host the React dashboard using Amazon S3 and CloudFront.
- Move scheduled pipeline execution to a cloud-based scheduler.
- Add automated CI/CD using GitHub Actions.
- Introduce monitoring, alerting, and improved operational visibility.
- Expand event coverage and analytical capabilities.
- Implement AWS infrastructure provisioning using Terraform.

## Author

**Shantanu Ashok Lande**

GitHub: [@shantanu-lande](https://github.com/shantanu-lande)

Project Repository: [HELIOWATCH](https://github.com/shantanu-lande/Heliowatch)

---

*HELIOWATCH — Turning NASA space weather data into actionable visual insights.*