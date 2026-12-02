# Only Dev Portal (`only_dev_portal`) — Architecture & Implementation Plan

> **Stack**: React 18+ · TypeScript · Vite · Tailwind CSS · shadcn/ui (Radix + Lucide) · Redux Toolkit & RTK Query · React Hook Form + Zod · TanStack Table · React Router v6+
> **Target Users**: Instructors & Administrators (Role & Permission-gated via `only_dev_api` RBAC)

---

## 1. Objectives & Scope

`only_dev_portal` is the web administration and instructor studio for **Only Dev**, complementing `only_dev_api` (NestJS) and `only_dev_app` (Flutter). It enables:

- **Instructors** to create, edit, organize, upload videos for, and manage their own courses, sections, lessons, and quizzes.
- **Administrators** to manage all courses (including publishing/deleting), users (roles, custom permissions, ban/unban), custom RBAC roles, and platform-wide operations.

---

## 2. Repository & Project Structure

`only_dev_portal/` lives at the monorepo root alongside `only_dev_api/` and `only_dev_app/`:

```text
Only-Dev/
├── only_dev_api/
├── only_dev_app/
├── only_dev_portal/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── components.json              # shadcn/ui configuration
│   ├── .env.development             # VITE_API_BASE_URL=http://localhost:4000/api/v1
│   ├── .env.uat
│   ├── .env.production
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── app/
│       │   ├── store.ts             # Redux Toolkit store configuration
│       │   ├── baseApi.ts           # RTK Query createApi + JWT refresh baseQuery
│       │   └── hooks.ts             # Typed useAppDispatch / useAppSelector
│       ├── components/
│       │   ├── ui/                  # shadcn/ui primitives (Button, Input, Dialog, Sheet, Table, etc.)
│       │   ├── layout/              # AppSidebar, Topbar, AuthLayout, DashboardLayout
│       │   └── shared/              # Reusable portal components (DataTable, FormDialog, ConfirmDialog, etc.)
│       ├── features/
│       │   ├── auth/                # Login, session hydration (/auth/me), authSlice, ProtectedRoute
│       │   ├── dashboard/           # Overview stats & quick actions
│       │   ├── courses/             # Course CRUD, Curriculum builder (Sections/Lessons), R2 Video Upload
│       │   ├── quizzes/             # Quiz CRUD, Question builder, Attempts viewer
│       │   ├── users/               # Users list, Detail drawer, Role/Permission assignment, Ban toggle
│       │   └── roles/               # Roles list, Permission matrix editor, Create/Delete role
│       ├── lib/
│       │   ├── utils.ts             # cn() class merger, formatters
│       │   ├── permissions.ts       # Platform permission keys & hasPermission() helper
│       │   └── types.ts             # Shared API envelope & pagination types
│       └── routes/
│           └── AppRoutes.tsx        # Central route table with RBAC guards
└── docs/
```

---

## 3. Core Architecture

### 3.1 API Integration & Redux Toolkit (RTK Query)

`only_dev_api` uses `TransformInterceptor` to wrap all responses in a standard envelope and convert keys to `snake_case`:

```json
{
  "success": true,
  "status_code": 200,
  "data": { ... },
  "timestamp": "2026-12-02T09:00:00.000Z"
}
```

**`src/app/baseApi.ts` responsibilities:**
1. Attach `Authorization: Bearer <access_token>` from `authSlice` (persisted in storage).
2. Unwrap `response.data` from the `TransformInterceptor` envelope so feature endpoints receive clean typed payloads.
3. Intercept `401 Unauthorized`, call `POST /api/v1/auth/refresh` once (with mutex lock to prevent concurrent refresh storms), update tokens, and retry the original request; if refresh fails, dispatch `logout()` and redirect to `/login`.
4. Normalize error responses from `AllExceptionsFilter` into a consistent `{ status, message, errors }` shape for toast notifications and form errors.

### 3.2 Authentication & RBAC Guarding

- **Roles & Permissions**: `GET /api/v1/auth/me` returns the authenticated user's `role` and effective `permissions` (supporting `'*'` wildcard for Admin, role permissions, and per-user `custom_permissions`).
- **Route Guards**: `<ProtectedRoute requiredPermissions={[...]} />` blocks unauthorized routes and renders a clean `403 Forbidden` page.
- **UI-Level Gating**: `<PermissionGate permission="courses:publish">` hides or disables actions the current user cannot perform.
- **Navigation Filtering**: Sidebar items are filtered dynamically against the user's permission set.

