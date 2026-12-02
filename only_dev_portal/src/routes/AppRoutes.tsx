import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { ProfilePage } from '@/features/auth/pages/ProfilePage';
import { CourseDetailPage } from '@/features/courses/pages/CourseDetailPage';
import { CoursesListPage } from '@/features/courses/pages/CoursesListPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { EnrollmentsListPage } from '@/features/enrollments/pages/EnrollmentsListPage';
import { QuizzesListPage } from '@/features/quizzes/pages/QuizzesListPage';
import { RolesListPage } from '@/features/roles/pages/RolesListPage';
import { UsersListPage } from '@/features/users/pages/UsersListPage';
import { PERMISSIONS } from '@/lib/permissions';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            <Route
              element={
                <ProtectedRoute
                  requiredPermissions={[
                    PERMISSIONS.COURSES_CREATE,
                    PERMISSIONS.COURSES_UPDATE_OWN,
                    PERMISSIONS.COURSES_UPDATE_ANY,
                  ]}
                />
              }
            >
              <Route path="/courses" element={<CoursesListPage />} />
              <Route path="/courses/:id" element={<CourseDetailPage />} />
            </Route>

            <Route
              element={
                <ProtectedRoute
                  requiredPermissions={[PERMISSIONS.QUIZZES_MANAGE_OWN, PERMISSIONS.QUIZZES_GRADE]}
                />
              }
            >
              <Route path="/quizzes" element={<QuizzesListPage />} />
            </Route>

            <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.USERS_READ]} />}>
              <Route path="/users" element={<UsersListPage />} />
            </Route>

            <Route
              element={
                <ProtectedRoute requiredPermissions={[PERMISSIONS.ENROLLMENTS_MANAGE_ANY]} />
              }
            >
              <Route path="/enrollments" element={<EnrollmentsListPage />} />
            </Route>

            <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ROLES_READ]} />}>
              <Route path="/roles" element={<RolesListPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
