import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  DollarSign,
  GraduationCap,
  Shield,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useGetAnalyticsOverviewQuery } from '@/features/dashboard/api/analyticsApi';
import { TopLearnersCard } from '@/features/gamification/components/TopLearnersCard';
import { hasPermission, PERMISSIONS, resolveEffectivePermissions } from '@/lib/permissions';

export function DashboardPage() {
  const user = useAppSelector((state) => state.auth.user);
  const effectivePermissions = resolveEffectivePermissions(user?.role, user?.custom_permissions);
  const canViewAnalytics = hasPermission(
    effectivePermissions,
    PERMISSIONS.ANALYTICS_VIEW,
    user?.role,
  );

  const { data: analytics } = useGetAnalyticsOverviewQuery(undefined, {
    skip: !canViewAnalytics,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.full_name ?? 'Creator'}`}
        description="Manage your courses, quizzes, enrollments, users, and platform permissions."
      />

      <PermissionGate permission={PERMISSIONS.ANALYTICS_VIEW}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.total_users ?? '—'}</div>
              <p className="text-xs text-muted-foreground">Registered platform accounts</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Courses</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.total_courses ?? '—'}</div>
              <p className="text-xs text-muted-foreground">
                {analytics ? `${analytics.published_courses} published · ${analytics.draft_courses} drafts` : 'Catalog overview'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Active Enrollments</CardTitle>
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.active_enrollments ?? '—'}</div>
              <p className="text-xs text-muted-foreground">
                {analytics ? `${analytics.completed_enrollments} completed` : 'Student enrollments'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Revenue (USD)</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {analytics ? `$${analytics.total_revenue_usd.toFixed(2)}` : '—'}
              </div>
              <p className="text-xs text-muted-foreground">Active USD enrollments</p>
            </CardContent>
          </Card>
        </div>

        {analytics && analytics.recent_enrollments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Enrollments</CardTitle>
              <CardDescription>Latest 5 student course enrollments</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {analytics.recent_enrollments.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between rounded-md border p-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {item.user_id?.full_name ?? 'Unknown user'}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {item.course_id?.title ?? 'Unknown course'} · {item.enrollment_type}
                    </div>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </PermissionGate>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PermissionGate
          permission={[PERMISSIONS.COURSES_CREATE, PERMISSIONS.COURSES_UPDATE_OWN, PERMISSIONS.COURSES_UPDATE_ANY]}
        >
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Courses</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-3">
                Create, edit, publish, and organize course curriculums.
              </CardDescription>
              <Link
                to="/courses"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Open Courses <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        </PermissionGate>

        <PermissionGate permission={[PERMISSIONS.QUIZZES_MANAGE_OWN, PERMISSIONS.QUIZZES_GRADE]}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Quizzes</CardTitle>
              <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-3">
                Build assessments and manage quiz questions.
              </CardDescription>
              <Link
                to="/quizzes"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Open Quizzes <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        </PermissionGate>

        <PermissionGate permission={PERMISSIONS.ENROLLMENTS_MANAGE_ANY}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Enrollments</CardTitle>
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-3">
                Grant or revoke student access to courses.
              </CardDescription>
              <Link
                to="/enrollments"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Open Enrollments <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        </PermissionGate>

        <PermissionGate permission={PERMISSIONS.ROLES_READ}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Roles &amp; RBAC</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-3">
                Configure custom roles and platform permission matrices.
              </CardDescription>
              <Link
                to="/roles"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Open Roles <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        </PermissionGate>
      </div>

      <TopLearnersCard />
    </div>
  );
}
