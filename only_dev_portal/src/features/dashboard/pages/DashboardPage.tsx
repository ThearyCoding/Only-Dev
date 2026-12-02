import { ArrowRight, BookOpen, ClipboardCheck, Shield, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PERMISSIONS } from '@/lib/permissions';

export function DashboardPage() {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.full_name ?? 'Creator'}`}
        description="Manage your courses, quizzes, users, and platform permissions from one workspace."
      />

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
                Build assessments and review student quiz attempts.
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

        <PermissionGate permission={PERMISSIONS.USERS_READ}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-3">
                Assign roles, override permissions, and moderate accounts.
              </CardDescription>
              <Link
                to="/users"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Open Users <ArrowRight className="h-3.5 w-3.5" />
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
    </div>
  );
}
