export type UserRole = 'student' | 'parent';

export interface BaseUser {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface Student extends BaseUser {
  role: 'student';
  secretKey: string;
  linkedParentId: string | null;
}

export interface Parent extends BaseUser {
  role: 'parent';
  linkedStudentId: string | null;
}

export type AppUser = Student | Parent;

export type SignUpData = {
  email: string;
  password,
  name: string;
  role: UserRole;
};

export type SignInData = {
  email: string;
  password,
};


// Data models for student
export type TestResult = {
  id: string;
  date: string;
  subject: string;
  score: number;
  totalMarks: number;
  accuracy: number;
  timeTaken: number; // in minutes
};

export type UpcomingTest = {
  id: string;
  date: string;
  subject: string;
  syllabus: string;
};

export type RecentActivity = {
    id: string;
    date: string;
    description: string;
    duration: number; // in hours
}

export type ProgressItem = {
    chapter: string;
    [key: string]: boolean | string;
};

export type DailyLog = {
    id: string;
    date: string;
    subject: string;
    chapter: string;
    questionsSolved: number;
    timeSpent: number; // in hours
    notes: string;
}

export type StudentData = {
    questionsSolved: number;
    overallAccuracy: number;
    chaptersCompleted: number;
    testsTaken: number;
    testPerformance: { name: string; accuracy: number }[];
    recentActivity: RecentActivity[];
    progress: ProgressItem[];
    modules: string[];
    upcomingTests: UpcomingTest[];
    testHistory: TestResult[];
    dailyLogs: DailyLog[];
};
