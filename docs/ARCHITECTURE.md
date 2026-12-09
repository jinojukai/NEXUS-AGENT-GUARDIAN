# NEXUS-AGENT-GUARDIAN

Independent safety supervisor above NEXUS-OVERLORD.

## Authority
1. Human administrator: final authority for sensitive administrative decisions.
2. Guardian: independently observes systems and may request local suspension of NEXUS-OVERLORD.
3. Overlord: highest orchestration authority over child systems, but cannot disable or rewrite Guardian policy.
4. Specialist systems and agents: retain their own scoped execution permissions.

Guardian is not an unrestricted superuser. It cannot read secrets, execute agent work, change external IAM, or grant itself cloud permissions.

## Behavior
- Missing or stale Overlord heartbeat changes mode to DEGRADED.
- Critical Overlord incidents and policy-bypass/tamper indicators request suspension.
- Resume requires an authenticated operator action and a reason.
- Audit records are bounded in-memory records in this initial version.
- Default bind is loopback only.

## Critical limitation
Suspension currently changes Guardian's local state and emits an auditable control request. It does NOT stop a separately deployed Overlord until an independently authenticated enforcement adapter is implemented and tested. Do not call this production fail-safe.
