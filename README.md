# Production-Grade Lead Management Platform (MERN Stack)

A production-grade Lead Management Platform built using MongoDB, Express.js, React (TypeScript + Vite), and Node.js. Designed specifically for small sales teams to capture, assign, qualify, and track leads with full role-based access control, server-side permission guards, and an immutable activity audit trail.

> **Evaluation Benchmark**: Built for Task A of Full Stack Developer hiring assessment.
> Includes **30% Architecture & Data Modeling**, **25% Server-Side Auth & Role Enforcement**, **20% REST API Documentation**, and **25% Automated Test Coverage**.

---

## 🔑 Test Credentials (Seeded Database)

| Role | Email | Password | Allowed Scope |
|---|---|---|---|
| **Admin** | `admin@example.com` | `AdminPass123!` | Sees all leads, assigns leads to any member, creates/manages team users, views full audit trail. |
| **Member** | `member@example.com` | `MemberPass123!` | Sees only assigned leads & claimable unassigned leads. Updates status/notes on owned leads. |

---

## 🌐 Deployed Application URLs

- **Frontend (Vercel)**: `https://lead-management-platform.vercel.app` (or your Vercel URL)
- **Backend API (Render/Railway)**: `https://lead-management-api.onrender.com`
- **Mandatory Footer**: Rendered on all pages reading **"Built for Digital Heroes Training Task"** linked to `https://digitalheroesco.com`.

---

## 📊 Data Model & ERD (Entity Relationship Diagram)

```text
+-------------------+             1 : N             +-------------------+
|       User        | ----------------------------> |       Lead        |
|-------------------| (assignedTo)                  |-------------------|
| _id               |                               | _id               |
| name              |                               | name, email       |
| email             |                               | phone, company    |
| role (admin/member)|                              | status (New->Lost)|
| password (bcrypt) |                               | assignedTo (ref)  |
+-------------------+                               +-------------------+
      ^       ^                                       ^               ^
      |       |                                       |               |
      |       +-------------------+                   |               |
      | 1:N (authorId)            | 1:N (leadId)      | 1:N (leadId)  |
+-------------------+             |                   |               |
|       Note        | ------------+                   |               |
|-------------------|                                 |               |
| _id               |                                 |               |
| leadId (ref)      |                                 |               |
| authorId (ref)    |                                 |               |
| content           |                                 |               |
+-------------------+                                 |               |
                                                      |               |
+-------------------+                                 |               |
|    ActivityLog    | --------------------------------+               |
|-------------------| (leadId)
| _id               |
| leadId (ref)      |
| actorId (ref)     |
| action, details   |
+-------------------+
```

### Schema Design & Relationship Rationale (References vs. Embedding)

1. **ActivityLog Collection (Referenced `ObjectId`)**:
   - *Why Reference?* Embedding activity logs in the `Lead` document creates unbounded array growth, risking MongoDB's 16MB document limit as lead activity accumulates over time. Keeping `ActivityLog` in an independent collection optimizes lead listing queries and enables independent pagination/filtering.
2. **Note Collection (Referenced `ObjectId`)**:
   - *Why Reference?* Note documents need independent timestamps, individual author attribution, and strict update permissions (only author or admin can edit). Storing them in a separate collection prevents concurrency conflicts during simultaneous note edits.
3. **User - Lead Assignment (Referenced `ObjectId`)**:
   - *Why Reference?* Lead `assignedTo` holds a reference to `User._id`. This ensures that user profile updates (e.g. name or role changes) automatically propagate across all assigned leads without requiring multi-document updates.

---

## 🔒 Server-Side Permission & Role Enforcement

> [!IMPORTANT]
> Role security is strictly enforced on the server — not just by hiding UI elements on the client.

- `requireAuth` Middleware: Validates JWT from `httpOnly` cookie (`token`) with `Authorization: Bearer <token>` fallback for API clients.
- `requireRole(['admin'])` Guard: Rejects non-admin attempts to access user management (`/api/v1/users`) or assign leads across members with `403 FORBIDDEN`.
- **Lead Access Control Matrix**:
  - `admin`: Can query, view, assign, and update any lead in the system.
  - `member`: Can query/view leads **only if** `assignedTo === member._id` OR `assignedTo === null` (unassigned lead open for self-assignment). Accessing another member's lead returns `403 FORBIDDEN`.

---

## 🚀 REST API Documentation

All API endpoints return JSON. Standardized error format:
```json
{
  "error": {
    "message": "Human readable error description",
    "code": "ERROR_CODE"
  }
}
```

### Endpoints Overview

#### 1. Public Lead Capture
- **Method**: `POST`
- **Path**: `/api/v1/leads/public`
- **Auth Required**: No (Public)
- **Rate Limit**: 10 submissions per 15 mins per IP.
- **Spam Protection**: Honeypot field (`hp_website`). Submissions with filled honeypot fields return `201` to deceive bots, but are dropped silently without DB insertion.
- **Request Body**:
  ```json
  {
    "name": "Sarah Connor",
    "email": "sarah@cyberdyne.org",
    "phone": "+1 555-0841",
    "company": "Cyberdyne Systems",
    "message": "Interested in enterprise qualification software."
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Lead submitted successfully.",
      "lead": { "id": "66a1b2c3...", "name": "Sarah Connor", "status": "New" }
    }
  }
  ```
- **cURL Command**:
  ```bash
  curl -X POST http://localhost:5000/api/v1/leads/public \
    -H "Content-Type: application/json" \
    -d '{"name":"Sarah Connor","email":"sarah@cyberdyne.org","phone":"+15550841","company":"Cyberdyne","message":"Audit request"}'
  ```

---

#### 2. User Authentication
- **Method**: `POST`
- **Path**: `/api/v1/auth/login`
- **Auth Required**: No
- **Request Body**:
  ```json
  { "email": "admin@example.com", "password": "AdminPass123!" }
  ```
