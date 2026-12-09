# Threat model

Protected properties:
- Overlord cannot change Guardian policy through this API.
- Overlord cannot resume itself.
- Guardian has no secret-reading or arbitrary execution capability.
- Control decisions are recorded in a local audit trail.

Known limitations:
- State is lost on restart.
- Shared bearer token is for local development, not public multi-user production.
- No cryptographic service identity, replay protection, durable audit storage, alert delivery, or external suspension adapter.
- Host compromise can bypass this application; retain independent infrastructure controls and human oversight.

Next milestones:
1. Durable append-only audit storage.
2. Signed service identities and replay protection.
3. Least-privilege heartbeat producers.
4. Independently administered Overlord enforcement adapter.
5. Alerting and tested recovery procedures.
