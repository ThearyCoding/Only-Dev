import { ShieldAlert } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useGetMeQuery } from '@/features/auth/api/authApi';
import { logout } from '@/features/auth/authSlice';
import { hasPermission, hasPortalAccess, resolveEffectivePermissions } from '@/lib/permissions';

interface ProtectedRouteProps {
  requiredPermissions?: string[];
}

export function ProtectedRoute({ requiredPermissions }: ProtectedRouteProps) {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  useGetMeQuery(undefined, { skip: !isAuthenticated });

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user && !hasPortalAccess(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <CardTitle>Portal Access Restricted</CardTitle>
            <CardDescription>
              Your account ({user.email}) has the <strong>{user.role}</strong> role. Only
              Instructors, Assistants, and Administrators can access Only Dev Portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button variant="outline" onClick={() => dispatch(logout())}>
              Sign out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (requiredPermissions && requiredPermissions.length > 0 && user) {
    const effective = resolveEffectivePermissions(user.role, user.custom_permissions);
    if (!hasPermission(effective, requiredPermissions, user.role)) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center p-6">
          <Card className="w-full max-w-md text-center">
            <CardHeader>
              <CardTitle>403 — Forbidden</CardTitle>
              <CardDescription>
                You do not have permission to view this page.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      );
    }
  }

  return <Outlet />;
}
