# 🚨 Mission-Critical Incident Management System (IMS)

## Overview

This system simulates a real-world production incident response platform used in large-scale distributed systems. It ingests high-volume failure signals, aggregates duplicate alerts using debounce logic, and enforces structured resolution workflows with mandatory Root Cause Analysis (RCA).

---

## 🏗️ Architecture

External Services
      |
      v
POST /api/signals
      |
Rate Limiter + Validation
      |
      v
BullMQ Queue / Redis Buffer
      |
      v
Async Worker Pool
  |        |        |
  v        v        v
MongoDB  PostgreSQL Redis Dashboard Cache
Raw Logs Work Items  Hot Active State

---

## ⚙️ Tech Stack

- Backend: Node.js, TypeScript, Express  
- Async Processing: BullMQ + Redis  
- Raw Signal Store: MongoDB  
- Source of Truth: PostgreSQL + Prisma  
- Dashboard Cache: Redis  
- Frontend: React + Vite  
- Testing: Vitest  
- Containerization: Docker Compose  

---

## 🚀 Key Features

- Async signal ingestion using queue  
- Backpressure-safe design  
- Debounce aggregation of duplicate signals  
- Incident lifecycle state machine  
- Mandatory RCA before closure  
- MTTR calculation  
- Raw signal audit trail  
- Redis-based dashboard caching  

---

## 📉 Backpressure Handling

The ingestion API does not directly write everything to databases. It validates the signal and pushes it to BullMQ.

If PostgreSQL or MongoDB is slow, requests are still accepted into Redis-backed queue storage. Workers process signals with controlled concurrency.

Failed jobs retry with exponential backoff, ensuring resilience under high load.

---

## ⏱️ MTTR Calculation

Mean Time To Resolution:

MTTR = Incident End Time - Incident Start Time

Automatically computed when RCA is submitted.

---

## 📦 Setup

docker compose up --build

---

## 🌐 Access

Frontend: http://localhost:5173  
Backend health: http://localhost:5001/api/health  

---

## 🗄️ Database Migration

docker exec -it ims-backend npx prisma generate  
docker exec -it ims-backend npx prisma migrate dev --name init  

---

## 🧪 Send Mock Failure Events

docker exec -it ims-backend node scripts/mockSignals.js  

---

## 📡 API Examples

### Ingest Signal

curl -X POST http://localhost:5001/api/signals \
-H "Content-Type: application/json" \
-d '{
  "componentId":"CACHE_CLUSTER_01",
  "severity":"P2",
  "message":"Redis timeout",
  "timestamp":"2026-05-04T10:00:00Z",
  "payload":{"latencyMs":2500}
}'

---

### Submit RCA

curl -X POST http://localhost:5001/api/incidents/<incident-id>/rca \
-H "Content-Type: application/json" \
-d '{
  "rootCauseCategory":"Database",
  "fixApplied":"Restarted DB and restored connection pool",
  "preventionSteps":"Added failover checks and alerting",
  "incidentStartTime":"2026-05-04T10:00:00Z",
  "incidentEndTime":"2026-05-04T10:25:00Z"
}'

---

## 🧪 Demo Flow

1. Start the system using Docker Compose  
2. Send mock signals  
3. Observe incidents in dashboard  
4. Notice debounced aggregation  
5. Move through lifecycle (OPEN → INVESTIGATING → RESOLVED → CLOSED)  
6. Try closing without RCA → rejected  
7. Submit RCA → close successfully  

---

## 📸 Screenshots

- Dashboard View  
- RCA Submission  
- Raw Signal Logs  

---

## 📁 Folder Structure

/backend  
  /src  
  /prisma  
  /scripts  

/frontend  
  /src  

---

## 📌 Note

This system is designed to run locally via Docker due to its multi-service architecture involving Redis, MongoDB, and PostgreSQL.

---

## 👩‍💻 Author

Riya Bisen