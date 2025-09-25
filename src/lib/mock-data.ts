import { StudentData } from './types';

export const mockStudentData: StudentData = {
  questionsSolved: 1250,
  overallAccuracy: 88,
  chaptersCompleted: 42,
  testsTaken: 15,
  testPerformance: [
    { name: 'Test 1', accuracy: 75 },
    { name: 'Test 2', accuracy: 80 },
    { name: 'Test 3', accuracy: 78 },
    { name: 'Test 4', accuracy: 85 },
    { name: 'Test 5', accuracy: 88 },
    { name: 'Test 6', accuracy: 92 },
  ],
  recentActivity: [
    { id: '1', date: '2024-07-20', description: 'Completed Physics Chapter 5 questions', duration: 2.5 },
    { id: '2', date: '2024-07-19', description: 'Revised Chemistry notes for upcoming test', duration: 1.5 },
    { id: '3', date: '2024-07-19', description: 'Took a full-length mock test', duration: 3 },
    { id: '4', date: '2024-07-18', description: 'Solved 50 problems in Mathematics', duration: 2 },
  ],
  modules: ['Notes', 'Questions', 'Revision'],
  progress: [
    { chapter: 'Physics - Kinematics', Notes: true, Questions: true, Revision: false },
    { chapter: 'Physics - Laws of Motion', Notes: true, Questions: false, Revision: false },
    { chapter: 'Chemistry - Mole Concept', Notes: true, Questions: true, Revision: true },
    { chapter: 'Chemistry - Atomic Structure', Notes: true, Questions: true, Revision: false },
    { chapter: 'Maths - Functions', Notes: false, Questions: false, Revision: false },
    { chapter: 'Maths - Limits', Notes: true, Questions: true, Revision: true },
    { chapter: 'Biology - Cell Biology', Notes: true, Questions: true, Revision: false },
  ],
  upcomingTests: [
    { id: '1', date: '2024-08-01', subject: 'Physics', syllabus: 'Chapters 1-5' },
    { id: '2', date: '2024-08-15', subject: 'Full Syllabus Mock', syllabus: 'All subjects' },
  ],
  testHistory: [
    { id: '1', date: '2024-07-15', subject: 'Chemistry Mock', score: 85, totalMarks: 100, accuracy: 90, timeTaken: 60 },
    { id: '2', date: '2024-07-08', subject: 'Maths Mock', score: 75, totalMarks: 100, accuracy: 80, timeTaken: 90 },
    { id: '3', date: '2024-07-01', subject: 'Physics Mock', score: 92, totalMarks: 100, accuracy: 95, timeTaken: 60 },
  ],
  dailyLogs: [
    { id: '1', date: '2024-07-20', subject: 'Physics', chapter: 'Chapter 5', questionsSolved: 30, timeSpent: 2.5, notes: 'Struggled with relative motion problems.' },
    { id: '2', date: '2024-07-19', subject: 'Chemistry', chapter: 'Revision', questionsSolved: 0, timeSpent: 1.5, notes: 'Revised organic chemistry naming conventions.' },
    { id: '3', date: '2024-07-19', subject: 'Mock Test', chapter: 'Full Syllabus', questionsSolved: 100, timeSpent: 3, notes: 'Time management was an issue in the Maths section.' },
  ],
};
