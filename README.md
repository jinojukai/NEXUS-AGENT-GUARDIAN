# NEXUS-AGENT-GUARDIAN

Independent safety supervisor above NEXUS-OVERLORD.

## Current scope
- Health heartbeat intake and stale-heartbeat evaluation
- Incident tracking and policy-based local suspension requests
- Human-operator-only resume route
- Bounded audit trail
- Loopback-bound authenticated HTTP API
- No model execution, agent execution, secret access, or cloud permission mutation

## Requirements
Node.js 22+ and npm.

## Setup
1. Copy .env.example to .env and set a unique random GUARDIAN_OPERATOR_TOKEN with at least 32 characters.
2. Install dependencies with npm install.
3. Build with npm run build.
4. Start with npm start.

Do not expose this development API publicly. State is in-memory and local suspension does not yet enforce a stop against a separately deployed Overlord. Read docs/ARCHITECTURE.md and docs/THREAT_MODEL.md.
