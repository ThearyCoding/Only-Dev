import type { ColumnDef } from '@tanstack/react-table';
import { BarChart3, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { useGetManageCoursesQuery } from '@/features/courses/api/coursesApi';
import {
  useDeleteQuizMutation,
  useGetQuizzesByCourseQuery,
  useLazyGetQuizStatsQuery,
} from '@/features/quizzes/api/quizzesApi';
import type { Quiz } from '@/features/quizzes/types';
import { PERMISSIONS } from '@/lib/permissions';

export function QuizzesListPage() {
  const { data: coursesData } = useGetManageCoursesQuery({ limit: 50 });
  const courses = useMemo(() => coursesData?.courses ?? [], [coursesData?.courses]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const effectiveCourseId = selectedCourseId || courses[0]?._id || '';

  const { data: quizzes = [], isLoading } = useGetQuizzesByCourseQuery(effectiveCourseId, {
    skip: !effectiveCourseId,
  });
  const [deleteQuiz, { isLoading: isDeleting }] = useDeleteQuizMutation();
  const [fetchStats, { data: statsData, isFetching: isStatsLoading }] = useLazyGetQuizStatsQuery();

  const [deletingQuiz, setDeletingQuiz] = useState<Quiz | null>(null);
  const [statsQuiz, setStatsQuiz] = useState<Quiz | null>(null);

  const handleConfirmDelete = async () => {
    if (!deletingQuiz) return;
    try {
      await deleteQuiz(deletingQuiz._id).unwrap();
      toast.success(`Deleted quiz "${deletingQuiz.title}"`);
      setDeletingQuiz(null);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to delete quiz';
      toast.error(message);
    }
  };

  const columns = useMemo<ColumnDef<Quiz>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Quiz Title',
        cell: ({ row }) => <span className="font-medium">{row.original.title}</span>,
      },
      {
        accessorKey: 'scope',
        header: 'Scope',
        cell: ({ row }) => {
          const s =
            row.original.scope ??
            (row.original.lesson_id ? 'lesson' : row.original.section_id ? 'section' : 'course');
          return <Badge variant="outline" className="capitalize">{s}</Badge>;
        },
      },
      {
        accessorKey: 'questions',
        header: 'Questions',
        cell: ({ row }) => (
          <Badge variant="secondary">{row.original.questions?.length ?? 0} questions</Badge>
        ),
      },
      {
        accessorKey: 'passing_score_percent',
        header: 'Passing Score',
        cell: ({ row }) => <span>{row.original.passing_score_percent}%</span>,
      },
      {
        accessorKey: 'time_limit_minutes',
        header: 'Time Limit',
        cell: ({ row }) => <span>{row.original.time_limit_minutes ?? '—'} min</span>,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const quiz = row.original;
          return (
            <PermissionGate permission={PERMISSIONS.QUIZZES_MANAGE_OWN}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Quiz actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      setStatsQuiz(quiz);
                      fetchStats(quiz._id);
                    }}
                  >
                    <BarChart3 className="h-4 w-4" />
                    View stats
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={`/quizzes/${quiz._id}/edit`}>
                      <Pencil className="h-4 w-4" />
                      Edit quiz
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setDeletingQuiz(quiz)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete quiz
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </PermissionGate>
          );
        },
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quizzes"
        description="Create and manage course assessments."
        actionPermission={PERMISSIONS.QUIZZES_MANAGE_OWN}
        action={
          <Button asChild disabled={!effectiveCourseId}>
            <Link to={`/quizzes/new?courseId=${effectiveCourseId}`}>
              <Plus className="h-4 w-4" />
              Create Quiz
            </Link>
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={quizzes}
        isLoading={isLoading}
        searchPlaceholder="Filter quizzes..."
        toolbar={
          <Select value={effectiveCourseId} onValueChange={setSelectedCourseId}>
            <SelectTrigger className="w-[260px] bg-card">
              <SelectValue placeholder="Select a course" />
            </SelectTrigger>
            <SelectContent>
              {courses.map((course) => (
                <SelectItem key={course._id} value={course._id}>
                  {course.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        emptyMessage={
          effectiveCourseId
            ? 'No quizzes for this course yet.'
            : 'Select or create a course first.'
        }
      />

      <ConfirmDialog
        open={Boolean(deletingQuiz)}
        onOpenChange={(open) => !open && setDeletingQuiz(null)}
        title="Delete Quiz"
        description={`Are you sure you want to delete "${deletingQuiz?.title}" and all student submissions?`}
        confirmLabel="Delete Quiz"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />

      <Dialog open={Boolean(statsQuiz)} onOpenChange={(open) => !open && setStatsQuiz(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quiz Analytics</DialogTitle>
            <DialogDescription>{statsQuiz?.title}</DialogDescription>
          </DialogHeader>
          {isStatsLoading ? (
            <div className="py-6 text-center text-sm text-muted-foreground">Loading stats...</div>
          ) : (
            <dl className="grid grid-cols-2 gap-4 py-2 text-sm">
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Total Attempts</dt>
                <dd className="mt-1 text-xl font-bold">{statsData?.total_attempts ?? 0}</dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Passed</dt>
                <dd className="mt-1 text-xl font-bold">{statsData?.passed_count ?? 0}</dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Pass Rate</dt>
                <dd className="mt-1 text-xl font-bold">{statsData?.pass_rate_percent ?? 0}%</dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Average Score</dt>
                <dd className="mt-1 text-xl font-bold">{statsData?.average_score_percent ?? 0}%</dd>
              </div>
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
