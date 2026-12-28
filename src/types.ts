import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'owner' | 'admin' | 'teacher' | 'controller' | 'parent';
export type GroupKind = 'group' | 'pair' | 'individual';

export interface UserProfile {
  name: string;
  email: string;
  role: UserRole;
  schoolId: string;
}

export interface SchoolUser extends UserProfile {
  id: string;
}

export interface Group {
  id: string;
  schoolId: string;
  teacherId?: string;
  authorizedTeacherIds?: string[];
  name: string;
  kind?: GroupKind;
  studentNames?: string[];
  color: string;
  course?: string;
  level?: string;
  studentIds: string[];
  notes?: string;
  monthlyLessonTarget?: 3 | 4 | 6 | 7 | 8 | 9 | 10;
  subscriptionLessonPrice?: number;
  singleLessonPrice?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type PaymentStatus = 'unpaid' | 'partial' | 'paid';

export interface Payment {
  id: string;
  schoolId: string;
  participantId: string;
  participantNameSnapshot: string;
  participantKind: GroupKind;
  month: string;
  periodStart: string;
  periodEnd: string;
  plannedLessons: number;
  scheduledLessons: number;
  completedLessons: number;
  amountDue: number;
  amountPaid: number;
  currency: 'RUB';
  status: PaymentStatus;
  paymentMethod?: 'cash' | 'transfer' | 'other';
  notes?: string;
  subscriptionLessons?: number;
  singleLessons?: number;
  subscriptionLessonPrice?: number;
  singleLessonPrice?: number;
  createdBy: string;
  updatedBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface StudentRosterItem {
  id: string;
  fullName: string;
  joinedAt?: string;
}

export interface StudentLessonStatus {
  attended: boolean;
  homeworkDone: boolean;
  homeworkAssigned?: boolean;
}

export interface Student {
  id: string;
  schoolId: string;
  fullName: string;
  groupIds: string[];
  groupJoinedAt?: Record<string, string>;
  active: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ParentAccess {
  id: string;
  schoolId: string;
  token: string;
  studentIds: string[];
  active: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type ReportRating = 'excellent' | 'good' | 'developing' | 'attention' | 'notStudied';
export type ReportQuestionKey =
  | 'participation' | 'material' | 'speaking' | 'readingWriting' | 'independence' | 'progress'
  | 'ff1Unit1' | 'ff1Unit2' | 'ff1Unit3' | 'ff1Unit4' | 'ff1Unit5' | 'ff1Unit6'
  | 'ff2Unit1' | 'ff2Unit2' | 'ff2Unit3' | 'ff2Unit4' | 'ff2Unit5' | 'ff2Unit6'
  | 'gg1Unit0' | 'gg1Unit1' | 'gg1Unit2' | 'gg1Unit3' | 'gg1Unit4'
  | 'gg1LaterUnit5' | 'gg1LaterUnit6' | 'gg1LaterUnit7' | 'gg1LaterUnit8'
  | 'gg2Unit0' | 'gg2Unit1' | 'gg2Unit2' | 'gg2Unit3' | 'gg2Unit4'
  | 'prepare2Unit0' | 'prepare2Unit1' | 'prepare2Unit2' | 'prepare2Unit3'
  | 'prepare2Unit4' | 'prepare2Unit5' | 'prepare2Unit6'
  | 'superSafariUnit1' | 'superSafariUnit2' | 'superSafariUnit3' | 'superSafariUnit4'
  | 'ffStarterCommunication' | 'ffStarterInstructions' | 'ffStarterVocabulary'
  | 'ffStarterSpeaking' | 'ffStarterPhonics' | 'ffStarterReadingWriting';
export type ReportTemplateId =
  | 'general'
  | 'ff1-semester1'
  | 'ff2-semester1'
  | 'ff-starter-4months'
  | 'super-safari-semester1'
  | 'go-getter1-semester1'
  | 'go-getter1-units5-8'
  | 'go-getter2-semester1'
  | 'prepare2-semester1';
export type ParentReportStatus = 'draft' | 'ready' | 'published';
export type SuperSafariSkillKey =
  | 'participation' | 'teamwork' | 'independence' | 'instructions' | 'focus'
  | 'answersInEnglish' | 'usesVocabulary' | 'remembersVocabulary' | 'infersMeaning';

export interface ReportSkillAssessment {
  status: 'demonstrated' | 'inProgress' | null;
  comment: string;
}

export type ReportSkillAssessments = Partial<Record<SuperSafariSkillKey, ReportSkillAssessment>>;

export interface ParentReportStats {
  scheduled: number;
  attended: number;
  homeworkAssigned: number;
  homeworkDone: number;
  countedFrom?: string;
}

export interface ParentReport {
  id: string;
  schoolId: string;
  periodId: string;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  groupId: string;
  groupName: string;
  studentId: string;
  canonicalStudentId?: string;
  studentName: string;
  teacherId: string;
  templateId?: ReportTemplateId;
  startDateOverride?: string | null;
  answers: Partial<Record<ReportQuestionKey, ReportRating>>;
  skillAssessments?: ReportSkillAssessments;
  teacherComment: string;
  controlEarned?: number | null;
  controlMax?: number | null;
  controlNotes: string;
  recommendation: string;
  stats: ParentReportStats;
  generatedText: string;
  status: ParentReportStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  publishedAt?: Timestamp | string;
}

export interface PublicParentReport {
  id: string;
  periodId: string;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  groupId: string;
  groupName: string;
  studentId: string;
  studentName: string;
  teacherName?: string;
  stats: ParentReportStats;
  controlEarned?: number | null;
  controlMax?: number | null;
  controlNotes: string;
  recommendation: string;
  generatedText: string;
  publishedAt: string;
}

export interface ParentStudent {
  id: string;
  fullName: string;
  individualReportSources?: { groupId: string; studentId: string }[];
}

export interface ParentLessonView {
  id: string;
  lessonId: string;
  occurrenceDate: string;
  studentIds: string[];
  date: string;
  startTime: string;
  endTime: string;
  groupName?: string;
  course?: string;
  teacherName?: string;
  unit?: string;
  lesson?: string;
  topic?: string;
  homework?: string;
  room?: '1' | '2';
  status: 'scheduled' | 'cancelled' | 'completed';
  commentKeyByStudentId?: Record<string, string>;
}

export interface ParentView {
  id: string;
  schoolId: string;
  active: boolean;
  students: ParentStudent[];
  availableMonths: string[];
  currentMonth?: string;
  currentLessons?: ParentLessonView[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ParentMonthView {
  id: string;
  month: string;
  lessons: ParentLessonView[];
  updatedAt?: Timestamp;
}

export interface PublicGroupLesson {
  id: string;
  schoolId: string;
  groupId: string;
  groupName: string;
  date: string;
  startTime: string;
  endTime: string;
  course?: string;
  teacherName?: string;
  unit?: string;
  lesson?: string;
  topic?: string;
  homework?: string;
  room?: '' | '1' | '2';
  recurrenceWeekdays?: number[];
  recurrenceUntil?: string;
  excludedDates?: string[];
}

export interface Lesson {
  id: string;
  schoolId: string;
  groupId: string;
  teacherId?: string;
  authorizedTeacherIds?: string[];
  substituteForTeacherId?: string;
  substitutionDate?: string;
  date: string;
  startTime: string;
  endTime: string;
  minAge?: number;
  maxAge?: number;
  course?: string;
  unit?: string;
  lesson?: string;
  topic?: string;
  homework?: string;
  notes?: string;
  room?: '' | '1' | '2';
  billingType?: 'subscription' | 'single';
  recurrenceWeekdays?: number[];
  recurrenceUntil?: string;
  excludedDates?: string[];
  studentRoster?: StudentRosterItem[];
  studentStatusByDate?: Record<string, Record<string, StudentLessonStatus>>;
  attendanceCompletedDates?: string[];
  parentCommentByDate?: Record<string, Record<string, string>>;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
