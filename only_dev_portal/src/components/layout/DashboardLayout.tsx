import {
  Award,
  Bell,
  BookOpen,
  ClipboardCheck,
  FolderTree,
  GraduationCap,
  History,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageCircleQuestion,
  MessageSquareQuote,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  Sun,
  Tag,
  User as UserIcon,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { logout } from '@/features/auth/authSlice';
import { hasPermission, PERMISSIONS, resolveEffectivePermissions } from '@/lib/permissions';
import { cn, getInitials } from '@/lib/utils';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string | string[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  {
    label: 'Courses',
    to: '/courses',
    icon: BookOpen,
    permission: [PERMISSIONS.COURSES_CREATE, PERMISSIONS.COURSES_UPDATE_OWN, PERMISSIONS.COURSES_UPDATE_ANY],
  },
  {
    label: 'Categories',
    to: '/categories',
    icon: FolderTree,
    permission: [PERMISSIONS.COURSES_CREATE, PERMISSIONS.COURSES_PUBLISH],
  },
  {
    label: 'Banners',
    to: '/banners',
    icon: ImageIcon,
    permission: PERMISSIONS.COURSES_PUBLISH,
  },
  {
    label: 'Coupons',
    to: '/coupons',
    icon: Tag,
    permission: PERMISSIONS.COURSES_PUBLISH,
  },
  {
    label: 'Bundles',
    to: '/bundles',
    icon: Layers,
    permission: PERMISSIONS.COURSES_PUBLISH,
  },
  {
    label: 'Quizzes',
    to: '/quizzes',
    icon: ClipboardCheck,
    permission: [PERMISSIONS.QUIZZES_MANAGE_OWN, PERMISSIONS.QUIZZES_GRADE],
  },
  {
    label: 'Enrollments',
    to: '/enrollments',
    icon: GraduationCap,
    permission: PERMISSIONS.ENROLLMENTS_MANAGE_ANY,
  },
  {
    label: 'Certificates',
    to: '/certificates',
    icon: Award,
    permission: PERMISSIONS.ENROLLMENTS_MANAGE_ANY,
  },
  {
    label: 'Revenue & Payouts',
    to: '/payouts',
    icon: Wallet,
    permission: PERMISSIONS.COURSES_CREATE,
  },
  {
    label: 'Reviews',
    to: '/reviews',
    icon: MessageSquareQuote,
    permission: [PERMISSIONS.COURSES_UPDATE_OWN, PERMISSIONS.COURSES_UPDATE_ANY],
  },
  {
    label: 'Q&A Discussions',
    to: '/discussions',
    icon: MessageCircleQuestion,
    permission: [PERMISSIONS.COURSES_UPDATE_OWN, PERMISSIONS.COURSES_UPDATE_ANY],
  },
  {
    label: 'Announcements',
    to: '/announcements',
    icon: Megaphone,
    permission: [PERMISSIONS.COURSES_UPDATE_OWN, PERMISSIONS.COURSES_UPDATE_ANY],
  },
  {
    label: 'Notifications',
    to: '/notifications',
    icon: Bell,
    permission: PERMISSIONS.USERS_READ,
  },
  {
    label: 'Users',
    to: '/users',
    icon: Users,
    permission: PERMISSIONS.USERS_READ,
  },
  {
    label: 'Roles & RBAC',
    to: '/roles',
    icon: Shield,
    permission: PERMISSIONS.ROLES_READ,
  },
  {
    label: 'Audit Logs',
    to: '/audit-logs',
    icon: History,
    permission: PERMISSIONS.ROLES_READ,
  },
];

const SIDEBAR_COLLAPSED_KEY = 'onlydev_portal_sidebar_collapsed';

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true',
  );
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      return next;
    });
  };

  const effectivePermissions = resolveEffectivePermissions(user?.role, user?.custom_permissions);
  const visibleNavItems = NAV_ITEMS.filter((item) =>
    hasPermission(effectivePermissions, item.permission, user?.role),
  );

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle('dark', nextDark);
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-muted/30">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-card transition-all duration-200 lg:static lg:translate-x-0',
          sidebarCollapsed ? 'lg:w-16' : 'lg:w-64',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div
          className={cn(
            'flex h-14 items-center border-b px-4',
            sidebarCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between',
          )}
        >
          <Link to="/" className="flex items-center gap-2 font-bold tracking-tight min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-xs text-primary-foreground">
              OD
            </span>
            <span className={cn('truncate', sidebarCollapsed && 'lg:hidden')}>Only Dev Portal</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              title={sidebarCollapsed ? item.label : undefined}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  sidebarCollapsed && 'lg:justify-center lg:px-2',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )
              }
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className={cn('truncate', sidebarCollapsed && 'lg:hidden')}>
                {item.label}
              </span>
            </NavLink>
          ))}
        </nav>

        <Separator />
        <div className="p-3 text-xs text-muted-foreground">
          <div
            className={cn(
              'flex items-center',
              sidebarCollapsed ? 'lg:justify-center' : 'justify-between',
            )}
          >
            <span className={cn(sidebarCollapsed && 'lg:hidden')}>Role</span>
            <Badge variant="secondary" title={user?.role ?? 'UNKNOWN'}>
              {sidebarCollapsed ? (user?.role ?? 'U').slice(0, 2) : (user?.role ?? 'UNKNOWN')}
            </Badge>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card/95 px-4 backdrop-blur-xs lg:px-6">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              onClick={toggleSidebarCollapsed}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </Button>

            <div className="hidden lg:block text-sm text-muted-foreground">
              Instructor &amp; Admin Workspace
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 px-2">
                  <Avatar className="h-7 w-7">
                    <AvatarImage src={user?.avatar_url} alt={user?.full_name} />
                    <AvatarFallback>{getInitials(user?.full_name)}</AvatarFallback>
                  </Avatar>
                  <span className="hidden text-sm font-medium sm:inline-block">
                    {user?.full_name ?? user?.email}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium text-foreground">{user?.full_name}</p>
                    <p className="text-xs font-normal text-muted-foreground">{user?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/profile')}>
                  <UserIcon className="h-4 w-4" />
                  Profile Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
