# Thumbtack Webhooks API

Node.js/Express implementation of the Thumbtack Lead Hub webhook receiver.

## Features

- `POST /api/thumbtack/lead` accepts flexible JSON and always acknowledges with HTTP 200
- Optional Thumbtack custom-header authorization
- Hostinger MySQL persistence for leads, webhook logs, and email logs
- Intelligent flat/nested payload extraction
- Microsoft Graph lead notification emails
- Lead listing, detail, deletion, and statistics APIs
- Daily JSON file logs in `logs/`
- Integrated testing and diagnostics dashboard

## Run

```powershell
npm install
npm run dev
```

Open:

```text
http://localhost:5050
```

## API

```text
POST   /api/thumbtack/lead
GET    /api/thumbtack/leads
GET    /api/thumbtack/leads/:id
DELETE /api/thumbtack/leads/:id
GET    /api/thumbtack/stats
GET    /api/debug/email-logs
GET    /api/debug/webhook-logs
GET    /health
```

Copy `.env.example` to `.env` and supply database and Microsoft Graph credentials for each deployment environment.

## Thumbtack webhook setup

Use this endpoint URL in Thumbtack:

```text
https://YOUR-DOMAIN.com/api/thumbtack/lead
```

For the optional `Custom Header` authorization in Thumbtack, set:

```text
Header name:  WEBHOOK_HEADER_NAME value from .env
Header value: WEBHOOK_HEADER_VALUE value from .env
```

The lead table created by the app is named `leads`.
