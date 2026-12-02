# Only Dev Portal (`only_dev_portal`) — Progress Tracker

**Last Updated**: 2026-12-02
**Related Docs**:
- [portal_architecture_plan.md](file:///Users/theary.chorn/Documents/Only-Dev/docs/portal_architecture_plan.md)
- [portal_coding_rules.md](file:///Users/theary.chorn/Documents/Only-Dev/docs/portal_coding_rules.md)
- [react_portal_rules.md](file:///Users/theary.chorn/Documents/Only-Dev/.agents/rules/react_portal_rules.md)

---

## Status Summary

| Phase | Scope | Status | Commit |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Foundation, Auth, Layout, RBAC Guards, Profile | **Done** | `781f54f` |
| **Phase 2** | Reusable `DataTable` / Dialogs + Roles & Users CRUD | **Done** | `781f54f` |
| **Phase 3 (Backend)** | `only_dev_api` manage courses, section/lesson & quiz CRUD | **Done** | `fab5568` |
| **Phase 3 (Frontend)** | `R2FileUploader`, Courses + Curriculum Builder, Quizzes CRUD | **Done** | `fab5568` |
| **Testing Setup** | Vitest + React Testing Library unit/component suite | **Done** | `fab5568` |
| **Phase 4 (Analytics & Enrollments)** | `GET /analytics/overview`, Enrollments CRUD, live Dashboard | **Done** | `da83bd8` |
| **Phase 4 (Polish & CI/CD)** | Route code-splitting, lint cleanup, `Jenkinsfile` stage | **Done** | `d8211da` |
| **Phase 4 (E2E Verification)** | Live browser E2E verification (`only_dev_api` + `only_dev_portal`) | **Done** | Verified |

---

## Completed Work

### Phase 1 — Foundation, Auth & Layout
- [x] Scaffolded `only_dev_portal/` with Vite, React 19, TypeScript (`strict: true`), Tailwind CSS v4, and shadcn/ui tokens.
- [x] Configured `.env.development` (`http://localhost:4000/api/v1`), `.env.uat`, and `.env.production`.
- [x] Implemented Redux Toolkit store (`src/app/store.ts`) and RTK Query `baseApi.ts` with Bearer token injection, `TransformInterceptor` envelope unwrapping, and `401` `/auth/refresh` mutex lock.
- [x] Implemented `authSlice.ts`, `authApi.ts` (`login`, `getMe`, `updateMyProfile`), `LoginPage.tsx`, and `ProfilePage.tsx`.
- [x] Implemented `DashboardLayout.tsx` (permission-filtered sidebar, mobile drawer, dark/light theme toggle, user menu), `ProtectedRoute.tsx` (blocks `STUDENT` role + checks permissions), `PermissionGate.tsx`, `PageHeader.tsx`, and `StatusBadge.tsx`.

### Phase 2 — Shared Components, Roles & Users CRUD
- [x] Built shadcn/ui primitives (`Button`, `Input`, `Textarea`, `Label`, `Card`, `Badge`, `Avatar`, `Separator`, `DropdownMenu`, `Dialog`, `Table`, `Checkbox`, `Select`).
- [x] Built reusable `<DataTable />` (`@tanstack/react-table` v8, client & server pagination, search, toolbar slot, loading skeletons), `<FormDialog />`, and `<ConfirmDialog />`.
- [x] Implemented **Roles & RBAC** (`/roles`): `rolesApi.ts`, `RolesListPage.tsx`, `RoleFormDialog.tsx` with grouped permission matrix and system-role delete protection.
- [x] Implemented **Users Management** (`/users`): `usersApi.ts`, `UsersListPage.tsx` (server pagination, search, role filter, ban/reactivate), and `UserManageDialog.tsx` (role assignment + `custom_permissions` overrides).

### Phase 3 — Backend CRUD Gaps, Courses, Media & Quizzes
- [x] **`only_dev_api` additions**:
  - `GET /api/v1/courses/manage` (`courses:create`) for instructor-scoped drafts + admin full listing.
  - `PATCH` / `DELETE` `/api/v1/courses/sections/:sectionId` (`courses:update_own`).
  - `PATCH` / `DELETE` `/api/v1/courses/sections/:sectionId/lessons/:lessonId` (`courses:update_own`).
  - `GET /api/v1/quizzes/:id/manage`, `PUT /api/v1/quizzes/:id`, `DELETE /api/v1/quizzes/:id` (`quizzes:manage_own`).
  - Verified with `npm test` (13 files, 81 tests passed) and `npm run build`.
- [x] **`only_dev_portal` features**:
  - `<R2FileUploader />` (`src/components/shared/R2FileUploader.tsx`) + `storageApi.ts` (`POST /storage/presign` + direct R2 PUT with progress bar).
  - **Courses CRUD** (`/courses`, `/courses/:id`): `coursesApi.ts`, `CoursesListPage.tsx`, `CourseFormDialog.tsx`, `CourseDetailPage.tsx` (curriculum builder), `SectionFormDialog.tsx`, `LessonFormDialog.tsx`, HLS video status/reprocess actions.
  - **Quizzes CRUD** (`/quizzes`): `quizzesApi.ts`, `QuizzesListPage.tsx`, `QuizFormDialog.tsx` (dynamic question/option builder).

### Testing & Verification
- [x] Configured Vitest + `@testing-library/react` + `jsdom` (`vitest.config.ts`, `src/test/setup.ts`).
- [x] Added unit/component specs: `permissions.spec.ts`, `authSlice.spec.ts`, `PermissionGate.spec.tsx`, `DataTable.spec.tsx` (4 files, 12 tests passed).
- [x] Verified `npm run typecheck`, `npm run lint` (0 errors), and `npm run build` in `only_dev_portal/`.

---

## Pending Work (Phase 4)

### 1. Dashboard Analytics & Enrollments Management
- [x] Added `GET /api/v1/analytics/overview` (`analytics:view`) in `only_dev_api` (`AnalyticsModule`).
- [x] Added admin enrollment endpoints (`GET /enrollments/manage`, `POST /enrollments/grant`, `PATCH /enrollments/:id/revoke` with `enrollments:manage_any`) in `only_dev_api`.
- [x] Upgraded `DashboardPage.tsx` with live metrics and recent enrollments (`analyticsApi.ts`).
- [x] Added `/enrollments` management page (`EnrollmentsListPage.tsx`, `GrantEnrollmentDialog.tsx`, `enrollmentsApi.ts`) in `only_dev_portal`.

### 2. Production Polish & CI/CD
- [x] Added `React.lazy` + `Suspense` route code-splitting in `AppRoutes.tsx`.
- [x] Cleaned up actionable `oxlint` warnings (`QuizzesListPage`, `CoursesListPage`, `UserManageDialog`, `QuizFormDialog`).
- [x] Added `Web Portal (only_dev_portal)` stage (`typecheck`, `lint`, `test`, `build`) to `Jenkinsfile`.

### 3. End-to-End Browser Verification
- [x] Started `only_dev_api` (`npm run db:local` + `npm run start:dev`) and `only_dev_portal` (`npm run dev`).
- [x] Verified all 8 routes in Chrome (`/login`, `/`, `/courses`, `/courses/:id`, `/quizzes`, `/enrollments`, `/users`, `/roles`) with `admin@onlydev.com` — **0 console errors**, **0 failed network requests** (all 11 API calls `200 OK`).
