import { Loader2 } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { PERMISSIONS } from '@/lib/permissions';

const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const ProfilePage = lazy(() =>
  import('@/features/auth/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const CoursesListPage = lazy(() =>
  import('@/features/courses/pages/CoursesListPage').then((m) => ({ default: m.CoursesListPage })),
);
const CourseFormPage = lazy(() =>
  import('@/features/courses/pages/CourseFormPage').then((m) => ({ default: m.CourseFormPage })),
);
const CourseDetailPage = lazy(() =>
  import('@/features/courses/pages/CourseDetailPage').then((m) => ({
    default: m.CourseDetailPage,
  })),
);
const CategoriesListPage = lazy(() =>
  import('@/features/categories/pages/CategoriesListPage').then((m) => ({
    default: m.CategoriesListPage,
  })),
);
const CategoryFormPage = lazy(() =>
  import('@/features/categories/pages/CategoryFormPage').then((m) => ({
    default: m.CategoryFormPage,
  })),
);
const BannersListPage = lazy(() =>
  import('@/features/banners/pages/BannersListPage').then((m) => ({
    default: m.BannersListPage,
  })),
);
const BannerFormPage = lazy(() =>
  import('@/features/banners/pages/BannerFormPage').then((m) => ({
    default: m.BannerFormPage,
  })),
);
const CouponsListPage = lazy(() =>
  import('@/features/coupons/pages/CouponsListPage').then((m) => ({
    default: m.CouponsListPage,
  })),
);
const CouponFormPage = lazy(() =>
  import('@/features/coupons/pages/CouponFormPage').then((m) => ({
    default: m.CouponFormPage,
  })),
);
const BundlesListPage = lazy(() =>
  import('@/features/bundles/pages/BundlesListPage').then((m) => ({
    default: m.BundlesListPage,
  })),
);
const BundleFormPage = lazy(() =>
  import('@/features/bundles/pages/BundleFormPage').then((m) => ({
    default: m.BundleFormPage,
  })),
);
const QuizzesListPage = lazy(() =>
  import('@/features/quizzes/pages/QuizzesListPage').then((m) => ({ default: m.QuizzesListPage })),
);
const QuizFormPage = lazy(() =>
  import('@/features/quizzes/pages/QuizFormPage').then((m) => ({ default: m.QuizFormPage })),
);
const EnrollmentsListPage = lazy(() =>
  import('@/features/enrollments/pages/EnrollmentsListPage').then((m) => ({
    default: m.EnrollmentsListPage,
  })),
);
const GrantEnrollmentPage = lazy(() =>
  import('@/features/enrollments/pages/GrantEnrollmentPage').then((m) => ({
    default: m.GrantEnrollmentPage,
  })),
);
const PayoutsListPage = lazy(() =>
  import('@/features/payouts/pages/PayoutsListPage').then((m) => ({
    default: m.PayoutsListPage,
  })),
);
const RequestPayoutPage = lazy(() =>
  import('@/features/payouts/pages/RequestPayoutPage').then((m) => ({
    default: m.RequestPayoutPage,
  })),
);
const NotificationsListPage = lazy(() =>
  import('@/features/notifications/pages/NotificationsListPage').then((m) => ({
    default: m.NotificationsListPage,
  })),
);
const SendNotificationPage = lazy(() =>
  import('@/features/notifications/pages/SendNotificationPage').then((m) => ({
    default: m.SendNotificationPage,
  })),
);
const ReviewsListPage = lazy(() =>
  import('@/features/reviews/pages/ReviewsListPage').then((m) => ({
    default: m.ReviewsListPage,
  })),
);
const DiscussionsListPage = lazy(() =>
  import('@/features/discussions/pages/DiscussionsListPage').then((m) => ({
    default: m.DiscussionsListPage,
  })),
);
const AnnouncementsListPage = lazy(() =>
  import('@/features/announcements/pages/AnnouncementsListPage').then((m) => ({
    default: m.AnnouncementsListPage,
  })),
);
const AnnouncementFormPage = lazy(() =>
  import('@/features/announcements/pages/AnnouncementFormPage').then((m) => ({
    default: m.AnnouncementFormPage,
  })),
);
const CertificatesListPage = lazy(() =>
  import('@/features/certificates/pages/CertificatesListPage').then((m) => ({
    default: m.CertificatesListPage,
  })),
);
const IssueCertificatePage = lazy(() =>
  import('@/features/certificates/pages/IssueCertificatePage').then((m) => ({
    default: m.IssueCertificatePage,
  })),
);
const VerifyCertificatePage = lazy(() =>
  import('@/features/certificates/pages/VerifyCertificatePage').then((m) => ({
    default: m.VerifyCertificatePage,
  })),
);
const UsersListPage = lazy(() =>
  import('@/features/users/pages/UsersListPage').then((m) => ({ default: m.UsersListPage })),
);
const UserManagePage = lazy(() =>
  import('@/features/users/pages/UserManagePage').then((m) => ({ default: m.UserManagePage })),
);
const RolesListPage = lazy(() =>
  import('@/features/roles/pages/RolesListPage').then((m) => ({ default: m.RolesListPage })),
);
const RoleFormPage = lazy(() =>
  import('@/features/roles/pages/RoleFormPage').then((m) => ({ default: m.RoleFormPage })),
);
const AuditLogsPage = lazy(() =>
  import('@/features/audit/pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })),
);

function PageLoader() {
  return (
    <div className="flex h-64 items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/verify" element={<VerifyCertificatePage />} />
          <Route path="/verify/:code" element={<VerifyCertificatePage />} />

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
                <Route path="/courses/new" element={<CourseFormPage />} />
                <Route path="/courses/:id" element={<CourseDetailPage />} />
                <Route path="/courses/:id/edit" element={<CourseFormPage />} />
              </Route>

              <Route
                element={
                  <ProtectedRoute
                    requiredPermissions={[PERMISSIONS.COURSES_CREATE, PERMISSIONS.COURSES_PUBLISH]}
                  />
                }
              >
                <Route path="/categories" element={<CategoriesListPage />} />
                <Route path="/categories/new" element={<CategoryFormPage />} />
                <Route path="/categories/:id/edit" element={<CategoryFormPage />} />
              </Route>

              <Route
                element={<ProtectedRoute requiredPermissions={[PERMISSIONS.COURSES_PUBLISH]} />}
              >
                <Route path="/banners" element={<BannersListPage />} />
                <Route path="/banners/new" element={<BannerFormPage />} />
                <Route path="/banners/:id/edit" element={<BannerFormPage />} />
                <Route path="/coupons" element={<CouponsListPage />} />
                <Route path="/coupons/new" element={<CouponFormPage />} />
                <Route path="/bundles" element={<BundlesListPage />} />
                <Route path="/bundles/new" element={<BundleFormPage />} />
                <Route path="/bundles/:id/edit" element={<BundleFormPage />} />
              </Route>

              <Route
                element={
                  <ProtectedRoute
                    requiredPermissions={[PERMISSIONS.QUIZZES_MANAGE_OWN, PERMISSIONS.QUIZZES_GRADE]}
                  />
                }
              >
                <Route path="/quizzes" element={<QuizzesListPage />} />
                <Route path="/quizzes/new" element={<QuizFormPage />} />
                <Route path="/quizzes/:id/edit" element={<QuizFormPage />} />
              </Route>

              <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.USERS_READ]} />}>
                <Route path="/users" element={<UsersListPage />} />
                <Route path="/users/:id/edit" element={<UserManagePage />} />
              </Route>

              <Route
                element={
                  <ProtectedRoute requiredPermissions={[PERMISSIONS.ENROLLMENTS_MANAGE_ANY]} />
                }
              >
                <Route path="/enrollments" element={<EnrollmentsListPage />} />
                <Route path="/enrollments/grant" element={<GrantEnrollmentPage />} />
                <Route path="/certificates" element={<CertificatesListPage />} />
                <Route path="/certificates/issue" element={<IssueCertificatePage />} />
              </Route>

              <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.COURSES_CREATE]} />}>
                <Route path="/payouts" element={<PayoutsListPage />} />
                <Route path="/payouts/request" element={<RequestPayoutPage />} />
              </Route>

              <Route
                element={
                  <ProtectedRoute
                    requiredPermissions={[
                      PERMISSIONS.COURSES_UPDATE_OWN,
                      PERMISSIONS.COURSES_UPDATE_ANY,
                    ]}
                  />
                }
              >
                <Route path="/reviews" element={<ReviewsListPage />} />
                <Route path="/discussions" element={<DiscussionsListPage />} />
                <Route path="/announcements" element={<AnnouncementsListPage />} />
                <Route path="/announcements/new" element={<AnnouncementFormPage />} />
              </Route>

              <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.USERS_READ]} />}>
                <Route path="/notifications" element={<NotificationsListPage />} />
              </Route>

              <Route
                element={<ProtectedRoute requiredPermissions={[PERMISSIONS.USERS_MANAGE_ROLES]} />}
              >
                <Route path="/notifications/send" element={<SendNotificationPage />} />
              </Route>

              <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ROLES_READ]} />}>
                <Route path="/roles" element={<RolesListPage />} />
                <Route path="/roles/new" element={<RoleFormPage />} />
                <Route path="/roles/:id/edit" element={<RoleFormPage />} />
                <Route path="/audit-logs" element={<AuditLogsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
