import { describe, expect, it } from 'vitest';
import type { Group, Lesson, Student } from '../types';
import { calculateReportStats, generateParentReportText, reportLearningNote, reportQuestionsForTemplate, reportStudentsForGroup, reportTemplateForGroup, type ReportingPeriod } from './parentReports';

const stamp = {} as never;
const period: ReportingPeriod = { id: '2026-2027-midyear', label: 'Первое полугодие', shortLabel: 'Перед Новым годом', start: '2026-09-01', end: '2026-12-31' };

describe('parent reports', () => {
  it('only adds an attendance note when the missed share is strictly above 25%', () => {
    const stats = { scheduled: 20, attended: 15, homeworkAssigned: 0, homeworkDone: 0 };
    expect(reportLearningNote(stats)).toBeUndefined();
    expect(reportLearningNote({ ...stats, attended: 16 })).toBeUndefined();
    expect(reportLearningNote({ ...stats, scheduled: 0, attended: 0 })).toBeUndefined();
    expect(reportLearningNote({ ...stats, scheduled: 101, attended: 75 })).toContain('посещение 75 из 101 занятий');
  });

  it('reports unfinished assigned homework and combines both notes when needed', () => {
    const stats = { scheduled: 20, attended: 20, homeworkAssigned: 8, homeworkDone: 8 };
    expect(reportLearningNote(stats)).toBeUndefined();
    const note = reportLearningNote({ ...stats, homeworkDone: 0 });
    expect(note).toContain('выполнение 0 из 8');
    expect(note).not.toContain('посещение');
    const combined = reportLearningNote({ ...stats, attended: 14, homeworkDone: 7 });
    expect(combined).toContain('посещение 14 из 20');
    expect(combined).toContain('выполнение 7 из 8');
    expect(combined).toContain('материал может закрепляться медленнее');
  });

  it('adds the three common teacher assessments to every curriculum template', () => {
    const expectedKeys = ['participation', 'independence', 'progress'];
    const templateIds = [
      'ff1-semester1', 'ff2-semester1', 'ff-starter-4months', 'go-getter1-semester1',
      'go-getter1-units5-8', 'go-getter2-semester1', 'prepare2-semester1',
    ] as const;
    templateIds.forEach(templateId => {
      expect(reportQuestionsForTemplate(templateId).slice(-3).map(question => question.key)).toEqual(expectedKeys);
    });
    expect(reportQuestionsForTemplate().filter(question => expectedKeys.includes(question.key)).map(question => question.key)).toEqual(expectedKeys);
  });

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
    expect(calculateReportStats([lesson], 'group', { id: 'student', fullName: 'Иванов Иван' }, period, '2026-12-31')).toEqual({ scheduled: 3, attended: 2, homeworkAssigned: 2, homeworkDone: 1, countedFrom: '2026-09-07' });
  });

  it('does not count lessons before the child joined the group', () => {
    const lesson: Lesson = {
      id: 'lesson', schoolId: 'peakway', groupId: 'group', date: '2026-09-07', startTime: '10:00', endTime: '11:00',
      recurrenceWeekdays: [1], recurrenceUntil: '2026-09-28', studentRoster: [{ id: 'student', fullName: 'Иванов Иван', joinedAt: '2026-09-14' }],
      studentStatusByDate: {
        '2026-09-14': { student: { attended: true, homeworkAssigned: true, homeworkDone: true } },
        '2026-09-21': { student: { attended: false, homeworkAssigned: false, homeworkDone: false } },
        '2026-09-28': { student: { attended: true, homeworkAssigned: true, homeworkDone: false } },
      }, createdAt: stamp, updatedAt: stamp,
    };
    expect(calculateReportStats([lesson], 'group', { id: 'student', fullName: 'Иванов Иван', joinedAt: '2026-09-14' }, period, '2026-12-31'))
      .toEqual({ scheduled: 3, attended: 2, homeworkAssigned: 2, homeworkDone: 1, countedFrom: '2026-09-14' });
  });

  it('restores a legacy group join date from the first saved mark', () => {
    const lesson: Lesson = {
      id: 'lesson', schoolId: 'peakway', groupId: 'group', date: '2026-09-07', startTime: '10:00', endTime: '11:00',
      recurrenceWeekdays: [1], recurrenceUntil: '2026-11-30', studentRoster: [{ id: 'student', fullName: 'Иванов Иван' }],
      studentStatusByDate: { '2026-11-02': { student: { attended: true, homeworkAssigned: false, homeworkDone: false } } },
      createdAt: stamp, updatedAt: stamp,
    };
    const canonical: Student = {
      id: 'student', schoolId: 'peakway', fullName: 'Иванов Иван', groupIds: ['other-group', 'group'], active: true,
      createdAt: { toDate: () => new Date('2026-09-01T00:00:00Z') } as Student['createdAt'], updatedAt: stamp,
    };
    expect(reportStudentsForGroup([lesson], 'group', [canonical])[0].joinedAt).toBe('2026-11-02');
  });

  it('uses the same child identifier regardless of lesson loading order', () => {
    const lesson = (id: string, date: string, studentId: string): Lesson => ({
      id, schoolId: 'peakway', groupId: 'group', date, startTime: '10:00', endTime: '11:00',
      studentRoster: [{ id: studentId, fullName: 'Иванов Иван' }], createdAt: stamp, updatedAt: stamp,
    });
    const older = lesson('older', '2026-09-07', 'student-b');
    const newer = lesson('newer', '2026-10-01', 'student-a');

    expect(reportStudentsForGroup([older, newer], 'group')[0].id).toBe('student-a');
    expect(reportStudentsForGroup([newer, older], 'group')[0].id).toBe('student-a');
  });

  it('uses confirmed October attendance when the group join date was recorded in December', () => {
    const roster = [{ id: 'student', fullName: 'Иванов Иван', joinedAt: '2026-12-01' }];
    const lesson: Lesson = {
      id: 'lesson', schoolId: 'peakway', groupId: 'group', date: '2026-10-02', startTime: '15:00', endTime: '16:00',
      recurrenceWeekdays: [5], recurrenceUntil: '2026-10-16', studentRoster: roster,
      studentStatusByDate: {
        '2026-10-02': { student: { attended: false, homeworkAssigned: false, homeworkDone: false } },
        '2026-10-09': { student: { attended: true, homeworkAssigned: true, homeworkDone: true } },
        '2026-10-16': { student: { attended: true, homeworkAssigned: true, homeworkDone: false } },
      },
      createdAt: stamp, updatedAt: stamp,
    };
    const canonical: Student = {
      id: 'student', schoolId: 'peakway', fullName: 'Иванов Иван', groupIds: ['group'],
      groupJoinedAt: { group: '2026-12-01' }, active: true, createdAt: stamp, updatedAt: stamp,
    };
    const [student] = reportStudentsForGroup([lesson], 'group', [canonical]);
    expect(student.joinedAt).toBe('2026-10-09');
    expect(reportStudentsForGroup([lesson], 'group')[0].joinedAt).toBe('2026-10-09');
    expect(calculateReportStats([lesson], 'group', student, period, '2026-12-31'))
      .toEqual({ scheduled: 2, attended: 2, homeworkAssigned: 2, homeworkDone: 1, countedFrom: '2026-10-09' });

    const absentOnly = { ...lesson, studentStatusByDate: { '2026-10-02': lesson.studentStatusByDate!['2026-10-02'] } };
    expect(reportStudentsForGroup([absentOnly], 'group', [canonical])[0].joinedAt).toBe('2026-12-01');

    const olderRosterId = { ...lesson, id: 'moved-lesson', date: '2026-10-16', recurrenceWeekdays: [], studentStatusByDate: {},
      studentRoster: [{ ...roster[0], id: 'z-legacy-id' }] };
    const rewrittenRoster = {
      ...lesson,
      studentStatusByDate: {
        ...lesson.studentStatusByDate,
        '2026-10-09': { 'z-legacy-id': { attended: true, homeworkAssigned: true, homeworkDone: true } },
      },
    };
    const mixedRosterLessons = [rewrittenRoster, olderRosterId];
    const [studentWithLegacyId] = reportStudentsForGroup(mixedRosterLessons, 'group');
    expect(studentWithLegacyId.joinedAt).toBe('2026-10-09');
    expect(calculateReportStats(mixedRosterLessons, 'group', studentWithLegacyId, period, '2026-10-09'))
      .toEqual({ scheduled: 1, attended: 1, homeworkAssigned: 1, homeworkDone: 1, countedFrom: '2026-10-09' });
  });

  it('builds a report with control score and difficulties', () => {
    const text = generateParentReportText({
      studentName: 'Иванов Иван', stats: { scheduled: 10, attended: 8, homeworkAssigned: 7, homeworkDone: 6, countedFrom: '2026-09-07' },
      answers: { material: 'good' }, controlEarned: 8, controlMax: 10, controlNotes: 'грамматические ошибки в Present Simple',
    });
    expect(text).toContain('посещено 8 из 10');
    expect(text).toContain('с 7 сентября 2026');
    expect(text).toContain('8 из 10 баллов');
    expect(text).toContain('Present Simple');
  });

  it('uses the FF1 semester template for the selected schedule groups', () => {
    const group: Group = {
      id: 'ff1', schoolId: 'peakway', name: 'Пн Чт 10:30', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp,
    };
    const template = reportTemplateForGroup(group, [], period.id);
    expect(template.id).toBe('ff1-semester1');
    expect(template.questions.slice(-3).map(question => question.shortLabel)).toEqual([
      'Активность на уроке', 'Самостоятельность и уверенность', 'Общий прогресс за период',
    ]);
    expect(reportTemplateForGroup(group, [], '2026-2027-final').id).toBe('general');
  });

  it('builds a detailed FF1 report and safely skips topics not studied', () => {
    const text = generateParentReportText({
      studentName: 'Иванов Иван', templateId: 'ff1-semester1',
      stats: { scheduled: 8, attended: 7, homeworkAssigned: 6, homeworkDone: 5, countedFrom: '2026-11-02' },
      answers: {
        ff1Unit1: 'excellent', ff1Unit2: 'good', ff1Unit3: 'notStudied', ff1Unit4: 'developing', ff1Unit5: 'attention', ff1Unit6: 'good',
        participation: 'excellent', independence: 'developing', progress: 'good',
      },
    });
    expect(text).toContain('What’s this?');
    expect(text).toContain('my/your');
    expect(text).toContain('Профессии');
    expect(text).toContain('активно включается в задания');
    expect(text).toContain('становится самостоятельнее и увереннее');
    expect(text).toContain('хороший стабильный результат');
    expect(text).toContain('не включались в оценивание');
  });

  it('uses the FF2 semester template for all three selected schedule groups', () => {
    for (const name of ['Пн Чт 9:30', 'Ср Пт 9:30', 'Ср Пт 11:50']) {
      const group: Group = {
        id: name, schoolId: 'peakway', name, color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp,
      };
      expect(reportTemplateForGroup(group, [], period.id).id).toBe('ff2-semester1');
    }
  });

  it('uses the Family and Friends Starter template for the selected FF Starter groups and Super Safari Saturday 12:30', () => {
    const selected: Group[] = [
      { id: 'ff-starter-weekdays', schoolId: 'peakway', name: 'Ср Пт 15:00', course: 'Family and Friends Starter', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp },
      { id: 'ff-starter-saturday', schoolId: 'peakway', name: 'Сб 12:30', course: 'FF Starter', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp },
      { id: 'super-safari-saturday', schoolId: 'peakway', name: 'Super Safari сб 12:30', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp },
    ];
    const otherSchedule: Group = {
      id: 'ff-starter-other', schoolId: 'peakway', name: 'Пн Чт 15:00', course: 'Family and Friends Starter', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp,
    };
    const otherCourseAtSameTime: Group = {
      id: 'other-course-starter-time', schoolId: 'peakway', name: 'Ср Пт 15:00', course: 'Prepare', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp,
    };
    selected.forEach(group => {
      const template = reportTemplateForGroup(group, [], period.id);
      expect(template.id).toBe('ff-starter-4months');
      expect(template.questions).toHaveLength(9);
      expect(template.questions.slice(-3).map(question => question.key)).toEqual(['participation', 'independence', 'progress']);
    });
    expect(reportTemplateForGroup(otherSchedule, [], period.id).id).toBe('general');
    expect(reportTemplateForGroup(otherCourseAtSameTime, [], period.id).id).toBe('general');
  });

  it('builds a detailed four-month Family and Friends Starter report from six core skills', () => {
    const text = generateParentReportText({
      studentName: 'Иванов Иван', templateId: 'ff-starter-4months',
      stats: { scheduled: 20, attended: 18, homeworkAssigned: 12, homeworkDone: 11, countedFrom: '2026-09-01' },
      answers: {
        ffStarterCommunication: 'excellent', ffStarterInstructions: 'good', ffStarterVocabulary: 'developing',
        ffStarterSpeaking: 'good', ffStarterPhonics: 'attention', ffStarterReadingWriting: 'notStudied',
      },
    });
    expect(text).toContain('What’s your name?');
    expect(text).toContain('stand up');
    expect(text).toContain('in, on, under, by');
    expect(text).toContain('ch, ck, sh');
    expect(text).toContain('не включались в оценивание');
    expect(text).not.toContain('два месяца');
  });

  it('selects the Super Safari topics for Monday and Thursday at 18:00 in the first semester', () => {
    const group: Group = {
      id: 'safari', schoolId: 'peakway', name: 'Super Safari по пн и чт в 18:00', color: '#fff',
      studentIds: [], createdAt: stamp, updatedAt: stamp,
    };
    const expectedTopics = ['My classroom', 'My family', 'My face', 'My toys'];
    const template = reportTemplateForGroup(group, [], period.id);
    expect(template.id).toBe('super-safari-semester1');
    expect(template.intro).toContain('Hello!');
    expect(template.questions.slice(0, 4).map(question => question.shortLabel)).toEqual(expectedTopics);
    expect(template.questions.slice(4).map(question => question.key)).toEqual(['participation', 'independence', 'progress']);

    const lessons: Lesson[] = ['2026-09-07', '2026-09-10'].map(date => ({
      id: date, schoolId: 'peakway', groupId: group.id, date, startTime: '18:00', endTime: '19:00',
      createdAt: stamp, updatedAt: stamp,
    }));
    expect(reportTemplateForGroup({ ...group, name: 'SuperSafari' }, lessons, period.id).id).toBe(template.id);
    expect(reportTemplateForGroup({ ...group, name: 'SuperSafari' }, lessons.slice(0, 1), period.id).id).toBe('general');
    expect(reportTemplateForGroup({ ...group, name: 'Super Safari сб 12:30' }, [], period.id).id).toBe('ff-starter-4months');
    expect(reportTemplateForGroup({ ...group, name: 'Пн Чт 18:00' }, lessons, period.id).id).toBe('general');
    expect(reportTemplateForGroup(group, lessons, '2026-2027-final').id).toBe('general');
  });

  it('includes Super Safari topic feedback, skill marks and comments in the parent report text', () => {
    const text = generateParentReportText({
      studentName: 'Иванов Иван', templateId: 'super-safari-semester1',
      stats: { scheduled: 10, attended: 9, homeworkAssigned: 6, homeworkDone: 5 },
      answers: { superSafariUnit1: 'excellent', superSafariUnit2: 'good', superSafariUnit3: 'developing', superSafariUnit4: 'attention' },
      skillAssessments: {
        teamwork: { status: 'demonstrated', comment: 'Делится карточками.' },
        focus: { status: 'inProgress', comment: '' },
        answersInEnglish: { status: 'demonstrated', comment: 'Отвечает короткими фразами.' },
        usesVocabulary: { status: 'demonstrated', comment: '' },
        remembersVocabulary: { status: 'inProgress', comment: '' },
        infersMeaning: { status: 'inProgress', comment: 'Ориентируется по картинкам.' },
      },
    });
    expect(text).toContain('Stand up и Sit down');
    expect(text).toContain('This is my…');
    expect(text).toContain('частей лица');
    expect(text).toContain('I’ve got a…');
    expect(text).toContain('Работа с одноклассниками — проявляет. Делится карточками.');
    expect(text).toContain('Концентрация — в процессе.');
    expect(text).toContain('Ответы на английском — проявляет. Отвечает короткими фразами.');
    expect(text).toContain('Использование изученных слов — проявляет.');
    expect(text).toContain('Запоминание слов и выражений — в процессе.');
    expect(text).toContain('Понимание новых слов по контексту — в процессе. Ориентируется по картинкам.');
  });

  it('uses the Prepare 2 semester template only for the Wednesday-Friday 17:00 group', () => {
    const selected: Group = {
      id: 'prepare2-selected', schoolId: 'peakway', name: 'Ср Пт 17:00', course: 'Prepare 2', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp,
    };
    const otherSchedule: Group = {
      id: 'prepare2-other-time', schoolId: 'peakway', name: 'Пн Чт 17:00', course: 'Prepare 2', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp,
    };
    const otherCourseAtSameTime: Group = {
      id: 'other-course-prepare-time', schoolId: 'peakway', name: 'Ср Пт 17:00', course: 'Prepare 1', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp,
    };
    expect(reportTemplateForGroup(selected, [], period.id).id).toBe('prepare2-semester1');
    expect(reportTemplateForGroup(selected, [], '2026-2027-final').id).toBe('general');
    expect(reportTemplateForGroup(otherSchedule, [], period.id).id).toBe('general');
    expect(reportTemplateForGroup(otherCourseAtSameTime, [], period.id).id).toBe('general');
  });

  it('builds a detailed Prepare 2 report for Get started and Units 1–6', () => {
    const text = generateParentReportText({
      studentName: 'Иванов Иван', templateId: 'prepare2-semester1',
      stats: { scheduled: 24, attended: 22, homeworkAssigned: 16, homeworkDone: 14, countedFrom: '2026-09-01' },
      answers: {
        prepare2Unit0: 'excellent', prepare2Unit1: 'good', prepare2Unit2: 'developing', prepare2Unit3: 'good',
        prepare2Unit4: 'excellent', prepare2Unit5: 'developing', prepare2Unit6: 'good',
      },
    });
    expect(text).toContain('there is/there are');
    expect(text).toContain('наречия частотности');
    expect(text).toContain('Present Continuous');
    expect(text).toContain('like/love/hate/don’t like');
    expect(text).toContain('was/were');
    expect(text).toContain('in/on');
    expect(text).toContain('Вопросы и отрицания в Past Simple');
  });

  it('builds a detailed FF2 report from vocabulary, grammar and reading skills', () => {
    const text = generateParentReportText({
      studentName: 'Иванов Иван', templateId: 'ff2-semester1',
      stats: { scheduled: 12, attended: 11, homeworkAssigned: 8, homeworkDone: 7, countedFrom: '2026-09-01' },
      answers: { ff2Unit1: 'good', ff2Unit2: 'excellent', ff2Unit3: 'developing', ff2Unit4: 'good', ff2Unit5: 'attention', ff2Unit6: 'notStudied' },
    });
    expect(text).toContain('This/That');
    expect(text).toContain('am, is, are');
    expect(text).toContain('can/can’t');
    expect(text).toContain('What/When have we got');
    expect(text).toContain('не включались в оценивание');
  });

  it('uses Go Getter 1 only for the listed schedules, including both parallel 15:00 groups', () => {
    const selected: Group[] = [
      { id: 'gg1-room-1', teacherId: 'teacher-a', schoolId: 'peakway', name: 'Пн Чт 15:00', course: 'Go Getter 1', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp },
      { id: 'gg1-room-2', teacherId: 'teacher-b', schoolId: 'peakway', name: 'GG1 Пн Чт 15:00', course: 'Go Getter 1', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp },
      { id: 'gg1-17', schoolId: 'peakway', name: 'Пн Чт 17:00', course: 'Go Getter 1', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp },
      { id: 'gg1-1810', schoolId: 'peakway', name: 'Пн Чт 18:10', course: 'GG1', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp },
    ];
    selected.forEach(group => expect(reportTemplateForGroup(group, [], period.id).id).toBe('go-getter1-semester1'));

    const otherSchedule: Group = { id: 'other-gg1', schoolId: 'peakway', name: 'Вт Пт 16:00', course: 'Go Getter 1', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp };
    const otherCourseAtSameTime: Group = { id: 'other-course', schoolId: 'peakway', name: 'Пн Чт 15:00', course: 'Prepare', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp };
    expect(reportTemplateForGroup(otherSchedule, [], period.id).id).toBe('general');
    expect(reportTemplateForGroup(otherCourseAtSameTime, [], period.id).id).toBe('general');
  });

  it('builds a detailed Go Getter 1 report for Units 0–4', () => {
    const text = generateParentReportText({
      studentName: 'Иванов Иван', templateId: 'go-getter1-semester1',
      stats: { scheduled: 14, attended: 13, homeworkAssigned: 10, homeworkDone: 9, countedFrom: '2026-09-01' },
      answers: { gg1Unit0: 'good', gg1Unit1: 'excellent', gg1Unit2: 'developing', gg1Unit3: 'attention', gg1Unit4: 'notStudied' },
    });
    expect(text).toContain('a/an');
    expect(text).toContain('глагол to be');
    expect(text).toContain('this/that/these/those');
    expect(text).toContain('there is/there are');
    expect(text).toContain('не включались в оценивание');
  });

  it('uses Go Getter 1 Units 5–8 for Alina at 14:00, the 18:50 group and the Saturday 11:30 pair', () => {
    const alina: Group = {
      id: 'alina', schoolId: 'peakway', name: 'Мохамед Осман Алина', kind: 'individual', course: 'Go Getter 1', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp,
    };
    const alinaLesson: Lesson = {
      id: 'alina-lesson', schoolId: 'peakway', groupId: alina.id, date: '2026-09-07', startTime: '14:00', endTime: '15:00', course: 'Go Getter 1', recurrenceWeekdays: [1, 4], recurrenceUntil: '2026-12-31', createdAt: stamp, updatedAt: stamp,
    };
    const selected: Group[] = [
      { id: 'gg1-1855', schoolId: 'peakway', name: 'GO getter 1 Part 2 пн чт 18:55', kind: 'group', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp },
      { id: 'gg1-pair', schoolId: 'peakway', name: 'Казанцев Артем и Меркучев Никита', kind: 'pair', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp },
    ];
    expect(reportTemplateForGroup(alina, [alinaLesson], period.id).id).toBe('go-getter1-units5-8');
    selected.forEach(group => {
      const template = reportTemplateForGroup(group, [], period.id);
      expect(template.id).toBe('go-getter1-units5-8');
      expect(template.questions.map(question => question.key)).toEqual([
        'gg1LaterUnit5', 'gg1LaterUnit6', 'gg1LaterUnit7', 'gg1LaterUnit8', 'participation', 'independence', 'progress',
      ]);
    });

    const otherIndividual: Group = { ...alina, id: 'other-child', name: 'Другой ученик' };
    const otherLesson: Lesson = { ...alinaLesson, id: 'other-lesson', groupId: otherIndividual.id };
    expect(reportTemplateForGroup(otherIndividual, [otherLesson], period.id).id).toBe('general');
  });

  it('builds a detailed Go Getter 1 report for Units 5–8', () => {
    const text = generateParentReportText({
      studentName: 'Мохамед Осман Алина', templateId: 'go-getter1-units5-8',
      stats: { scheduled: 20, attended: 18, homeworkAssigned: 14, homeworkDone: 12, countedFrom: '2026-09-01' },
      answers: { gg1LaterUnit5: 'excellent', gg1LaterUnit6: 'good', gg1LaterUnit7: 'developing', gg1LaterUnit8: 'attention' },
    });
    expect(text).toContain('вопросы с can');
    expect(text).toContain('наречия частотности');
    expect(text).toContain('диких и домашних животных');
    expect(text).toContain('like, love, hate + noun/-ing');
  });

  it('uses Go Getter 2 only for the two listed 16:00 schedules', () => {
    for (const name of ['GG2 Пн Чт 16:00', 'GG2 Ср Пт 16:00']) {
      const group: Group = {
        id: name, schoolId: 'peakway', name, course: 'Go Getter 2', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp,
      };
      expect(reportTemplateForGroup(group, [], period.id).id).toBe('go-getter2-semester1');
    }
    const otherSchedule: Group = { id: 'other-gg2', schoolId: 'peakway', name: 'Вт Сб 12:00', course: 'Go Getter 2', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp };
    const otherCourseAtSameTime: Group = { id: 'other-course-16', schoolId: 'peakway', name: 'Пн Чт 16:00', course: 'Prepare', color: '#fff', studentIds: [], createdAt: stamp, updatedAt: stamp };
    expect(reportTemplateForGroup(otherSchedule, [], period.id).id).toBe('general');
    expect(reportTemplateForGroup(otherCourseAtSameTime, [], period.id).id).toBe('general');
  });

  it('builds a detailed Go Getter 2 report for Units 0–4', () => {
    const text = generateParentReportText({
      studentName: 'Иванов Иван', templateId: 'go-getter2-semester1',
      stats: { scheduled: 16, attended: 15, homeworkAssigned: 12, homeworkDone: 10, countedFrom: '2026-09-01' },
      answers: { gg2Unit0: 'good', gg2Unit1: 'excellent', gg2Unit2: 'developing', gg2Unit3: 'attention', gg2Unit4: 'notStudied' },
    });
    expect(text).toContain('there is/there are');
    expect(text).toContain('Present Simple');
    expect(text).toContain('how much');
    expect(text).toContain('Present Continuous');
    expect(text).toContain('не включались в оценивание');
  });
});
