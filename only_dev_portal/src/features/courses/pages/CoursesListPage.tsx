import type { ColumnDef } from '@tanstack/react-table';
import {
  CheckCircle,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useDeleteCourseMutation,
  useGetManageCoursesQuery,
  usePublishCourseMutation,
} from '@/features/courses/api/coursesApi';
import { CourseFormDialog } from '@/features/courses/components/CourseFormDialog';
import type { Course } from '@/features/courses/types';
import { PERMISSIONS } from '@/lib/permissions';

export function CoursesListPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);

  const { data, isLoading } = useGetManageCoursesQuery({
    page,
    limit: 10,
    search: search.trim() || undefined,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
  });

  const [publishCourse] = usePublishCourseMutation();
  const [deleteCourse, { isLoading: isDeleting }] = useDeleteCourseMutation();

  const handlePublish = useCallback(
    async (course: Course) => {
      try {
        await publishCourse(course._id).unwrap();
        toast.success(`Published "${course.title}"`);
      } catch (err) {
        const message =
          (err as { data?: { message?: string } })?.data?.message || 'Failed to publish course';
        toast.error(message);
      }
    },
    [publishCourse],
  );

  const handleConfirmDelete = async () => {
    if (!deletingCourse) return;
    try {
      await deleteCourse(deletingCourse._id).unwrap();
      toast.success(`Deleted "${deletingCourse.title}"`);
      setDeletingCourse(null);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to delete course';
      toast.error(message);
    }
  };

  const columns = useMemo<ColumnDef<Course>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Course',
        cell: ({ row }) => {
          const course = row.original;
          return (
            <div className="flex items-center gap-3">
              {course.thumbnail_url && (
                <img
                  src={course.thumbnail_url}
                  alt={course.title}
                  className="h-10 w-16 rounded object-cover border bg-muted shrink-0"
                />
              )}
              <div className="min-w-0">
                <Link
                  to={`/courses/${course._id}`}
                  className="font-medium hover:underline line-clamp-1"
                >
                  {course.title}
                </Link>
                <div className="text-xs text-muted-foreground">
                  {course.category} · {course.level}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'price',
        header: 'Price',
        cell: ({ row }) => {
          const c = row.original;
          return c.price === 0 ? (
            <Badge variant="outline">Free</Badge>
          ) : (
            <span className="text-sm font-medium">
              {c.price} {c.currency ?? 'USD'}
            </span>
          );
        },
      },
      {
        accessorKey: 'total_lessons',
        header: 'Lessons',
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.total_lessons ?? 0}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const course = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Course actions">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link to={`/courses/${course._id}`}>
                    <Layers className="h-4 w-4" />
                    Curriculum Builder
                  </Link>
                </DropdownMenuItem>
                <PermissionGate
                  permission={[PERMISSIONS.COURSES_UPDATE_OWN, PERMISSIONS.COURSES_UPDATE_ANY]}
                >
                  <DropdownMenuItem
                    onClick={() => {
                      setEditingCourse(course);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit details
                  </DropdownMenuItem>
                </PermissionGate>
                {course.status !== 'published' && (
                  <PermissionGate permission={PERMISSIONS.COURSES_PUBLISH}>
                    <DropdownMenuItem onClick={() => handlePublish(course)}>
                      <CheckCircle className="h-4 w-4" />
                      Publish course
                    </DropdownMenuItem>
                  </PermissionGate>
                )}
                <PermissionGate permission={PERMISSIONS.COURSES_DELETE_ANY}>
                  <DropdownMenuItem
                    onClick={() => setDeletingCourse(course)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete course
                  </DropdownMenuItem>
                </PermissionGate>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [handlePublish],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses"
        description="Create courses, manage curriculums, upload lesson videos, and publish."
        actionPermission={PERMISSIONS.COURSES_CREATE}
        action={
          <Button
            onClick={() => {
              setEditingCourse(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Create Course
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={data?.courses ?? []}
        isLoading={isLoading}
        searchPlaceholder="Search courses..."
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        toolbar={
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[160px] bg-card">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        }
        serverPagination={{
          page: data?.page ?? page,
          totalPages: data?.total_pages ?? 1,
          total: data?.total ?? 0,
          onPageChange: setPage,
        }}
        emptyMessage="No courses found. Create your first course!"
      />

      <CourseFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        course={editingCourse}
      />

      <ConfirmDialog
        open={Boolean(deletingCourse)}
        onOpenChange={(open) => !open && setDeletingCourse(null)}
        title="Delete Course"
        description={`Are you sure you want to permanently delete "${deletingCourse?.title}" and all its sections and lessons?`}
        confirmLabel="Delete Course"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
