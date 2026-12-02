export interface QuizOption {
  id: string;
  text: string;
  is_correct: boolean;
  explanation?: string;
}

export interface QuizQuestion {
  _id?: string;
  prompt: string;
  type: 'single_choice' | 'multiple_choice' | 'true_false';
  image_url?: string;
  points?: number;
  options: QuizOption[];
}

export interface Quiz {
  _id: string;
  course_id: string;
  lesson_id?: string;
  title: string;
  passing_score_percent: number;
  time_limit_minutes?: number;
  max_attempts_allowed?: number;
  shuffle_questions?: boolean;
  questions: QuizQuestion[];
  created_at?: string;
}

export interface QuizQuestionPayload {
  prompt: string;
  type: 'single_choice' | 'multiple_choice' | 'true_false';
  points?: number;
  options: {
    id: string;
    text: string;
    isCorrect: boolean;
    explanation?: string;
  }[];
}

export interface CreateQuizRequest {
  courseId: string;
  lessonId?: string;
  title: string;
  passingScorePercent?: number;
  timeLimitMinutes?: number;
  maxAttemptsAllowed?: number;
  shuffleQuestions?: boolean;
  questions: QuizQuestionPayload[];
}

export interface UpdateQuizRequest {
  id: string;
  title?: string;
  passingScorePercent?: number;
  timeLimitMinutes?: number;
  maxAttemptsAllowed?: number;
  shuffleQuestions?: boolean;
  questions?: QuizQuestionPayload[];
}
