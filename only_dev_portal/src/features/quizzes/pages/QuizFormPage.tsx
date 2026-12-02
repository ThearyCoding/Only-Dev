import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { FormPageLayout } from '@/components/shared/FormPageLayout';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useGetCourseDetailQuery,
  useGetManageCoursesQuery,
} from '@/features/courses/api/coursesApi';
import {
  useCreateQuizMutation,
  useLazyGetQuizForManagementQuery,
  useUpdateQuizMutation,
} from '@/features/quizzes/api/quizzesApi';
import type { QuizQuestionPayload, QuizScope } from '@/features/quizzes/types';

function createEmptyQuestion(): QuizQuestionPayload {
  return {
    prompt: '',
    type: 'single_choice',
    points: 1,
    options: [
      { id: 'opt_1', text: '', isCorrect: true },
      { id: 'opt_2', text: '', isCorrect: false },
    ],
  };
}

export function QuizFormPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const initialCourseId = searchParams.get('courseId') ?? '';
  const initialSectionId = searchParams.get('sectionId') ?? '';
  const initialLessonId = searchParams.get('lessonId') ?? '';
  const initialScope: QuizScope = initialLessonId
    ? 'lesson'
    : initialSectionId
      ? 'section'
      : 'course';

  const { data: coursesData } = useGetManageCoursesQuery({ limit: 50 });
  const courses = coursesData?.courses ?? [];

  const [courseId, setCourseId] = useState(initialCourseId);
  const effectiveCourseId = courseId || courses[0]?._id || '';

  const { data: courseDetail } = useGetCourseDetailQuery(effectiveCourseId, {
    skip: !effectiveCourseId,
  });
  const sections = courseDetail?.sections ?? [];

  const [scope, setScope] = useState<QuizScope>(initialScope);
  const [sectionId, setSectionId] = useState(initialSectionId);
  const [lessonId, setLessonId] = useState(initialLessonId);

  const [fetchFullQuiz, { isFetching }] = useLazyGetQuizForManagementQuery();
  const [createQuiz, { isLoading: isCreating }] = useCreateQuizMutation();
  const [updateQuiz, { isLoading: isUpdating }] = useUpdateQuizMutation();
  const isSubmitting = isCreating || isUpdating;

  const [title, setTitle] = useState('');
  const [passingScore, setPassingScore] = useState(70);
  const [timeLimit, setTimeLimit] = useState(15);
  const [questions, setQuestions] = useState<QuizQuestionPayload[]>([createEmptyQuestion()]);

  useEffect(() => {
    if (!id) return;
    fetchFullQuiz(id)
      .unwrap()
      .then((full) => {
        setCourseId(full.course_id);
        setSectionId(full.section_id ?? '');
        setLessonId(full.lesson_id ?? '');
        setScope(
          full.scope ??
            (full.lesson_id ? 'lesson' : full.section_id ? 'section' : 'course'),
        );
        setTitle(full.title);
        setPassingScore(full.passing_score_percent ?? 70);
        setTimeLimit(full.time_limit_minutes ?? 15);
        setQuestions(
          full.questions.length > 0
            ? full.questions.map((q) => ({
                prompt: q.prompt,
                type: q.type,
                points: q.points ?? 1,
                options: q.options.map((o) => ({
                  id: o.id,
                  text: o.text,
                  isCorrect: Boolean(o.is_correct),
                  explanation: o.explanation,
                })),
              }))
            : [createEmptyQuestion()],
        );
      })
      .catch(() => {
        toast.error('Failed to load quiz details');
      });
  }, [id, fetchFullQuiz]);

  const selectedSection = sections.find((s) => s._id === sectionId);
  const availableLessons = selectedSection?.lessons ?? [];

  const updateQuestion = (idx: number, patch: Partial<QuizQuestionPayload>) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const addOption = (qIdx: number) => {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx
          ? {
              ...q,
              options: [
                ...q.options,
                { id: `opt_${q.options.length + 1}_${Date.now()}`, text: '', isCorrect: false },
              ],
            }
          : q,
      ),
    );
  };

  const updateOption = (
    qIdx: number,
    oIdx: number,
    patch: Partial<{ text: string; isCorrect: boolean }>,
  ) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        return {
          ...q,
          options: q.options.map((opt, j) => (j === oIdx ? { ...opt, ...patch } : opt)),
        };
      }),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing && !effectiveCourseId) {
      toast.error('Select a course for this quiz');
      return;
    }
    if ((scope === 'section' || scope === 'lesson') && !sectionId) {
      toast.error('Select a curriculum section');
      return;
    }
    if (scope === 'lesson' && !lessonId) {
      toast.error('Select a curriculum lesson');
      return;
    }
    if (!title.trim()) {
      toast.error('Quiz title is required');
      return;
    }
    if (questions.some((q) => !q.prompt.trim() || q.options.some((o) => !o.text.trim()))) {
      toast.error('Every question and option must have text');
      return;
    }

    const resolvedSectionId = scope === 'course' ? '' : sectionId;
    const resolvedLessonId = scope === 'lesson' ? lessonId : '';

    try {
      if (id) {
        await updateQuiz({
          id,
          scope,
          sectionId: resolvedSectionId,
          lessonId: resolvedLessonId,
          title: title.trim(),
          passingScorePercent: passingScore,
          timeLimitMinutes: timeLimit,
          questions,
        }).unwrap();
        toast.success('Quiz updated');
      } else {
        await createQuiz({
          courseId: effectiveCourseId,
          scope,
          sectionId: resolvedSectionId || undefined,
          lessonId: resolvedLessonId || undefined,
          title: title.trim(),
          passingScorePercent: passingScore,
          timeLimitMinutes: timeLimit,
          questions,
        }).unwrap();
        toast.success('Quiz created');
      }
      navigate('/quizzes');
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to save quiz';
      toast.error(message);
    }
  };

  if (isEditing && isFetching) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <FormPageLayout
      backTo="/quizzes"
      backLabel="Back to Quizzes"
      title={isEditing ? `Edit Quiz: ${title}` : 'Create Quiz'}
      description="Attach quizzes to an entire course, a specific section, or a curriculum lesson."
      maxWidthClass="max-w-4xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Course</Label>
            <Select
              value={effectiveCourseId}
              disabled={isEditing}
              onValueChange={(val) => {
                setCourseId(val);
                setSectionId('');
                setLessonId('');
              }}
            >
              <SelectTrigger>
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
          </div>

          <div className="space-y-2">
            <Label>Quiz Target</Label>
            <Select
              value={scope}
              onValueChange={(val) => {
                const nextScope = val as QuizScope;
                setScope(nextScope);
                if (nextScope === 'course') {
                  setSectionId('');
                  setLessonId('');
                } else if (nextScope === 'section') {
                  setLessonId('');
                }
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="course">Course-level (General / Final Exam)</SelectItem>
                <SelectItem value="section">Section-level (Chapter Quiz)</SelectItem>
                <SelectItem value="lesson">Lesson-level (Curriculum Item)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {(scope === 'section' || scope === 'lesson') && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Curriculum Section</Label>
              <Select
                value={sectionId}
                onValueChange={(val) => {
                  setSectionId(val);
                  setLessonId('');
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a section" />
                </SelectTrigger>
                <SelectContent>
                  {sections.map((sec, idx) => (
                    <SelectItem key={sec._id} value={sec._id}>
                      {idx + 1}. {sec.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {scope === 'lesson' && (
              <div className="space-y-2">
                <Label>Curriculum Lesson</Label>
                <Select value={lessonId} onValueChange={setLessonId} disabled={!sectionId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a lesson" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableLessons.map((les, idx) => (
                      <SelectItem key={les._id} value={les._id}>
                        {idx + 1}. {les.title} ({les.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="quiz-title">Quiz Title</Label>
          <Input
            id="quiz-title"
            placeholder="Module 1 Assessment"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="quiz-pass">Passing Score (%)</Label>
            <Input
              id="quiz-pass"
              type="number"
              min={0}
              max={100}
              value={passingScore}
              onChange={(e) => setPassingScore(Number(e.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="quiz-time">Time Limit (minutes)</Label>
            <Input
              id="quiz-time"
              type="number"
              min={1}
              value={timeLimit}
              onChange={(e) => setTimeLimit(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Questions ({questions.length})</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setQuestions((prev) => [...prev, createEmptyQuestion()])}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Question
            </Button>
          </div>

          <div className="space-y-4">
            {questions.map((q, qIdx) => (
              <div key={qIdx} className="space-y-2.5 rounded-md border p-4 bg-muted/20">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Question {qIdx + 1}
                  </span>
                  {questions.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-destructive"
                      onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>

                <Input
                  placeholder="Enter question prompt..."
                  value={q.prompt}
                  onChange={(e) => updateQuestion(qIdx, { prompt: e.target.value })}
                />

                <div className="space-y-2 pl-2">
                  {q.options.map((opt, oIdx) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={opt.isCorrect}
                        onCheckedChange={(checked) =>
                          updateOption(qIdx, oIdx, { isCorrect: Boolean(checked) })
                        }
                        title="Mark as correct answer"
                      />
                      <Input
                        placeholder={`Option ${oIdx + 1}`}
                        value={opt.text}
                        onChange={(e) => updateOption(qIdx, oIdx, { text: e.target.value })}
                        className="h-8 text-xs"
                      />
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => addOption(qIdx)}
                  >
                    + Add option
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={() => navigate('/quizzes')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Quiz' : 'Create Quiz'}
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}
