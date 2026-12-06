import { describe, expect, it } from 'vitest';
import type { Lesson } from '../types';
import { calculateReportStats, generateParentReportText, type ReportingPeriod } from './parentReports';

const stamp = {} as never;
const period: ReportingPeriod = { id: '2026-2027-midyear', label: 'Первое полугодие', shortLabel: 'Перед Новым годом', start: '2026-09-01', end: '2026-12-31' };

describe('parent reports', () => {
  it('counts attendance and only actually assigned homework', () => {
    const lesson: Lesson = {
      id: 'lesson', schoolId: 'peakway', groupId: 'group', date: '2026-09-07', startTime: '10:00', endTime: '11:00',
      recurrenceWeekdays: [1], recurrenceUntil: '2026-09-21', studentRoster: [{ id: 'student', fullName: 'Иванов Иван' }],
      studentStatusByDate: {
        '2026-09-07': { student: { attended: true, homeworkAssigned: true, homeworkDone: true } },
        '2026-09-14': { student: { attended: false, homeworkAssigned: false, homeworkDone: false } },
        '2026-09-21': { student: { attended: true, homeworkAssigned: true, homeworkDone: false } },
      }, createdAt: stamp, updatedAt: stamp,
    };
    expect(calculateReportStats([lesson], 'group', { id: 'student', fullName: 'Иванов Иван' }, period, '2026-12-31')).toEqual({ scheduled: 3, attended: 2, homeworkAssigned: 2, homeworkDone: 1 });
  });

  it('builds a report with control score and difficulties', () => {
    const text = generateParentReportText({
      studentName: 'Иванов Иван', stats: { scheduled: 10, attended: 8, homeworkAssigned: 7, homeworkDone: 6 },
      answers: { material: 'good' }, controlEarned: 8, controlMax: 10, controlNotes: 'грамматические ошибки в Present Simple',
    });
    expect(text).toContain('посещено 8 из 10');
    expect(text).toContain('8 из 10 баллов');
    expect(text).toContain('Present Simple');
  });
});
