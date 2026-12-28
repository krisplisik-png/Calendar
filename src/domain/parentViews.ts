import { DateTime } from 'luxon';
import type { Group, Lesson, ParentLessonView, ParentStudent, PublicParentReport, SchoolUser, Student } from '../types';
import { expandLessonOccurrences } from './recurrence';
import { homeworkForOccurrence } from './lessonProgress';

const normalizeName = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru').replaceAll('ё', 'е');

export function findIndividualStudent(group: Group, students: Student[]): Student | undefined {
  const name = normalizeName(group.name);
  return students.find(student => student.active !== false && normalizeName(student.fullName) === name
    && (student.groupIds.includes(group.id) || group.studentIds?.includes(student.id)));
}

export function parentStudentView(student: Student, groups: Group[], lessons: Lesson[]): ParentStudent {
  const individualReportSources = groups
    .filter(group => group.kind === 'individual' && student.groupIds.includes(group.id)
      && normalizeName(group.name) === normalizeName(student.fullName))
    .flatMap(group => {
      const rosterIds = lessons.filter(lesson => lesson.groupId === group.id)
        .flatMap(lesson => (lesson.studentRoster ?? []).filter(entry => normalizeName(entry.fullName) === normalizeName(student.fullName))
          .map(entry => entry.id));
      return [...new Set([`individual_${group.id}`, ...rosterIds.filter(Boolean)])].map(studentId => ({ groupId: group.id, studentId }));
    });
  return {
    id: student.id, fullName: student.fullName,
    ...(individualReportSources.length ? { individualReportSources } : {}),
  };
}

export function mergePublishedParentReports(reports: PublicParentReport[]): PublicParentReport[] {
  const byGroupAndPeriod = new Map<string, PublicParentReport>();
  for (const report of reports) {
    const key = `${report.groupId}__${report.periodId}`;
    const previous = byGroupAndPeriod.get(key);
    if (!previous || report.publishedAt > previous.publishedAt) byGroupAndPeriod.set(key, report);
  }
  return [...byGroupAndPeriod.values()].sort((a, b) => b.periodEnd.localeCompare(a.periodEnd) || b.publishedAt.localeCompare(a.publishedAt));
}

export function individualReportSourcesForStudent(student: ParentStudent, lessons: ParentLessonView[]) {
  const sources = [...(student.individualReportSources ?? [])];
  for (const lesson of lessons) {
    if (!lesson.studentIds.includes(student.id)) continue;
    const rosterId = lesson.commentKeyByStudentId?.[student.id];
    if (!rosterId?.startsWith('individual_')) continue;
    const groupId = rosterId.slice('individual_'.length);
    if (groupId && !sources.some(source => source.groupId === groupId && source.studentId === rosterId)) {
      sources.push({ groupId, studentId: rosterId });
    }
  }
  return sources;
}

export function generateParentToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function parentMonthKeys(from = DateTime.now().setZone('Asia/Yekaterinburg'), count = 12): string[] {
  return Array.from({ length: count }, (_, index) => from.startOf('month').plus({ months: index }).toFormat('yyyy-MM'));
}

export function buildParentLessons(
  studentIds: string[], students: Student[], groups: Group[], lessons: Lesson[], teachers: SchoolUser[], months: string[],
): Record<string, ParentLessonView[]> {
  const allowedStudents = students.filter(student => studentIds.includes(student.id) && student.active !== false);
  const groupMap = new Map(groups.map(group => [group.id, group]));
  const teacherMap = new Map(teachers.map(teacher => [teacher.id, teacher.name]));
  const result = Object.fromEntries(months.map(month => [month, [] as ParentLessonView[]]));

  for (const item of lessons) {
    const linkedStudents = allowedStudents.filter(student => student.groupIds.includes(item.groupId));
    const linked = linkedStudents.map(student => student.id);
    if (!linked.length) continue;
    const group = groupMap.get(item.groupId);
    for (const occurrence of expandLessonOccurrences(item)) {
      const month = occurrence.occurrenceDate.slice(0, 7);
      if (!result[month]) continue;
      const occurrenceHomework = homeworkForOccurrence(item, occurrence.occurrenceDate);
      const publicLesson: ParentLessonView = {
        id: `${item.id}__${occurrence.occurrenceDate}`,
        lessonId: item.id,
        occurrenceDate: occurrence.occurrenceDate,
        studentIds: linked,
        date: occurrence.occurrenceDate,
        startTime: item.startTime,
        endTime: item.endTime,
        status: occurrence.occurrenceDate < DateTime.now().setZone('Asia/Yekaterinburg').toFormat('yyyy-MM-dd') ? 'completed' : 'scheduled',
        ...(group?.name ? { groupName: group.name } : {}),
        ...(item.course || group?.course ? { course: item.course || group?.course } : {}),
        ...(item.teacherId && teacherMap.get(item.teacherId) ? { teacherName: teacherMap.get(item.teacherId) } : {}),
        ...(item.unit ? { unit: item.unit } : {}),
        ...(item.lesson ? { lesson: item.lesson } : {}),
        ...(item.topic ? { topic: item.topic } : {}),
        ...(occurrenceHomework ? { homework: occurrenceHomework } : {}),
        ...(item.room ? { room: item.room } : {}),
        commentKeyByStudentId: Object.fromEntries(linkedStudents.map(student => {
          const rosterStudent = item.studentRoster?.find(candidate => candidate.fullName.trim().toLocaleLowerCase('ru') === student.fullName.trim().toLocaleLowerCase('ru'));
          return [student.id, rosterStudent?.id ?? '__general'];
        })),
      };
      result[month].push(publicLesson);
    }
  }
  for (const month of months) result[month].sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
  return result;
}
