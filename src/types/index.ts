export type UserRole = 'student' | 'admin';
export type UserStatus = 'invited' | 'pending' | 'active' | 'deactivated';
export type PracticeMode = 'topic' | 'simulation' | 'mistakes';

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  current_streak: number;
  longest_streak: number;
  last_practiced_date: string | null;
  daily_goal: number;
  created_at: string;
  last_active_at: string;
}

export interface Question {
  id: string;
  gov_id: string;
  category: string;
  question_text: string;
  options: string[];
  correct_index: number;
  image_url: string | null;
  is_active: boolean;
  updated_at: string;
}

export interface UserAnswer {
  id: string;
  user_id: string;
  question_id: string;
  selected_index: number;
  is_correct: boolean;
  mode: PracticeMode;
  answered_at: string;
}

export interface MistakeItem {
  user_id: string;
  question_id: string;
  wrong_count: number;
  last_wrong_at: string;
  question?: Question;
}

export interface SimulationRecord {
  id: string;
  user_id: string;
  score: number;
  total_questions: number;
  passed: boolean;
  duration_seconds: number;
  answers_snapshot: Record<string, number>;
  completed_at: string;
}

export interface CategoryStats {
  category: string;
  total: number;
  correct: number;
  accuracy: number;
}
