# Enterprise Multi-Agent Customer Support

<div align="center">

**A production-minded AI support console powered by LangGraph, Amazon Bedrock, Pinecone, and PostgreSQL**

[Overview](#overview) · [Features](#features) · [Architecture](#architecture) · [Quick Start](#quick-start) · [API](#api-reference) · [Security](#security-notes)

</div>

---

## Overview

Enterprise Multi-Agent Customer Support is a full-stack e-commerce support demonstration built with FastAPI. It routes customer questions to specialized agents, retrieves policy information from Pinecone, maintains thread-scoped memory, stores transactional state in PostgreSQL, and pauses refund requests for human approval.

The included web console provides a customer chat experience and a live agent execution trace.

<div align="center">
  <img src="./assets/langgraph-workflow.png" alt="LangGraph multi-agent workflow" width="720">
</div>

## Features

- **Intelligent routing** for order status, refunds, policy, memory, and general support requests
- **LangGraph workflow** with specialized supervisor, order, policy, approval, and answer agents
- **Amazon Bedrock** for chat generation and 1024-dimension text embeddings
- **Pinecone retrieval** for company policy documents and thread-isolated customer memory
- **PostgreSQL durability** for conversations, events, orders, facts, and refund requests
- **Human-in-the-loop refunds** that require an explicit approval or rejection
- **NeMo Guardrails** plus deterministic prompt-injection and sensitive-data checks
- **Execution observability** with a live event trace and thread-specific history
- **Synthetic demo data** for safe local testing

## Architecture

```mermaid
flowchart LR
    U[Customer] --> W[FastAPI Web Console]
    W --> C[Chat API]
    C --> G[Input Guardrails]
    G --> S[LangGraph Supervisor]

    S --> O[Order Agent]
    S --> P[Policy Agent]
    S --> A[Answer Agent]
    S --> M[Conversation Memory]

    O --> PG[(PostgreSQL)]
    P --> PC[(Pinecone Policy Index)]
    M --> PC
    M --> PG
    O --> H{Human Approval}
    H -->|Approved or Rejected| PG

    O --> B[Amazon Bedrock]
    P --> B
    A --> B
```

## Tech Stack

| Area | Technology |
|---|---|
| API | FastAPI, Uvicorn |
| Agent orchestration | LangGraph |
| Language model | Amazon Bedrock |
| Embeddings | Amazon Titan Embeddings V2 |
| Vector retrieval | Pinecone |
| Persistence | PostgreSQL |
| Guardrails | NVIDIA NeMo Guardrails |
| Observability | RIUS |
| Frontend | HTML, CSS, JavaScript |

## Project Structure

```text
MULTIPAGENT_SHOPPING/
├── app/
│   ├── agents/
│   │   └── workflow.py       # LangGraph routing and agent nodes
│   ├── services/
│   │   ├── aws_client.py     # Bedrock client configuration
│   │   ├── facts.py          # User-declared fact extraction
│   │   ├── guardrails.py     # Input validation and NeMo checks
│   │   ├── llm.py            # Bedrock chat interface
│   │   └── memory.py         # Pinecone indexes and retrieval
│   ├── static/               # Browser assets
│   ├── templates/            # Jinja HTML templates
│   ├── config.py             # Environment settings
│   ├── db.py                 # PostgreSQL schema and data access
│   └── main.py               # FastAPI application and API routes
├── data/
│   ├── orders.json           # Synthetic order records
│   └── policies.json         # Seeded support policies
├── rails/
│   └── config.yml            # NeMo input rail configuration
├── requirements.txt
└── .env                      # Local secrets (not committed)
```

## Quick Start

### Prerequisites

- Python 3.12
- Conda or another Python virtual environment manager
- PostgreSQL database
- AWS account with Amazon Bedrock model access
- Pinecone account

### 1. Create the environment

```powershell
conda create -n project python=3.12 -y
conda activate project
cd "C:\PROJECTS\New folder (2)\MULTIPAGENT_SHOPPING"
pip install -r requirements.txt
```

### 2. Configure environment variables

Copy the example file and fill in your credentials:

```powershell
Copy-Item .env.example .env
```

| Variable | Required | Description |
|---|---:|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `PINECONE_API_KEY` | Yes | Pinecone API key |
| `PINECONE_INDEX` | No | Pinecone index name; default: `enterprise-multi-agent` |
| `PINECONE_CLOUD` | No | Serverless cloud provider; default: `aws` |
| `PINECONE_REGION` | No | Pinecone region; default: `us-east-1` |
| `AWS_ACCESS_KEY_ID` | Yes* | AWS access key |
| `AWS_SECRET_ACCESS_KEY` | Yes* | AWS secret key |
| `AWS_SESSION_TOKEN` | No | Token for temporary AWS credentials |
| `AWS_REGION` | No | AWS region; default: `ap-southeast-2` |
| `BEDROCK_CHAT_MODEL` | No | Bedrock chat model ID |
| `BEDROCK_EMBED_MODEL` | No | Bedrock embedding model ID |
| `ENABLE_NEMO` | No | Enable NeMo input guardrails; default: `true` |
| `RIUS_API_KEY` | No | RIUS observability API key |
| `RIUS_SERVICE_NAME` | No | RIUS service name |
| `RIUS_CAPTURE_CONTENT` | No | Capture request content in RIUS |

\*You may instead use AWS credentials supplied by your local AWS profile or another boto3-supported credential source.

The application uses these example Bedrock model IDs by default:

```text
Chat:       amazon.nova-lite-v1:0
Embedding:  amazon.titan-embed-text-v2:0
```

### 3. Start the application

```powershell
uvicorn app.main:app --reload
```

Open **http://127.0.0.1:8000**.

Interactive API documentation is available at **http://127.0.0.1:8000/docs**.

## Example Questions

```text
Where is ORD-1002?
Refund ORD-1002
What is your return policy?
How long does shipping take?
My name is Alex
What is my name?
I prefer Python
What programming language do I prefer?
```

Try a refund on `ORD-1002` to see the human approval workflow. Refund approvals only update the demo PostgreSQL order record; no real payment transfer is performed.

## API Reference

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | Web support console |
| `GET` | `/api/health` | Application and index health |
| `POST` | `/api/chat` | Start or continue a support case |
| `POST` | `/api/approve` | Approve or reject a pending refund |
| `GET` | `/api/events/{thread_id}` | Retrieve agent execution events |
| `GET` | `/api/history/{thread_id}` | Retrieve conversation history |
| `GET` | `/api/knowledge` | List seeded knowledge documents |
| `GET` | `/api/orders` | List demo orders |
| `GET` | `/api/memory/{thread_id}` | Inspect facts for a thread |
| `GET` | `/api/refund-requests/{thread_id}` | List refund requests for a thread |

### Create a chat case

```powershell
Invoke-RestMethod `
  -Uri "http://127.0.0.1:8000/api/chat" `
  -Method Post `
  -ContentType "application/json" `
  -Body '{"question":"Where is ORD-1002?"}'
```

## Data Model

PostgreSQL stores:

- Orders and refund status
- Chat messages and thread history
- Agent execution events
- Human-approved and rejected refund requests
- Thread-scoped extracted facts
- Seeded knowledge documents

Pinecone stores:

- Searchable company-policy passages
- User facts isolated by a thread ID and namespace

## Security Notes

> This repository is a teaching and demonstration project, not a complete production deployment.

Before exposing the application publicly:

- Add authentication and authorization
- Protect order, memory, event, refund, and knowledge endpoints
- Enforce tenant-level Pinecone and database isolation
- Use a managed AWS credential source instead of long-lived keys
- Add rate limits and request-level audit logging
- Integrate a real payment provider and idempotent refund operations
- Replace demo order IDs with customer-authorized records
- Rotate any credentials that may previously have been committed or shared

## Troubleshooting

### Startup fails with `DATABASE_URL is required`

Set `DATABASE_URL` in `.env`, then restart Uvicorn. The connection string must allow PostgreSQL SSL if required by your provider.

### Pinecone index creation stalls

Confirm that the API key is valid and that `PINECONE_CLOUD` and `PINECONE_REGION` are supported for serverless index creation.

### AWS or Bedrock calls fail

Verify AWS credentials, region, Bedrock model access, and model availability in the configured region.

### The refund stays in approval state

Use `/api/approve` or the web console to approve or reject the pending request. Only one pending request is retained for the same thread and order.

## Acknowledgments

Built for demonstrating multi-agent support systems with durable state, semantic retrieval, input guardrails, and human-in-the-loop decision making.