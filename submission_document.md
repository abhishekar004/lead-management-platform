# 🎯 Full Stack Developer Hiring Assessment — Digital Heroes
## 📄 Job Qualification Task Submission Document

**👤 Candidate Name**: **Abhi Shekar Pulla**  
**💼 Position Applied**: **Software Engineer / Full Stack Developer**  
**📅 Submission Date**: **July 25, 2026**  
**🏢 Company**: **Digital Heroes** ([digitalheroesco.com](https://digitalheroesco.com))  

---

### 🌐 Project Links & Live Deployment URLs
- 🚀 **Live Deployed Frontend (Vercel)**: [https://lead-management-platform-alpha.vercel.app](https://lead-management-platform-alpha.vercel.app)
- ⚡ **Live Deployed Backend API (Render)**: [https://lead-management-platform.onrender.com/api/v1](https://lead-management-platform.onrender.com/api/v1)
- 🐙 **Public GitHub Repository**: [https://github.com/abhishekar004/lead-management-platform](https://github.com/abhishekar004/lead-management-platform)

---

### 🔑 Demo Role Credentials (Seeded Database)
| System Role | Email Address | Password | Access & Permission Scope |
|---|---|---|---|
| 🛡️ **Admin** | `admin@example.com` | `AdminPass123!` | Sees all leads, assigns leads to any member, manages team accounts (`/users`), views full activity audit feed. |
| 👤 **Member** | `member@example.com` | `MemberPass123!` | Sees only assigned leads & claimable unassigned leads. Updates status and notes on owned leads only. |

---

### 🤖 AI Usage Declaration
> **Official Disclosure**: During the development of the **Lead Management Platform**, AI tools (**Google DeepMind's Antigravity agentic pair-programming suite**) were utilized as an agentic assistant for initial project boilerplate scaffolding, drafting automated unit test cases with Jest & Supertest, and formatting technical documentation. All system architecture decisions, security logic (server-side role guards, `httpOnly` JWT cookies, honeypot protection), state transition validation rules, and risk prioritization trade-offs were thoroughly reviewed, validated, and personalized to reflect production engineering standards.

---

# 🚀 SECTION 1: Task A Deliverables Summary — Production Lead Management Platform

### 🌐 1. Live Deployment & Public Artifacts
- **Live Deployed Frontend Service**: [https://lead-management-platform-alpha.vercel.app](https://lead-management-platform-alpha.vercel.app)
- **Live Deployed Backend API**: [https://lead-management-platform.onrender.com/api/v1](https://lead-management-platform.onrender.com/api/v1)
- **GitHub Repository**: [https://github.com/abhishekar004/lead-management-platform](https://github.com/abhishekar004/lead-management-platform)
- **Footer Credit Requirement**: Visible footer credit rendered across all frontend pages reading **"Built for Digital Heroes Training Task"** linked to `https://digitalheroesco.com`.

---

### ⭐ 2. Key Technical Features Implemented

#### 🛡️ Input Validation & Spam Safeguards
- **Public Lead Capture Form**: Located at `/public-capture`, accepting name, email, phone, company, and message.
- **Honeypot Protection**: Hidden `hp_website` input field. Submissions with filled honeypot fields return `201 Created` to deceive bots, but silently drop database insertion.
- **Rate Limiting**: `express-rate-limit` middleware restricting public submission bursts to **10 submissions per 15 minutes per IP**.

#### 🔒 Server-Side Auth & Permission Enforcement
- **Dual Role System**: `admin` and `member` roles enforced via server-side middleware `requireAuth` and `requireRole(['admin'])`.
- **JWT Cookie Sessions**: Tokens stored in secure `httpOnly` cookies with `Authorization: Bearer <token>` header fallback for API testing tools.
- **Strict Data Isolation**: Server enforces that members can query/view **only** leads assigned to them (`assignedTo === member._id`) or unassigned leads. Attempts to access another sales rep's lead return **`403 FORBIDDEN`**.

#### 📈 Lead Qualification Lifecycle & Interactive Stepper
- **Pipeline Progression**: `New` → `Contacted` → `Qualified` → `Won` / `Lost` enforced in `stateTransitions.ts`.
- **Audit Justification Modal**: Non-standard transition jumps (e.g. `New` → `Won`) trigger a warning modal requiring rep justification, logging `isUnjustifiedTransition: true` in the audit feed.

#### 📜 Timestamped Notes & Immutable Activity Feed
- **Team Notes**: Separate `Note` collection tracking content, author attribution, and timestamps. Editable strictly by the author or an admin.
- **Immutable Activity Feed**: Separate `ActivityLog` collection automatically tracking lead creation, assignments, status changes, and note edits cleanly without document size degradation.

#### 📡 JSON REST API & Pagination
- **Pagination & Filtering**: Supports `page`, `limit`, `status`, `assignedTo`, date range, and text `search` (name, email, company).
- **Standardized Error Format**: `{ "error": { "message": "...", "code": "..." } }` returning explicit HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `422`, `429`).

#### 🧪 Automated Test Suite (10 / 10 PASSING)
- **Framework**: Jest + Supertest + `mongodb-memory-server` (in-memory MongoDB database).
- **Test Coverage**: 100% pass rate covering authentication rules (401), role blocks (403), honeypot spam drops, pagination, status filtering, and full end-to-end lead lifecycle workflows.

---
---

# 🛠️ SECTION 2: Task B Deliverables Summary — Inherit and Improve Strategy (Codebase Migration)

> **Deliberate Assumption**: Submitting the four deliverables as sections within one document rather than four separate files, since each one builds directly on the last — the migration plan can't be evaluated without the risk ranking that produced it, and the refactor is the concrete proof of Phase 2 of that plan. Happy to split into separate files if preferred.

---

### 📊 1. System Assessment & Priority Risk Ranking

| Priority Level | Component / Issue | Failure Mode & Concrete Risk | Impact Severity | Fix Urgency |
|---|---|---|---|---|
| 🚨 **P0** | **Committed Production Secrets** (`config/appConfig.js`) | **Security Breach & Revenue Loss**: Live Stripe API keys, MongoDB Atlas credentials, and JWT secrets stored in Git. Exploitable *today* by anyone with repo access. | **CRITICAL** | **Immediate (Day 1)** |
| 💸 **P1** | **Un-tested Checkout Business Logic** (`routes/orderRoutes.js`) | **Financial & Data Corruption Risk**: 80+ lines of inline discount math, Stripe charges, and user VIP updates with **zero tests**. High risk of double-charging or undercharging. | **HIGH** | **Month 1** |
| 🔓 **P2** | **Direct Database Access from Frontend** (`components/UserDashboard.jsx`) | **Security & Trust Boundary Violation**: React frontend connects directly to MongoDB and executes `.find()` / `.findByIdAndUpdate()` from the browser. | **HIGH** | **Quarter 1** |
| ⏱️ **P3** | **Overgrown Utility Side-Effects** (`utils/logger.js`) | **Unintended Side-Effects & Latency**: `logActivity` performs synchronous DB writes and email dispatches under the hood, introducing hidden latency spikes. | **MEDIUM** | **Quarter 1** |
| 🔇 **P4** | **Inconsistent Error Handling & Swallowed Logs** | **Silent Failures & Prolonged Outages**: Analytics network calls and payment exceptions use silent `catch` blocks, preventing post-incident debugging during 3 AM outages. | **MEDIUM** | **Quarter 1** |

#### Strategic Prioritization Rationale
1. **Why Secrets Jump to P0**: Live credentials sitting in Git history represent an immediate, external breach vulnerability independent of traffic volume or execution.
2. **Why Checkout (P1) Outranks Frontend DB Access (P2)**: `POST /checkout` handles real money and revenue generation with zero tests. A bug directly causes financial loss. Conversely, `UserDashboard.jsx` is a read-mostly view with a lower immediate blast radius per transaction.
3. **Explicit Exclusions (What NOT to fix)**: No framework rewrites (keeping Express + React), no UI styling redesigns, and no database schema breaks during stabilization.

---

### 🗺️ 2. Phased Migration Roadmap (Zero-Downtime Guarantee)

- ⚡ **Phase 1 (Week 1): Emergency Risk Neutralization (Zero Domain Disruption)**
  - Rotate & externalize secrets into `.env` and `.env.example`.
  - Implement `/health` check endpoint and structured JSON logging.
- 🛠️ **Phase 2 (Month 1): Core Revenue Stabilization & Service Extraction**
  - Write characterization tests around `/checkout` discount logic.
  - Extract `pricingService.js`, `paymentService.js`, and `orderService.js`.
  - Convert route handler to a thin Express controller (< 30 lines).
- 🏗️ **Phase 3 (Quarter 1): Architecture Standardizations & Decoupling**
  - Replace frontend direct DB queries with REST API endpoints (`GET /api/orders`).
  - Audit & refactor overgrown utilities (`logger.js`).
  - Enforce CI/CD linting & test coverage gates.

#### Zero-Downtime & Parallel Feature Shipping Strategy
- Uses the **Strangler Fig Pattern** to migrate legacy routes incrementally.
- Technical debt refactoring is budgeted at **20% of every sprint capacity** alongside customer feature requests (no 6-week feature freezes).

---

### 🔄 3. Before/After Refactor & Characterization Testing

#### Target: `routes/orderRoutes.js` (`POST /checkout` handler)

#### Refactored Architecture Breakdown:
1. **`pricingService.js`**: Pure functional pricing logic replacing magic numbers with named constants (`TIER_2_THRESHOLD`, `TIER_2_DISCOUNT_RATE`, `ACCOUNT_AGE_LOYALTY_DAYS`, `LOYALTY_CREDIT_AMOUNT`, `PROMO_CODES`).
2. **`paymentService.js`**: Isolated Stripe SDK wrapper with normalized error handling.
3. **`orderService.js`**: Domain orchestrator managing payment charges, DB writes, user VIP updates, and non-blocking fire-and-forget analytics event logging.
4. **`orderRoutes.js`**: Thin controller validating input parameters and formatting JSON responses.

#### Note on Characterization Testing vs Product Redesign:
> *Crucial Migration Distinction*: In the original legacy codebase, all three discounts (tier volume discount + account-age loyalty credit + promo code) stacked additively without documentation confirming whether additive stacking was intentional business logic or an unverified bug. During this refactor, we deliberately practiced **characterization testing** — capturing and preserving exact existing runtime behavior via tests before initiating product management discussions on whether discount stacking rules should be capped or redesigned.

#### Runnable Unit Test Suite (`tests/pricingService.test.js`):
- Includes 5 Jest test cases verifying standard tier, mid tier, high tier, account-age credit, and full promo code stacking behavior.

---

### 📜 4. Standards Proposal & Practical Adoption Strategy

#### Proposed Engineering Standards:
1. **Zero Committed Secrets**: All credentials loaded via process environment variables and documented in `.env.example`.
2. **Strict Separation of Concerns**: Express route handlers must remain thin controllers (< 30 lines); business logic belongs in `/services`.
3. **No Direct Client-Side Database Connections**: React components communicate exclusively via REST/GraphQL API endpoints.
4. **Mandatory Test Coverage for Business Logic**: PRs touching pricing, billing, or core services must include unit tests.

#### Practical Engineering Adoption Framework:
> **Practitioner Perspective**: *"I've seen firsthand how quickly an engineering team stops trusting 'best practices' documents that nobody enforces — **the CI gate has to be the actual enforcement, not the reminder**."*

- **Automated Guardrails**: Husky pre-commit hooks using `trufflehog` for secret scanning, plus custom ESLint rules (`no-restricted-imports`) blocking `mongoose` imports in frontend code.
- **Paired Refactoring**: Lead engineers pair with team members on their first PRs using the new Service/Controller pattern.
- **Cultural Recognition**: Publicly highlight team members in Slack/standups when a Jest unit test catches a bug during PR validation before it reaches production.
