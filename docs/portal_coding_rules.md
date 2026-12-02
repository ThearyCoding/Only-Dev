# Only Dev Portal (`only_dev_portal`) — Coding Rules & Standards

This document defines the coding conventions and architectural rules for **`only_dev_portal`** (React + TypeScript + shadcn/ui + Redux Toolkit).

---

## 1. State Management & Data Fetching (Redux Toolkit Only)

1. **Redux Toolkit + RTK Query**:
   - All server state (courses, users, roles, quizzes, auth profile) must go through **RTK Query** (`baseApi.injectEndpoints(...)`) inside `src/features/<feature>/api/`.
   - Never call `fetch` or `axios` directly inside React components.
   - Use Redux slices (`createSlice`) only for client/UI state (e.g., `authSlice` tokens/user, `uiSlice` sidebar collapsed state).
2. **Cache Invalidation**:
   - Define consistent `tagTypes` in `baseApi.ts` (e.g., `'Course'`, `'Section'`, `'Lesson'`, `'Quiz'`, `'User'`, `'Role'`, `'Me'`).
   - Every mutation (`POST`, `PUT`, `PATCH`, `DELETE`) must specify `invalidatesTags` so tables and detail views stay in sync automatically.

---

## 2. API Wire Format & TypeScript Types

1. **Strict TypeScript**:
   - `strict: true` in `tsconfig.json`. Never use `any`; use `unknown` and narrow with type guards or Zod schemas.
2. **Backend `snake_case` Compatibility**:
   - `only_dev_api` emits `snake_case` JSON (`access_token`, `full_name`, `avatar_url`, `created_at`, `is_published`).
   - Keep API DTO interfaces in `src/features/<feature>/types.ts` matching the exact backend `snake_case` wire format so there is zero ambiguity between network payloads and TypeScript types.

---

## 3. UI & Reusable Component Rules (shadcn/ui)

1. **Composition over Duplication**:
   - Never copy-paste table markup, delete confirmation modals, or file upload logic across features.
   - Always use shared components from `src/components/shared/`:
     - `<DataTable />` for all paginated/searchable lists.
     - `<PageHeader />` for page titles and primary actions.
     - `<FormPageLayout />` for dedicated Create/Edit pages (`/<module>/new`, `/<module>/:id/edit`). Reserve `<FormDialog />` only for lightweight inline sub-items (e.g. curriculum sections/lessons).
     - `<ConfirmDialog />` for delete, ban, and irreversible actions.
     - `<PermissionGate />` for permission-based UI visibility.
     - `<R2FileUploader />` for all Cloudflare R2 uploads.
2. **shadcn/ui Primitives**:
   - Keep `src/components/ui/` clean and unmodified except for intentional design-system tokens. Put business logic in `src/features/` or `src/components/shared/`, never in `src/components/ui/`.
3. **Forms & Validation**:
   - All forms must use `react-hook-form` + `zod` (`@hookform/resolvers/zod`) paired with shadcn `<Form />` components.
   - Disable submit buttons and show loading indicators while `isLoading` is true.

---

## 4. Security & RBAC Rules

1. **Dual Enforcement**:
   - Always guard routes with `<ProtectedRoute requiredPermissions={[...]} />` AND guard action buttons with `<PermissionGate permission="..." />`.
   - Remember that frontend checks are for UX only — `only_dev_api` enforces `@RequirePermissions(...)` on every endpoint.
2. **No Secrets in Frontend**:
   - Never store Cloudflare R2 secret keys or admin credentials in `only_dev_portal`. All uploads must request a short-lived presigned URL from `POST /api/v1/storage/presign`.

---

## 5. Feature-First Folder Convention

Every domain under `src/features/<feature>/` follows this layout:

```text
src/features/courses/
├── api/
│   └── coursesApi.ts        # RTK Query endpoints (injectEndpoints)
├── components/              # Feature-specific UI (CourseForm, CurriculumBuilder)
├── pages/                   # Route-level pages (CoursesListPage, CourseDetailPage)
├── schemas/                 # Zod validation schemas
└── types.ts                 # Feature TypeScript interfaces
```

---

## 6. Verification Before Merging

Before completing any task or PR in `only_dev_portal`:
1. `npm run typecheck` (`tsc --noEmit`) — zero TypeScript errors.
2. `npm run lint` — zero ESLint warnings/errors.
3. `npm run build` — clean production Vite bundle.
4. `npm test` — all Vitest unit/component tests pass.
