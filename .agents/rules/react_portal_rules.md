# React Web Portal Coding Rules & Architecture Guidelines

Follow these coding rules strictly for the React + TypeScript Admin & Instructor Web Portal (`only_dev_portal`):

## 1. Architecture & Feature-First Modularity
Always follow a **Feature-First Modular Architecture** (`src/features/<feature>/`):
- Every domain (`auth`, `courses`, `quizzes`, `users`, `roles`, `dashboard`) lives in its own folder under `src/features/<feature>/`.
- Subfolders within each feature:
  - `api/`: RTK Query endpoint definitions (`baseApi.injectEndpoints(...)`).
  - `components/`: Feature-specific UI components (`CourseForm`, `CurriculumBuilder`, `PermissionMatrix`).
  - `pages/`: Route-level page components (`CoursesListPage`, `CourseDetailPage`).
  - `schemas/`: Zod validation schemas for forms.
  - `types.ts`: Strict TypeScript interfaces matching `only_dev_api` DTOs.

## 2. State Management & Networking (Redux Toolkit Only)
- **Redux Toolkit + RTK Query ONLY**: Never use `fetch`, `axios`, or ad-hoc `useEffect` data fetching inside UI components. All server state must be managed via RTK Query endpoints injected into `src/app/baseApi.ts`.
- **Single `baseApi` Envelope Unwrapping**: `baseApi.ts` must handle `Authorization: Bearer <access_token>` injection, automatic `401` token refresh (`POST /api/v1/auth/refresh`) with a refresh lock, and unwrapping `only_dev_api`'s `TransformInterceptor` envelope (`{ success, status_code, data, timestamp }`).
- **Cache Invalidation**: Every mutation (`POST`, `PUT`, `PATCH`, `DELETE`) must declare `invalidatesTags` matching the `providesTags` of its list and detail queries.
- **Typed Hooks**: Always use `useAppDispatch` and `useAppSelector` from `src/app/hooks.ts`, never raw `useDispatch` or `useSelector`.
- **Client State Only in Slices**: Use `createSlice` strictly for client/UI state (auth session tokens/user in `authSlice`, sidebar/theme state in `uiSlice`), never for duplicating server entities cached by RTK Query.

## 3. TypeScript & API Wire Format
- **Strict TypeScript**: `strict: true` is mandatory. Never use `any` or `@ts-ignore`; use `unknown` with proper type narrowing or Zod validation.
- **Strict `snake_case` API Types**: `only_dev_api` serializes all JSON responses in `snake_case` (`access_token`, `refresh_token`, `full_name`, `avatar_url`, `is_published`, `created_at`). Feature `types.ts` interfaces must match the exact `snake_case` wire format.

## 4. Reusable Component Standards (shadcn/ui + Tailwind)
- **shadcn/ui Primitives (`src/components/ui/`)**: Keep generated shadcn/ui primitives clean and free of business logic.
- **Shared Portal Components (`src/components/shared/`)**: Never duplicate table, modal, confirmation, upload, or permission logic across features. Always reuse:
  - `<DataTable />` (`@tanstack/react-table`) for all lists/tables with search, sorting, pagination, and loading skeletons.
  - `<PageHeader />` for page titles, breadcrumbs, and permission-gated primary CTA buttons.
  - `<FormPageLayout />` for dedicated Create/Edit pages (`/<module>/new`, `/<module>/:id/edit`); reserve `<FormDialog />` only for lightweight inline sub-items (e.g., curriculum sections/lessons).
  - `<ConfirmDialog />` for destructive or irreversible actions (delete course, delete role, ban user).
  - `<PermissionGate />` for declarative permission-based UI visibility.
  - `<StatusBadge />` for semantic status pills (`published`, `draft`, `active`, `banned`, `processing`, `ready`).
  - `<R2FileUploader />` for direct-to-Cloudflare R2 uploads via `POST /api/v1/storage/presign`.
- **Styling**: Use Tailwind CSS utility classes and `cn()` from `src/lib/utils.ts`. Never write inline `style={{ ... }}` objects except for dynamic values (e.g., upload progress bar width).

## 5. Forms & Validation
- Every form must use **`react-hook-form`** + **`zod`** (`@hookform/resolvers/zod`) with shadcn `<Form />` primitives.
- Disable submit controls and render a loading spinner while the RTK Query mutation `isLoading` is `true`.
- Surface backend validation/HTTP errors via `sonner` toast notifications or field-level form errors.

## 6. Authentication & RBAC Enforcement
- **Route Guards**: Every authenticated route must be wrapped in `<ProtectedRoute requiredPermissions={[...]} />`. Unauthorized access must render a `403 Forbidden` view rather than silently failing.
- **UI Action Gating**: Wrap create/edit/publish/delete/ban buttons and sidebar links in `<PermissionGate permission="..." />` using the permission keys from `only_dev_api` (e.g., `courses:create`, `courses:update_own`, `courses:publish`, `courses:delete_any`, `quizzes:manage_own`, `users:read`, `users:manage_roles`, `users:ban`, `roles:read`, `roles:manage`).
- **No Frontend Secrets**: Never embed Cloudflare R2 credentials or private keys in `only_dev_portal`. Always request presigned PUT URLs from `POST /api/v1/storage/presign`.

## 7. Verification Before Completing Any Task
Run these checks in `only_dev_portal/` before finishing any feature or PR:
1. `npm run typecheck` (`tsc --noEmit`) — zero TypeScript errors.
2. `npm run lint` — zero ESLint errors or warnings.
3. `npm run build` — clean production Vite build.
4. `npm test` — all Vitest unit/component tests pass.
