import { DateTime } from 'luxon';
import type { Lesson, ParentReportStats, ReportQuestionKey, ReportRating, Student } from '../types';
import { expandLessonOccurrences } from './recurrence';

export interface ReportingPeriod {
  id: string;
  label: string;
  shortLabel: string;
  start: string;
  end: string;
}

export interface ReportStudent {
  id: string;
  fullName: string;
  joinedAt?: string;
}

export const reportQuestions: Array<{ key: ReportQuestionKey; label: string; shortLabel: string }> = [
  { key: 'participation', label: 'Активность и заинтересованность', shortLabel: 'Активность' },
  { key: 'material', label: 'Усвоение пройденного материала', shortLabel: 'Материал' },
  { key: 'speaking', label: 'Разговорные навыки', shortLabel: 'Речь' },
  { key: 'readingWriting', label: 'Чтение и письменные навыки', shortLabel: 'Чтение и письмо' },
  { key: 'independence', label: 'Самостоятельность', shortLabel: 'Самостоятельность' },
  { key: 'progress', label: 'Общий прогресс за период', shortLabel: 'Прогресс' },
];

export const reportRatingLabels: Record<ReportRating, string> = {
  excellent: 'Отлично',
  good: 'Хорошо',
  developing: 'Есть прогресс',
  attention: 'Требует внимания',
};

const normalizeName = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru').replaceAll('ё', 'е');

export function reportingPeriods(now = DateTime.now().setZone('Asia/Yekaterinburg')): ReportingPeriod[] {
  const startYear = now.month >= 8 ? now.year : now.year - 1;
  const academicYear = `${startYear}-${startYear + 1}`;
  return [
    { id: `${academicYear}-midyear`, label: `Первое полугодие ${startYear}/${String(startYear + 1).slice(-2)}`, shortLabel: 'Перед Новым годом', start: `${startYear}-09-01`, end: `${startYear}-12-31` },
    { id: `${academicYear}-final`, label: `Второе полугодие ${startYear}/${String(startYear + 1).slice(-2)}`, shortLabel: 'Итоговый в мае', start: `${startYear + 1}-01-01`, end: `${startYear + 1}-05-31` },
  ];
}

function timestampDate(value: unknown): string | undefined {
  if (!value || typeof (value as { toDate?: unknown }).toDate !== 'function') return undefined;
  const date = (value as { toDate: () => Date }).toDate();
  return Number.isNaN(date.getTime()) ? undefined : DateTime.fromJSDate(date).setZone('Asia/Yekaterinburg').toFormat('yyyy-MM-dd');
}

const earliest = (values: Array<string | undefined>) => values.filter((value): value is string => Boolean(value)).sort()[0];

export function reportStudentsForGroup(lessons: Lesson[], groupId: string, canonicalStudents: Student[] = []): ReportStudent[] {
  const groupLessons = lessons.filter(lesson => lesson.groupId === groupId);
  const students = new Map<string, ReportStudent & { rosterIds: Set<string>; joinedDates: string[] }>();
  groupLessons.forEach(lesson => (lesson.studentRoster ?? []).forEach(student => {
    const fullName = student.fullName.trim().replace(/\s+/g, ' ');
    if (!fullName) return;
    const key = normalizeName(fullName);
    const saved = students.get(key) ?? { id: student.id, fullName, rosterIds: new Set<string>(), joinedDates: [] };
    saved.rosterIds.add(student.id);
    if (student.joinedAt) saved.joinedDates.push(student.joinedAt);
    students.set(key, saved);
  }));
  return Array.from(students.entries()).map(([key, student]) => {
    const canonical = canonicalStudents.find(item => item.active !== false && (student.rosterIds.has(item.id) || normalizeName(item.fullName) === key));
    const firstSavedStatus = earliest(groupLessons.flatMap(lesson => Object.entries(lesson.studentStatusByDate ?? {}).flatMap(([date, statuses]) =>
      Array.from(student.rosterIds).some(id => Boolean(statuses[id])) ? [date] : [])));
    const createdAt = timestampDate(canonical?.createdAt);
    const legacyJoinedAt = canonical?.groupIds?.length === 1
      ? earliest([firstSavedStatus, createdAt])
      : firstSavedStatus ?? createdAt;
    const joinedAt = canonical?.groupJoinedAt?.[groupId]
      ?? earliest(student.joinedDates)
      ?? legacyJoinedAt;
    return { id: student.id, fullName: student.fullName, ...(joinedAt ? { joinedAt } : {}) };
  }).sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'));
}

