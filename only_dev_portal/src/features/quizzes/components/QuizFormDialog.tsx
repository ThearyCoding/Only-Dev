import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FormDialog } from '@/components/shared/FormDialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useCreateQuizMutation,
  useLazyGetQuizForManagementQuery,
  useUpdateQuizMutation,
} from '@/features/quizzes/api/quizzesApi';
import type { Quiz, QuizQuestionPayload } from '@/features/quizzes/types';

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

interface QuizFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  quiz: Quiz | null;
}

export function QuizFormDialog({ open, onOpenChange, courseId, quiz }: QuizFormDialogProps) {
  const isEditing = Boolean(quiz);
  const [fetchFullQuiz, { isFetching }] = useLazyGetQuizForManagementQuery();
  const [createQuiz, { isLoading: isCreating }] = useCreateQuizMutation();
  const [updateQuiz, { isLoading: isUpdating }] = useUpdateQuizMutation();
  const isSubmitting = isCreating || isUpdating;

  const [title, setTitle] = useState('');
  const [passingScore, setPassingScore] = useState(70);
  const [timeLimit, setTimeLimit] = useState(15);
  const [questions, setQuestions] = useState<QuizQuestionPayload[]>([createEmptyQuestion()]);

  useEffect(() => {
    if (!open) return;

    if (!quiz) {
      setTitle('');
      setPassingScore(70);
      setTimeLimit(15);
      setQuestions([createEmptyQuestion()]);
      return;
    }

    fetchFullQuiz(quiz._id)
      .unwrap()
      .then((full) => {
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
  }, [open, quiz, fetchFullQuiz]);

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
    if (!title.trim()) {
      toast.error('Quiz title is required');
      return;
    }
    if (questions.some((q) => !q.prompt.trim() || q.options.some((o) => !o.text.trim()))) {
      toast.error('Every question and option must have text');
      return;
    }

    try {
      if (quiz) {
        await updateQuiz({
          id: quiz._id,
          title: title.trim(),
          passingScorePercent: passingScore,
          timeLimitMinutes: timeLimit,
          questions,
        }).unwrap();
        toast.success('Quiz updated');
      } else {
        await createQuiz({
          courseId,
          title: title.trim(),
          passingScorePercent: passingScore,
          timeLimitMinutes: timeLimit,
          questions,
        }).unwrap();
        toast.success('Quiz created');
      }
      onOpenChange(false);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to save quiz';
      toast.error(message);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? `Edit Quiz: ${quiz?.title}` : 'Create Quiz'}
      description="Configure quiz settings and multiple-choice questions."
      className="sm:max-w-2xl"
    >
      {isFetching ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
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

            <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {questions.map((q, qIdx) => (
                <div key={qIdx} className="space-y-2 rounded-md border p-3 bg-muted/20">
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
                        onClick={() =>
                          setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                        }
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

                  <div className="space-y-1.5 pl-2">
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

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save Quiz' : 'Create Quiz'}
            </Button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}