---

## 4. Reusable Component Library (`src/components/shared/`)

To keep feature modules thin and consistent, build these reusable shadcn-style components first:

| Component | Purpose | Key Props / Capabilities |
| :--- | :--- | :--- |
| **`<DataTable />`** | Standardized data grid powered by `@tanstack/react-table` | Columns, data, loading skeleton, search input, filter slots, pagination, empty state |
| **`<PageHeader />`** | Consistent top bar for every feature page | `title`, `description`, `breadcrumbs`, permission-gated primary `action` button |
| **`<FormDialog />` / `<FormSheet />`** | Reusable modal / slide-over drawer for Create & Edit | `open`, `onOpenChange`, `title`, `isSubmitting`, wraps `react-hook-form` `<Form />` |
| **`<ConfirmDialog />`** | Destructive or critical action confirmation | `title`, `description`, `variant="destructive"`, `onConfirm`, loading spinner |
| **`<PermissionGate />`** | Declarative RBAC visibility/disable wrapper | `permission` or `anyOf` / `allOf`, optional `fallback` |
| **`<StatusBadge />`** | Semantic status pills | Maps `published`, `draft`, `active`, `banned`, `processing`, `ready`, `failed` to shadcn `Badge` variants |
| **`<R2FileUploader />`** | Direct-to-Cloudflare R2 uploader | Calls `POST /api/v1/storage/presign`, uploads binary via `PUT` with progress bar, returns public/object URL |
| **`<EmptyState />`** | Consistent empty state for tables/lists | Icon, message, optional CTA |

---

## 5. Feature Modules & Backend Endpoint Mapping

### 5.1 Auth & Profile (`/login`, `/profile`)
- **Existing API**: `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`, `PATCH /users/me`
- **Portal UI**:
  - Email + password login form (rejects pure `student` accounts without portal permissions, or displays a clear access notice).
  - Profile settings page for updating name, bio, and avatar via `<R2FileUploader />`.

### 5.2 Courses & Curriculum (`/courses`, `/courses/:id`)
- **Existing API**:
  - `GET /courses`, `GET /courses/:id` (or `/courses/get-detail/:id`)
  - `POST /courses` (`courses:create`)
  - `PUT /courses/:id` (`courses:update_own`)
  - `PATCH /courses/:id/publish` (`courses:publish`)
  - `DELETE /courses/:id` (`courses:delete_any`)
  - `POST /courses/:id/sections` (`courses:update_own`)
  - `POST /courses/sections/:sectionId/lessons` (`courses:update_own`)
  - `POST /storage/presign`, `POST /lessons/:id/video/process`, `GET /lessons/:id/video/status`
- **Portal UI**:
  - **Courses Table**: Filter by status (Published/Draft), search, quick publish toggle (`courses:publish`), edit, delete (`courses:delete_any`).
  - **Course Editor**: Multi-tab page:
    1. *Details*: Title, description, category, level, price, thumbnail (`<R2FileUploader />`).
    2. *Curriculum*: Collapsible sections list -> lessons list -> add section modal, add lesson modal with video upload + HLS processing status polling (`GET /lessons/:id/video/status`).
    3. *Quizzes*: Embedded link/tab to manage quizzes for that course.

### 5.3 Quizzes (`/quizzes`)
- **Existing API**:
  - `POST /quizzes` (`quizzes:manage_own`)
  - `GET /quizzes/course/:courseId`
  - `GET /quizzes/:id`
  - `GET /quizzes/:id/attempts`
- **Portal UI**:
  - Course selector -> list quizzes for course.
  - Quiz builder form (dynamic question array with options, correct answer, points/explanation).
  - Attempts table showing student submissions and scores.

### 5.4 Users Management — Admin (`/users`)
- **Existing API**:
  - `GET /users`, `GET /users/:id` (`users:read`)
  - `PATCH /users/:id/role` (`users:manage_roles`)
  - `PATCH /users/:id/permissions` (`users:manage_roles`)
  - `PATCH /users/:id/ban` (`users:ban`)
