# HELIOWATCH — Space Weather Intelligence

React and Vite dashboard for NASA DONKI coronal mass ejection (CME) and
geomagnetic storm (GST) observations. The frontend reads the existing
FastAPI `GET /api/events` endpoint and does not include fixture event data.

## Run locally

Install dependencies and start the Vite development server:

```sh
npm install
npm run dev
```

By default the dashboard requests `http://127.0.0.1:8000/api/events`. To point
the frontend at another API host, set `VITE_API_BASE_URL` before starting or
building the app. For example, create a local `.env.local` file:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
```

The value is the API origin only; the frontend appends `/api/events`.

## Checks

```sh
npm run lint
npm run build
```

CME charts are rendered with native HTML and SVG; no chart package is required.
