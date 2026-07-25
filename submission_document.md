Lead Management Platform — Job Qualification Task Submission
Candidate Name: Abhi Shekar Pulla
Position Applied: Software Engineer / Full Stack Developer
Submission Date: July 25, 2026
Live Deployed Frontend URL: https://lead-management-platform-alpha.vercel.app
Live Deployed Backend API URL: https://lead-management-platform.onrender.com/api/v1
Public GitHub Repository: https://github.com/abhishekar004/lead-management-platform

AI Usage Declaration
During the development of Lead Management Platform, AI tools (Google DeepMind's Antigravity pair-programming AI agent) were utilized as an agentic assistant for initial project boilerplate scaffolding, drafting test cases with Jest & Supertest, and syntax formatting of technical documentation. All system architecture decisions, security logic (server-side role guards, httpOnly JWT cookies, honeypot protection), state transition validation rules, and risk prioritization trade-offs were thoroughly reviewed, validated, and personalized to reflect production engineering standards.

Task A Deliverables Summary — Production Lead Management Platform
Live Deployed Frontend Service: https://lead-management-platform-alpha.vercel.app
Live Deployed Backend API: https://lead-management-platform.onrender.com/api/v1
GitHub Repository: https://github.com/abhishekar004/lead-management-platform
Seeded Demo Role Credentials:
- Admin Role:  admin@example.com  / AdminPass123! (Full company lead visibility, team assignment, user management)
- Member Role: member@example.com / MemberPass123! (Restricted to assigned and unassigned claimable leads)

Key Features Implemented:
- Input Validation & Honeypot Safeguard: Public lead capture form (/public-capture) with hidden hp_website honeypot field (silently dropping bot submissions) and express-rate-limit (10 submissions / 15 mins).
- Server-Side Auth & Role Enforcement: Dual roles (admin and member) enforced via server middleware requireAuth and requireRole(['admin']). JWT stored in httpOnly cookie with Authorization: Bearer <token> fallback. Members blocked from other reps' leads with 403 FORBIDDEN.
- Lead Qualification Lifecycle & Stepper: Status pipeline (New -> Contacted -> Qualified -> Won / Lost) with interactive stepper UI. Non-standard transition warning dialogs log isUnjustifiedTransition audit flags with rep justification notes.
- Timestamped Notes & Immutable Activity Feed: Separate referenced Mongoose collections for Note and ActivityLog tracking lead creation, assignment changes, status updates, and note edits cleanly without document size degradation.
- JSON REST API & Pagination: Filterable & paginated API returning metadata { page, limit, total, totalPages } with standardized error shape { error: { message, code } }.
- Test Suite: 10/10 PASSING Jest + Supertest test cases covering auth rules, 401/403 guards, honeypot drops, pagination, filtering, and full lifecycle integration using an in-memory MongoDB (mongodb-memory-server).
- Footer Credit: Visible credit line rendered across all frontend pages reading "Built for Digital Heroes Training Task" linked to https://digitalheroesco.com.

Task B Deliverables Summary — Inherit and Improve Strategy (Codebase Migration)
(Full Markdown Document included in repository root at submission_document.md)

1. System Assessment & Risk Ranking
- Priority Ranking: P0 Committed Production Secrets (config/appConfig.js) -> P1 Untested Checkout Business Logic (routes/orderRoutes.js) -> P2 Direct Frontend DB Access (components/UserDashboard.jsx) -> P3 Overgrown Utility Side-Effects (utils/logger.js) -> P4 Inconsistent Error Handling.
- Prioritization Reasoning: Secrets jump to P0 because live Stripe keys and DB passwords in Git history are exploitable today by anyone with repo access, independent of traffic. Checkout refactoring (P1) outranks Frontend DB access (P2) because POST /checkout handles real money/revenue with zero tests, whereas the dashboard is a read-mostly view with lower blast radius per transaction.
- Explicit Exclusions: No framework rewrites (keeping Express + React), no UI CSS redesigns, and no DB schema breaks during stabilization.

2. Phased Migration Roadmap (Zero-Downtime Guarantee)
- Phase 1 (Week 1): Emergency Risk Neutralization -> Rotate and externalize secrets into .env, add /health check endpoint, and add structured JSON logging (zero domain code disruption).
- Phase 2 (Month 1): Core Revenue Stabilization -> Write characterization tests around /checkout, extract pricingService, paymentService, and orderService, convert route handler to a thin controller (< 30 lines).
- Phase 3 (Quarter 1): Architecture Standardizations -> Replace frontend direct DB queries with REST API endpoints (GET /api/orders), audit overgrown logger utilities, enforce CI test gates.
- Zero-Downtime Shipping: Uses the Strangler Fig pattern and budgets 20% sprint capacity for technical debt cleanup alongside ongoing customer feature delivery (no 6-week feature freezes).

3. Before/After Refactor & Characterization Testing
- Refactor Target: routes/orderRoutes.js (POST /checkout handler).
- Refactored Architecture: Extracted pricingService.js (pure pricing logic with named constants replacing magic numbers TIER_2_THRESHOLD, TIER_2_DISCOUNT_RATE, etc.), paymentService.js (Stripe wrapper), orderService.js (domain orchestrator with fire-and-forget non-blocking analytics logging), and a thin Express controller.
- Characterization Testing Note: Explicitly notes that existing promo code discount stacking behavior was captured and preserved via tests before initiating product design discussions on stacking rules.
- Runnable Unit Tests: pricingService.test.js with 5 test cases covering standard tier, mid tier, high tier, account-age credit, and full promo stacking.

4. Standards Proposal & Practical Adoption Strategy
- 4 Core Engineering Standards: Zero secrets in repo, thin controllers/services, no direct frontend DB imports, mandatory unit tests for business logic changes.
- Practitioner Adoption Insight: "The CI gate has to be the actual enforcement, not the reminder."
- Adoption Guardrails: Husky pre-commit hooks using trufflehog for secret scanning, custom ESLint rules (no-restricted-imports) blocking mongoose in frontend code, lead engineer pairing sessions, living code templates, and public Slack recognition for bugs caught in CI.