- **Portal UI**:
  - Searchable, paginated `<DataTable />` of platform users.
  - User detail `<FormSheet />` to change role, toggle `custom_permissions` overrides, or ban/unban with `<ConfirmDialog />`.

### 5.5 Roles & RBAC — Admin (`/roles`)
- **Existing API**:
  - `GET /roles`, `GET /roles/:name`, `GET /roles/permissions/available` (`roles:read`)
  - `POST /roles`, `PUT /roles/:id`, `DELETE /roles/:id` (`roles:manage`)
- **Portal UI**:
  - Roles table (marking `is_system` roles as non-deletable).
  - Grouped **Permission Matrix** (grouped by `category` from `/roles/permissions/available`: Courses, Media, Enrollments, Quizzes, Users, Roles & RBAC, Analytics) with select-all-per-category checkboxes.

---

## 6. Backend (`only_dev_api`) Gaps to Address for Full Portal CRUD

While most endpoints already exist, the following additions in `only_dev_api` will unlock complete end-to-end portal CRUD:

1. **Courses — Draft & Own Listing**:
   - Add an instructor/admin listing endpoint (e.g., `GET /courses/manage` or `include_drafts=true` guarded by JWT + `courses:create` / `courses:update_own`) so instructors see their unpublished drafts and admins see all courses.
2. **Sections & Lessons — Update & Delete**:
   - Currently only `POST` exists for sections and lessons. Add `PUT/PATCH` and `DELETE` endpoints:
     - `PATCH /courses/sections/:sectionId`, `DELETE /courses/sections/:sectionId`
     - `PATCH /courses/lessons/:lessonId`, `DELETE /courses/lessons/:lessonId`
3. **Quizzes — Update & Delete**:
   - Currently only `POST /quizzes` and `GET` exist. Add `PUT /quizzes/:id` and `DELETE /quizzes/:id` (`quizzes:manage_own`).
4. **Future Admin Modules** (permissions already exist in `PLATFORM_PERMISSIONS`):
   - `enrollments:manage_any`: Admin endpoint to list, grant, or revoke enrollments.
   - `analytics:view`: Aggregated dashboard metrics (total revenue, active students, course completions).
   - Categories & Home Banners CRUD (if managed via portal instead of seeders).

---

## 7. Phased Delivery Roadmap

### Phase 1 — Foundation & Auth (Week 1)
- [ ] Scaffold `only_dev_portal` with Vite + React + TypeScript + Tailwind + shadcn/ui.
- [ ] Configure Redux Toolkit store, `baseApi.ts` (envelope unwrap, JWT Bearer, `/auth/refresh` mutex), and `authSlice`.
- [ ] Build `DashboardLayout` (`AppSidebar`, `Topbar`), `<PermissionGate />`, and `<ProtectedRoute />`.
- [ ] Implement `/login` and `/profile`.

### Phase 2 — Shared Components & Admin RBAC (Week 2)
- [ ] Build reusable `<DataTable />`, `<PageHeader />`, `<FormDialog />`, `<FormSheet />`, `<ConfirmDialog />`, `<StatusBadge />`, `<EmptyState />`.
- [ ] Implement **Roles & RBAC** (`/roles`) with grouped permission matrix.
- [ ] Implement **Users Management** (`/users`) with role assignment, custom permissions, and ban/unban.

### Phase 3 — Instructor Studio: Courses, Media & Quizzes (Week 3–4)
- [ ] Add missing backend endpoints in `only_dev_api` (manage courses list, section/lesson update & delete, quiz update & delete).
- [ ] Build `<R2FileUploader />` integrated with `POST /storage/presign`.
- [ ] Implement **Courses CRUD** (`/courses`) + **Curriculum Builder** (`/courses/:id`) with lesson video upload & processing status polling.
- [ ] Implement **Quizzes CRUD** & attempts viewer (`/quizzes`).

### Phase 4 — Analytics, Polish & CI/CD (Week 5)
- [ ] Dashboard overview cards (`analytics:view` when backend endpoint is ready).
- [ ] Environment configs (`.env.development`, `.env.uat`, `.env.production`), unit/component tests (Vitest + React Testing Library), and Jenkins/Docker build integration.
