import { describe, expect, it, vi } from 'vitest';
import type { Group, Lesson, ParentLessonView, PublicParentReport, Student } from '../types';
import { buildParentLessons, findIndividualStudent, generateParentToken, individualReportSourcesForStudent, mergePublishedParentReports, parentStudentView } from './parentViews';

describe('parent views', () => {
  it('finds an individual report from the linked child’s schedule on an older family link', () => {
    const lesson: ParentLessonView = {
      id: 'lesson', lessonId: 'original-lesson', occurrenceDate: '2026-12-28', studentIds: ['child'],
      date: '2026-12-28', startTime: '14:00', endTime: '14:45', status: 'scheduled',
      commentKeyByStudentId: { child: 'individual_lesson-group', other: 'individual_another-group' },
    };
    const student = { id: 'child', fullName: 'Иванова Анна' };
    const sources = [{ groupId: 'lesson-group', studentId: 'individual_lesson-group' }];
    expect(individualReportSourcesForStudent(student, [lesson, lesson])).toEqual(sources);
    expect(individualReportSourcesForStudent({ ...student, individualReportSources: sources }, [lesson])).toEqual(sources);
    expect(individualReportSourcesForStudent({ id: 'other', fullName: 'Другой ученик' }, [lesson])).toEqual([]);
  });
  it('links an individual report saved under a roster ID to the correct family view', () => {
    const stamp = {} as never;
    const group: Group = { id: 'individual', schoolId: 'school', name: 'Иванова Анна', kind: 'individual', color: '', studentIds: [], createdAt: stamp, updatedAt: stamp };
    const student: Student = { id: 'student', schoolId: 'school', fullName: group.name, groupIds: [group.id], active: true, createdAt: stamp, updatedAt: stamp };
    const namesake: Student = { ...student, id: 'other', groupIds: [] };
    const lesson: Lesson = { id: 'lesson', schoolId: 'school', groupId: group.id, date: '2026-12-28', startTime: '14:00', endTime: '14:45', createdAt: stamp, updatedAt: stamp,
      studentRoster: [{ id: 'legacy', fullName: group.name }, { id: 'someone-else', fullName: 'Петрова Анна' }] };
    expect(findIndividualStudent(group, [namesake, student])).toBe(student);
    expect(parentStudentView(namesake, [group], [lesson]).individualReportSources).toBeUndefined();
    expect(parentStudentView(student, [group], [lesson]).individualReportSources).toEqual([
      { groupId: group.id, studentId: 'individual_individual' },
      { groupId: group.id, studentId: 'legacy' },
    ]);
  });

  it('shows the latest published copy once when a report is available through two student IDs', () => {
    const report: PublicParentReport = {
      id: 'report', periodId: 'period', periodLabel: '', periodStart: '2026-09-01', periodEnd: '2026-12-31',
      groupId: 'group', groupName: '', studentId: 'legacy', studentName: '',
      stats: { scheduled: 1, attended: 1, homeworkAssigned: 0, homeworkDone: 0 },
      controlNotes: '', recommendation: '', generatedText: 'Старый текст', publishedAt: '2026-12-27T00:00:00.000Z',
    };
    const updated = { ...report, studentId: 'student', generatedText: 'Обновлённый текст', publishedAt: '2026-12-28T00:00:00.000Z' };
    expect(mergePublishedParentReports([updated, report])).toEqual([updated]);
  });
  it('creates a URL-safe token with 32 random bytes', () => {
    vi.stubGlobal('crypto', { getRandomValues: (bytes: Uint8Array) => bytes.fill(7) });
    const token = generateParentToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    vi.unstubAllGlobals();
  });

  it('does not expose internal lesson fields or another child', () => {
    const stamp = {} as never;
    const lessons = buildParentLessons(
      ['s1'],
      [{ id: 's1', schoolId: 'school', fullName: 'Маша', groupIds: ['g1'], active: true, createdAt: stamp, updatedAt: stamp }, { id: 's2', schoolId: 'school', fullName: 'Саша', groupIds: ['g2'], active: true, createdAt: stamp, updatedAt: stamp }],
      [{ id: 'g1', schoolId: 'school', name: 'English', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp }],
      [{ id: 'l1', schoolId: 'school', groupId: 'g1', date: '2026-09-01', startTime: '10:00', endTime: '11:00', notes: 'private', billingType: 'single', createdAt: stamp, updatedAt: stamp }],
      [], ['2026-09'],
    );
    expect(lessons['2026-09']).toHaveLength(1);
    expect(lessons['2026-09'][0]).not.toHaveProperty('notes');
    expect(lessons['2026-09'][0]).not.toHaveProperty('billingType');
    expect(lessons['2026-09'][0].studentIds).toEqual(['s1']);
  });
});
