# Discovery
**Users:** ops agents, D2C brands, COD customers.
**Today:** ops calls each customer by hand after a failed attempt. About 18% of COD orders fail first time; each RTO costs ₹150-200.
**Metrics:** RTO rate, re-attempt success rate, contact-to-resolution rate, time to resolve, wrong-write rate, ₹ per rescue.
**In scope:** chat recovery, reschedule, address fix, prepaid switch, RTO, human takeover.
**Out of scope:** real WhatsApp, payment collection, refunds or discounts.
**Risks:** wrong extraction causing a wrong reschedule, address PII sent to the LLM, TMS failures, unanswered chats.
**Week 1:** review every write by hand for a sample; compare rescue rate against a manual-calling control group.