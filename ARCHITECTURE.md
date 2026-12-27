# Architecture
TMS (webhook) -> agent orchestrator -> web chat -> TMS write-back -> ops console

- `src/tms.js`: rate limit (28/min per key), retry with backoff, pagination, deterministic Idempotency-Key.
- `src/agent.js`: the LLM extracts intent and details; code validates dates and pincodes and decides writes.
- `src/store.js`: conversations, timeline, opt-outs, PII masking.
- `server.js`: eval hooks, webhook, console API, reminders.