export function calculateReportStats(lessons: Lesson[], groupId: string, student: ReportStudent, period: ReportingPeriod, today = DateTime.now().setZone('Asia/Yekaterinburg').toFormat('yyyy-MM-dd')): ParentReportStats {
  const end = period.end < today ? period.end : today;
  const groupLessons = lessons.filter(lesson => lesson.groupId === groupId);
  const groupStart = earliest(groupLessons.flatMap(lesson => expandLessonOccurrences(lesson).map(item => item.occurrenceDate).filter(date => date >= period.start && date <= end)));
  const countedFrom = [period.start, groupStart, student.joinedAt].filter((value): value is string => Boolean(value)).sort().at(-1) ?? period.start;
  const stats: ParentReportStats = { scheduled: 0, attended: 0, homeworkAssigned: 0, homeworkDone: 0, countedFrom };
  groupLessons.forEach(lesson => {
    const rosterStudent = (lesson.studentRoster ?? []).find(item => item.id === student.id || normalizeName(item.fullName) === normalizeName(student.fullName));
    if (!rosterStudent) return;
    expandLessonOccurrences(lesson).filter(item => item.occurrenceDate >= countedFrom && item.occurrenceDate <= end).forEach(item => {
      stats.scheduled += 1;
      const statuses = lesson.studentStatusByDate?.[item.occurrenceDate];
      const status = statuses?.[rosterStudent.id] ?? statuses?.[student.id];
      if (status?.attended) stats.attended += 1;
      if (status?.homeworkAssigned) {
        stats.homeworkAssigned += 1;
        if (status.homeworkDone) stats.homeworkDone += 1;
      }
    });
  });
  return stats;
}

const phrases: Record<ReportQuestionKey, Record<ReportRating, string>> = {
  participation: {
    excellent: 'На занятиях проявляет высокую активность и заинтересованность.',
    good: 'На занятиях работает стабильно и включается в задания.',
    developing: 'Активность на занятиях постепенно растёт.',
    attention: 'Важно активнее включаться в работу на занятиях.',
  },
  material: {
    excellent: 'Уверенно усваивает пройденный материал и применяет его на практике.',
    good: 'Хорошо усваивает основную часть пройденного материала.',
    developing: 'Понимание материала развивается, отдельные темы требуют закрепления.',
    attention: 'Для уверенного усвоения материала требуется дополнительное повторение.',
  },
  speaking: {
    excellent: 'Уверенно использует английскую речь и отвечает полными фразами.',
    good: 'Показывает хорошие результаты в разговорных заданиях.',
    developing: 'В разговорной речи заметен прогресс.',
    attention: 'Разговорные навыки требуют дополнительной практики.',
  },
  readingWriting: {
    excellent: 'Уверенно справляется с чтением и письменными заданиями.',
    good: 'Показывает хорошие навыки чтения и письма.',
    developing: 'Навыки чтения и письма постепенно укрепляются.',
    attention: 'Чтению и письменным заданиям стоит уделить больше внимания.',
  },
  independence: {
    excellent: 'Выполняет задания самостоятельно и уверенно.',
    good: 'Большинство заданий выполняет самостоятельно.',
    developing: 'Постепенно становится самостоятельнее, иногда требуется подсказка.',
    attention: 'При выполнении заданий пока часто требуется помощь преподавателя.',
  },
  progress: {
    excellent: 'За отчётный период показывает отличный прогресс.',
    good: 'За отчётный период показывает хороший устойчивый прогресс.',
    developing: 'За отчётный период есть заметные положительные изменения.',
    attention: 'Для более заметного прогресса важны регулярное повторение и практика.',
  },
};

export function generateParentReportText(input: {
  studentName: string;
  stats: ParentReportStats;
  answers: Partial<Record<ReportQuestionKey, ReportRating>>;
  teacherComment?: string;
  controlEarned?: number | null;
  controlMax?: number | null;
  controlNotes?: string;
  recommendation?: string;
}): string {
  const sections: string[] = [];
  const countedFrom = input.stats.countedFrom
    ? `Подсчёт ведётся с ${DateTime.fromISO(input.stats.countedFrom).setLocale('ru').toFormat('d MMMM yyyy')}. `
    : '';
  const homeworkSentence = input.stats.homeworkAssigned
    ? `Выполнено ${input.stats.homeworkDone} из ${input.stats.homeworkAssigned} заданных домашних работ.`
    : 'Домашние работы, подлежащие проверке, за этот период не зафиксированы.';
  sections.push(`${input.studentName}: ${countedFrom}За отчётный период посещено ${input.stats.attended} из ${input.stats.scheduled} занятий. ${homeworkSentence}`);
  const assessment = reportQuestions.flatMap(question => {
    const rating = input.answers[question.key];
    return rating ? [phrases[question.key][rating]] : [];
  }).join(' ');
  if (assessment) sections.push(assessment);
  if (input.teacherComment?.trim()) sections.push(input.teacherComment.trim());
  if (typeof input.controlEarned === 'number' && typeof input.controlMax === 'number' && input.controlMax > 0) {
    const notes = input.controlNotes?.trim().replace(/[.!?]+$/, '');
    sections.push(`Результат контрольной работы — ${input.controlEarned} из ${input.controlMax} баллов.${notes ? ` Основные сложности: ${notes}.` : ''}`);
  } else if (input.controlNotes?.trim()) {
    sections.push(`Комментарий по контрольной работе: ${input.controlNotes.trim()}.`);
  }
  if (input.recommendation?.trim()) sections.push(`Рекомендация: ${input.recommendation.trim().replace(/[.!?]+$/, '')}.`);
  return sections.join('\n\n');
}

export function parentReportId(schoolId: string, periodId: string, groupId: string, studentId: string) {
  return `${schoolId}__${periodId}__${groupId}__${studentId}`;
}
