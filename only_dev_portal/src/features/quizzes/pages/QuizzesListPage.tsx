import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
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
import { useGetManageCoursesQuery } from '@/features/courses/api/coursesApi';
import {
  useDeleteQuizMutation,
  useGetQuizzesByCourseQuery,
} from '@/features/quizzes/api/quizzesApi';
import { QuizFormDialog } from '@/features/quizzes/components/QuizFormDialog';
import type { Quiz } from '@/features/quizzes/types';
import { PERMISSIONS } from '@/lib/permissions';

export function QuizzesListPage() {
  const { data: coursesData } = useGetManageCoursesQuery({ limit: 50 });
  const courses = coursesData?.courses ?? [];

  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  useEffect(() => {
    if (!selectedCourseId && courses.length > 0) {
      setSelectedCourseId(courses[0]._id);
    }
  }, [courses, selectedCourseId]);

  const { data: quizzes = [], isLoading } = useGetQuizzesByCourseQuery(selectedCourseId, {
    skip: !selectedCourseId,
  });
  const [deleteQuiz, { isLoading: isDeleting }] = useDeleteQuizMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [deletingQuiz, setDeletingQuiz] = useState<Quiz | null>(null);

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
                      setEditingQuiz(quiz);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit quiz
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
          <Button
            disabled={!selectedCourseId}
            onClick={() => {
              setEditingQuiz(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Create Quiz
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={quizzes}
        isLoading={isLoading}
        searchPlaceholder="Filter quizzes..."
        toolbar={
          <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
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
          selectedCourseId
            ? 'No quizzes for this course yet.'
            : 'Select or create a course first.'
        }
      />

      {selectedCourseId && (
        <QuizFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          courseId={selectedCourseId}
          quiz={editingQuiz}
        />
      )}

      <ConfirmDialog
        open={Boolean(deletingQuiz)}
        onOpenChange={(open) => !open && setDeletingQuiz(null)}
        title="Delete Quiz"
        description={`Are you sure you want to delete "${deletingQuiz?.title}" and all student submissions?`}
        confirmLabel="Delete Quiz"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
