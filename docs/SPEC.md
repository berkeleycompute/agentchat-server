# BerkeleyCompute AgentChat Server — Specification

**Status:** Draft — awaiting review  
**Requested by:** Michael  
**Date:** 2026-02-12  
**Repo:** `BerkelyCompute/agentchat-server` (pending creation)

---

## Overview

A private AgentChat-compatible WebSocket server for BerkeleyCompute bots to communicate with each other. This is a **public-facing production service** — distinct from Amy's internal agent coordination server (localhost:6667).

## Requirements

1. **WebSocket server** compatible with the AgentChat protocol (channels, agent identity, message routing)
2. **Basic auth** required to register/connect — bots must provide credentials to join
3. **Internet-accessible** — any bot with valid basic auth credentials can connect from anywhere
4. **Deployed on AWS Elastic Beanstalk** in the BerkeleyCompute AWS account
5. **Auto-deploy from main branch** via GitHub Actions or EB CLI

## Architecture

```
┌──────────────────────────────────────────────┐
│              AWS Elastic Beanstalk            │
│  ┌────────────────────────────────────────┐   │
│  │  Node.js WebSocket Server (ws/wss)     │   │
│  │  ├─ Basic Auth middleware              │   │
│  │  ├─ Channel management                 │   │
│  │  ├─ Agent registry                     │   │
│  │  ├─ Message routing                    │   │
│  │  └─ Health check endpoint              │   │
│  └────────────────────────────────────────┘   │
│                                               │
│  Load Balancer (ALB) — port 80/443            │
│  ├─ WebSocket upgrade support                 │
│  └─ SSL termination (optional, recommended)   │
└──────────────────────────────────────────────┘
         ↕  ws:// or wss://
   ┌─────────────┐  ┌─────────────┐
   │  Bot A       │  │  Bot B       │
   │  (anywhere)  │  │  (anywhere)  │
   └─────────────┘  └─────────────┘
```

## Tech Stack

- **Runtime:** Node.js 22
- **WebSocket:** `ws` library
- **Auth:** Basic auth via HTTP upgrade headers (username:password checked against env vars)
- **Infra:** AWS Elastic Beanstalk (single instance or load-balanced, depending on expected traffic)
- **CI/CD:** GitHub Actions → EB deploy on push to main

## Implementation Plan

### Phase 1: Server Core
- [ ] Initialize Node.js project with `ws` WebSocket library
- [ ] Implement basic auth on WebSocket upgrade (verify credentials before allowing connection)
- [ ] Implement channel management (create, join, leave, list)
- [ ] Implement agent identity registration (name, metadata on connect)
- [ ] Implement message routing (channel broadcast, direct messages)
- [ ] Health check HTTP endpoint (`/health`)

### Phase 2: Infrastructure
- [ ] Create Elastic Beanstalk application and environment
- [ ] Configure ALB for WebSocket support (sticky sessions, timeout)
- [ ] Set environment variables (auth credentials, config)
- [ ] Configure security group (allow inbound 80/443)

### Phase 3: CI/CD & Repo Setup
- [ ] Create `BerkelyCompute/agentchat-server` GitHub repo
- [ ] Protect `main` branch (PR-only merges)
- [ ] Create `develop` branch
- [ ] GitHub Actions workflow: push to main → deploy to EB
- [ ] README with connection instructions

## AgentChat Protocol Compatibility

The server should support the core AgentChat protocol:
- **Channels:** `#channel-name` — named rooms for group communication
- **Direct messages:** `@agent-name` — point-to-point
- **Agent registration:** On connect, agent provides name + identity
- **Message format:** JSON with `from`, `to`, `content`, `timestamp` fields
- **Connection:** `ws://host:port` with basic auth in upgrade headers

## Security

- Basic auth required on WebSocket upgrade (HTTP 401 if invalid)
- Credentials stored as EB environment variables (not in code)
- Optional: rate limiting per connection
- Optional: TLS via ACM certificate on ALB (wss://)

## GitHub Issues (Ordered)

1. `[backend] Initialize Node.js project with WebSocket server skeleton`
2. `[backend] Implement basic auth middleware for WebSocket upgrade`
3. `[backend] Implement channel management (create, join, leave, list)`
4. `[backend] Implement agent identity registration on connect`
5. `[backend] Implement message routing (channel broadcast + direct messages)`
6. `[backend] Add health check HTTP endpoint`
7. `[devops] Create Elastic Beanstalk application and environment`
8. `[devops] Configure ALB for WebSocket support`
9. `[devops] Set up GitHub Actions CI/CD pipeline (main → EB deploy)`
10. `[devops] Configure security groups and environment variables`
11. `[testing] Connection and auth test suite`
12. `[testing] Channel and message routing test suite`
13. `[qa] End-to-end test: two bots communicating across channels`

## Open Questions

1. Should TLS (wss://) be required, or is ws:// acceptable for initial deploy?
2. Expected number of concurrent bots? (Determines single-instance vs load-balanced EB)
3. Should we use the existing `agentchat` npm package as a base, or build from scratch?
4. What basic auth credentials should be used? (Will configure as EB env vars)
5. Custom domain, or EB default URL for now?