- **Response (200 OK)**: Sets `httpOnly` JWT cookie (`token`) and returns user payload.
- **cURL Command**:
  ```bash
  curl -X POST http://localhost:5000/api/v1/auth/login \
    -H "Content-Type: application/json" \
    -c cookies.txt \
    -d '{"email":"admin@example.com","password":"AdminPass123!"}'
  ```

---

#### 3. List Leads (Paginated & Filtered)
- **Method**: `GET`
- **Path**: `/api/v1/leads`
- **Auth Required**: Yes (Admin or Member)
- **Query Params**: `page` (default: 1), `limit` (default: 10), `status` (`New`, `Contacted`, `Qualified`, `Won`, `Lost`), `assignedTo` (`unassigned` or userId), `search` (name, email, company).
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": [ ...leads... ],
    "meta": { "page": 1, "limit": 10, "total": 24, "totalPages": 3 }
  }
  ```
- **cURL Command**:
  ```bash
  curl -X GET "http://localhost:5000/api/v1/leads?page=1&limit=10&status=Qualified" \
    -b cookies.txt
  ```

---

#### 4. Update Lead Status (Lifecycle Transition)
- **Method**: `PATCH`
- **Path**: `/api/v1/leads/:id/status`
- **Auth Required**: Yes (Admin or Member owner)
- **Request Body**:
  ```json
  { "status": "Won", "reason": "Existing client expanding scope" }
  ```
- **Response (200 OK)**: Updates lead status and appends entry to `ActivityLog` (flags `isUnjustifiedTransition` if non-standard).
- **cURL Command**:
  ```bash
  curl -X PATCH http://localhost:5000/api/v1/leads/66a1b2c3.../status \
    -H "Content-Type: application/json" \
    -b cookies.txt \
    -d '{"status":"Contacted"}'
  ```

---

#### 5. Assign Lead
- **Method**: `PATCH`
- **Path**: `/api/v1/leads/:id/assign`
- **Auth Required**: Yes (Admin: any member; Member: self-claim unassigned lead)
- **Request Body**:
  ```json
  { "assignedTo": "66user123..." }
  ```
- **Response (200 OK)**: Updates `assignedTo` reference and records assignment activity.

---

#### 6. Lead Activity Feed
- **Method**: `GET`
- **Path**: `/api/v1/leads/:id/activity`
- **Auth Required**: Yes (Admin or Member owner)
- **Response (200 OK)**: Returns paginated immutable activity feed array.

---

#### 7. Notes Management
- **POST `/api/v1/leads/:id/notes`**: Add note (Auth: Admin/Member).
- **PUT `/api/v1/notes/:id`**: Edit note (Auth: Author or Admin only).

---

#### 8. User Management (Admin Only)
- **GET `/api/v1/users`**: List all team users.
- **POST `/api/v1/users`**: Create new `admin` or `member` user.

---

## 🧪 Running Automated Tests

Tests are written using **Jest**, **Supertest**, and **`mongodb-memory-server`** (runs an isolated in-memory MongoDB database so tests do not pollute or alter real data).

### Execute Tests
```bash
cd backend
npm test
```

### Test Coverage Highlights
- **Auth & Role Enforcement (`auth.test.ts`)**: Rejects unauthenticated requests with `401`, blocks members from `/api/v1/users` with `403`, blocks members from accessing other members' leads with `403`.
- **Public Lead Capture & Spam (`lead.test.ts`)**: Verifies public form insertion and silent honeypot drop.
- **Filtering & Pagination (`lead.test.ts`)**: Verifies status filtering and meta metadata pagination.
- **Full Lifecycle Integration (`lifecycle.test.ts`)**: Tests complete pipeline from public creation → assignment → status update → note addition → audit log feed verification.

---

## 🛠️ Local Development Setup

### 1. Clone Repository & Install Dependencies
```bash
# Install backend
cd backend
npm install

# Install frontend
cd ../frontend
npm install
```

### 2. Configure Environment Variables
Create `.env` file in `backend/`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/lead_management_db
JWT_SECRET=super_secret_jwt_key_lead_mgmt_2026
JWT_EXPIRES_IN=7d
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

### 3. Seed Database with Demo Accounts
```bash
cd backend
npm run seed
```

### 4. Run Development Servers
```bash
# Start backend (Port 5000)
cd backend
npm run dev

# In another terminal, start frontend (Port 5173)
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🚢 Deployment Guide

### Backend (Render or Railway)
1. Push repository to GitHub.
2. Create a new Web Service on Render / Railway pointing to `backend/`.
3. Set Build Command: `npm install && npm run build`
4. Set Start Command: `npm start`
5. Set Environment Variables: `MONGODB_URI` (MongoDB Atlas), `JWT_SECRET`, `NODE_ENV=production`.
6. Run database seed: `npm run seed` on the deployed service console.

### Frontend (Vercel)
1. Connect GitHub repo to Vercel.
2. Set Root Directory to `frontend`.
3. Framework Preset: `Vite`.
4. Set Environment Variable: `VITE_API_BASE_URL=https://your-backend-api.onrender.com/api/v1`.
5. Deploy.

---

## 📝 Design Assumptions

1. **Unassigned Lead Self-Claiming**: Members can view and claim unassigned leads (`assignedTo: null`).
2. **Non-Standard Transition Audit**: Transitions like `New` → `Won` are allowed but flagged with `isUnjustifiedTransition: true` in the immutable `ActivityLog` trail with user-provided justification.
3. **Dual Cookie + Bearer Support**: Auth middleware inspects `httpOnly` cookie (`token`) as default, while allowing `Authorization: Bearer <token>` for curl/Postman testing flexibility.
