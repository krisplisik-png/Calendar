import { useEffect, useMemo, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin, { type DateClickArg } from '@fullcalendar/interaction';
import type { EventClickArg, EventDropArg, EventInput } from '@fullcalendar/core';
import { ChevronLeft, ChevronRight, Clock3, Link2, Plus, Search } from 'lucide-react';
import { DateTime } from 'luxon';
import { useAuth } from './auth/AuthContext';
import { LoadingScreen } from './components/LoadingScreen';
import { LoginPage } from './components/LoginPage';
import { Sidebar } from './components/Sidebar';
import { GroupDialog, type GroupInput } from './components/GroupDialog';
import { LessonDialog, type LessonInput } from './components/LessonDialog';
import { createGroup, createLesson, getPublicLessonHomework, publishPublicLesson, removeGroup, removeLesson, removePublicLesson, saveLessonHomework, saveLessonProgress, savePublicLessonComment, savePublicLessonHomework, savePublicNextLessonHomework, setGroupTeacher, setLessonTeacher, subscribeToGroups, subscribeToLessons, subscribeToTeachers, updateGroup, updateLesson } from './data/firestore';
import { humanizeFirebaseError } from './lib/errors';
import type { Group, Lesson, SchoolUser } from './types';
import { expandLessonOccurrences } from './domain/recurrence';
import { HOMEWORK_DATE_KEY, homeworkForGroupOccurrence, homeworkForOccurrence, isRecurringLesson, nextGroupLessonOccurrence, nextLessonOccurrenceDate } from './domain/lessonProgress';
import { pairStudentNames } from './domain/groupStudents';
import { PaymentsPage } from './components/PaymentsPage';
import { TeacherAssignmentsDialog } from './components/TeacherAssignmentsDialog';
import { ParentAccessDialog } from './components/ParentAccessDialog';
import { ParentPage } from './components/ParentPage';
import { GroupParentPage } from './components/GroupParentPage';
import { GroupsExportDialog } from './components/GroupsExportDialog';
import { ParentReportsPage } from './components/ParentReportsPage';
import { attachStudentToGroups, createStudent, disableParentLink, ensureIndividualParentLink, rebuildParentView, rebuildParentViewsForSchool, renameParentStudent, repairParentViewRootsForSchool, replaceGroupStudentMembership, subscribeToParentAccess, subscribeToStudents, updateScheduledStudentName } from './data/firestore';
import { publishParentReport, saveParentReport, subscribeToParentReports, unpublishParentReport } from './data/firestore';
import type { ParentAccess, ParentReport, Student } from './types';

type Zone = 'Asia/Yekaterinburg' | 'Europe/Moscow';

export function App() {
  const { firebaseUser, userProfile, loading, error: authError, logout } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [zone, setZone] = useState<Zone>(() => (localStorage.getItem('calendar-zone') as Zone) || 'Asia/Yekaterinburg');
  const [now, setNow] = useState(DateTime.now());
  const [dataError, setDataError] = useState<string | null>(null);
  const [groupDialog, setGroupDialog] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [lessonDialog, setLessonDialog] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [editingOccurrenceDate, setEditingOccurrenceDate] = useState<string | null>(null);
  const [initialDate, setInitialDate] = useState<string>();
  const [activeView, setActiveView] = useState<'calendar' | 'payments' | 'reports'>('calendar');
  const [teachers, setTeachers] = useState<SchoolUser[]>([]);
  const [teacherDialog, setTeacherDialog] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [parentAccess, setParentAccess] = useState<ParentAccess[]>([]);
  const [parentReports, setParentReports] = useState<ParentReport[]>([]);
  const [parentDialog, setParentDialog] = useState(false);
  const [parentSyncing, setParentSyncing] = useState(false);
  const [parentSyncError, setParentSyncError] = useState('');
  const parentSyncPromise = useRef<Promise<void> | null>(null);
  const repairedParentRoots = useRef('');
  const repairedSubstitutionAccess = useRef('');
  const [exportDialog, setExportDialog] = useState(false);
  const parentToken = new URLSearchParams(window.location.search).get('parent')?.trim() ?? '';
  const simpleGroupId = new URLSearchParams(window.location.search).get('group')?.trim() ?? '';
  const simpleStudentName = new URLSearchParams(window.location.search).get('student')?.trim() ?? '';
  const simpleStudentId = new URLSearchParams(window.location.search).get('studentId')?.trim() ?? '';
  const simpleGroupName = new URLSearchParams(window.location.search).get('groupName')?.trim() ?? '';

  useEffect(() => { const timer = window.setInterval(() => setNow(DateTime.now()), 30_000); return () => clearInterval(timer); }, []);
  useEffect(() => localStorage.setItem('calendar-zone', zone), [zone]);
  useEffect(() => {
    if (!userProfile) return;
    const handleError = (next: unknown) => setDataError(humanizeFirebaseError(next));
    const teacherId = userProfile.role === 'teacher' ? firebaseUser?.uid : undefined;
    const offGroups = subscribeToGroups(userProfile.schoolId, setGroups, handleError, teacherId);
    const offLessons = subscribeToLessons(userProfile.schoolId, setLessons, handleError, teacherId);
    const offTeachers = ['owner', 'admin', 'controller'].includes(userProfile.role) ? subscribeToTeachers(userProfile.schoolId, setTeachers, handleError) : () => undefined;
    const offStudents = ['owner', 'admin', 'controller'].includes(userProfile.role) ? subscribeToStudents(userProfile.schoolId, setStudents, handleError) : () => undefined;
    const offParentAccess = ['owner', 'admin', 'controller'].includes(userProfile.role) ? subscribeToParentAccess(userProfile.schoolId, setParentAccess, handleError) : () => undefined;
    const offParentReports = subscribeToParentReports(userProfile.schoolId, setParentReports, handleError, userProfile.role === 'teacher' ? firebaseUser?.uid : undefined);
    return () => { offGroups(); offLessons(); offTeachers(); offStudents(); offParentAccess(); offParentReports(); };
  }, [userProfile, firebaseUser]);
  useEffect(() => {
    if (!userProfile || !['owner', 'admin'].includes(userProfile.role)) return;
    const signature = parentAccess.filter(item => item.active).map(item => `${item.id}:${item.token}`).sort().join('|');
    if (!signature || repairedParentRoots.current === signature) return;
    repairedParentRoots.current = signature;
    void repairParentViewRootsForSchool(userProfile.schoolId).catch(error => {
      repairedParentRoots.current = '';
      setParentSyncError(humanizeFirebaseError(error));
    });
  }, [userProfile, parentAccess]);
  useEffect(() => {
    if (!userProfile || !['owner', 'admin'].includes(userProfile.role) || !lessons.length || !groups.length) return;
    const groupById = new Map(groups.map(group => [group.id, group]));
    const repairs = lessons.flatMap(lesson => {
      const primaryTeacherId = lesson.substituteForTeacherId || groupById.get(lesson.groupId)?.teacherId;
      if (!primaryTeacherId || primaryTeacherId === lesson.teacherId || lesson.authorizedTeacherIds?.includes(primaryTeacherId)) return [];
      return [{ lesson, authorizedTeacherIds: Array.from(new Set([...(lesson.authorizedTeacherIds ?? []), primaryTeacherId])) }];
    });
    const signature = repairs.map(item => `${item.lesson.id}:${item.authorizedTeacherIds.join(',')}`).sort().join('|');
    if (!signature) { repairedSubstitutionAccess.current = ''; return; }
    if (repairedSubstitutionAccess.current === signature) return;
    repairedSubstitutionAccess.current = signature;
    void Promise.all(repairs.map(item => updateLesson(item.lesson.id, { authorizedTeacherIds: item.authorizedTeacherIds }))).catch(error => {
      repairedSubstitutionAccess.current = '';
      setDataError(humanizeFirebaseError(error));
    });
  }, [userProfile, groups, lessons]);

  const groupMap = useMemo(() => new Map(groups.map(group => [group.id, group])), [groups]);
  const teacherMap = useMemo(() => new Map(teachers.map(teacher => [teacher.id, teacher])), [teachers]);
  const controllerMode = userProfile?.role === 'controller';
  const showTeacherInCalendar = ['owner', 'admin', 'controller'].includes(userProfile?.role ?? '');
  const events = useMemo<EventInput[]>(() => lessons.filter(item => {
    const group = groupMap.get(item.groupId);
    const teacher = teacherMap.get(item.teacherId ?? group?.teacherId ?? '');
    const datedHomework = Object.values(item.parentCommentByDate ?? {}).map(comments => comments[HOMEWORK_DATE_KEY] ?? '').join(' ');
    const text = `${group?.name ?? ''} ${teacher?.name ?? ''} ${item.course ?? ''} ${item.topic ?? ''} ${item.homework ?? ''} ${datedHomework} ${item.room ? `кабинет ${item.room}` : ''}`.toLocaleLowerCase('ru');
    return (!selectedGroups.size || selectedGroups.has(item.groupId)) && text.includes(search.toLocaleLowerCase('ru'));
  }).flatMap(item => expandLessonOccurrences(item).map(({ occurrenceDate }) => {
    const group = groupMap.get(item.groupId);
    const teacher = teacherMap.get(item.teacherId ?? group?.teacherId ?? '');
    const recurring = Boolean(item.recurrenceWeekdays?.length && item.recurrenceUntil);
    const tracksAttendance = ['group', 'pair', 'individual'].includes(group?.kind ?? 'group');
    const occurrenceHasEnded = DateTime.fromISO(`${occurrenceDate}T${item.endTime}`, { zone: 'Asia/Yekaterinburg' }) <= now.setZone('Asia/Yekaterinburg');
    const savedStatuses = item.studentStatusByDate?.[occurrenceDate];
    const hasSavedAttendance = Boolean(savedStatuses && Object.values(savedStatuses).some(status => typeof status.attended === 'boolean'));
    const attendanceState = tracksAttendance && occurrenceHasEnded
      ? (item.attendanceCompletedDates?.includes(occurrenceDate) || hasSavedAttendance ? 'attendance-complete' : 'attendance-missing')
      : '';
    return {
      id: recurring ? `${item.id}__${occurrenceDate}` : item.id,
      title: `${group?.name ?? 'Без группы'}${item.room ? ` · Каб. ${item.room}` : ''}${item.topic ? ` · ${item.topic}` : ''}`,
      start: `${occurrenceDate}T${item.startTime}`,
      end: `${occurrenceDate}T${item.endTime}`,
      backgroundColor: group?.color ?? '#a98be8', borderColor: group?.color ?? '#a98be8',
      classNames: attendanceState ? [attendanceState] : [],
      editable: !recurring,
      extendedProps: { lesson: item, occurrenceDate, teacherName: teacher?.name || teacher?.email || 'Учитель не назначен' },
    };
  })), [lessons, groupMap, teacherMap, selectedGroups, search, now]);

  if (simpleGroupId) return <GroupParentPage groupId={simpleGroupId} studentId={simpleStudentId} studentName={simpleStudentName || 'ученика'} groupName={simpleGroupName} />;
  if (parentToken) return <ParentPage token={parentToken} />;
  if (loading) return <LoadingScreen />;
  if (!firebaseUser || !userProfile) return <LoginPage authError={authError} />;
  const profile = userProfile;
  const canManage = ['owner', 'admin'].includes(profile.role);
  const teacherMode = profile.role === 'teacher';
  const canViewParents = canManage || controllerMode;
  if (!canManage && !teacherMode && !controllerMode) return <main className="access-denied"><h1>Для вашей роли интерфейс пока не настроен</h1><button onClick={logout}>Выйти</button></main>;

  const openNewLesson = (date?: string) => { setEditingLesson(null); setEditingOccurrenceDate(null); setInitialDate(date); setLessonDialog(true); };
  const toggleGroup = (id: string) => setSelectedGroups(current => {
    const next = new Set(current);
    if (!next.size) groups.forEach(group => next.add(group.id));
    next.has(id) ? next.delete(id) : next.add(id);
    if (next.size === groups.length) next.clear();
    return next;
  });
  async function refreshParentViews() { if (canManage) await rebuildParentViewsForSchool(profile.schoolId); }
  function syncParents() {
    if (parentSyncPromise.current) return parentSyncPromise.current;
    setParentSyncing(true);
    setParentSyncError('');
    const synchronization = rebuildParentViewsForSchool(profile.schoolId).then(() => undefined);
    const operation = synchronization.catch(error => {
      setParentSyncError(humanizeFirebaseError(error));
      throw error;
    }).finally(() => {
      parentSyncPromise.current = null;
      setParentSyncing(false);
    });
    parentSyncPromise.current = operation;
    return operation;
  }
  async function saveGroup(input: GroupInput) {
    let groupId: string;
    if (editingGroup) {
      await updateGroup(editingGroup.id, input);
      groupId = editingGroup.id;
    } else {
      groupId = (await createGroup(profile.schoolId, input)).id;
    }
    if (input.kind === 'pair') {
      for (const fullName of input.studentNames) await addStudentManually(fullName, [groupId]);
    }
    void refreshParentViews().catch(error => setDataError(humanizeFirebaseError(error)));
  }
  async function deleteGroup(group: Group) {
    try {
      await removeGroup(group.id);
      await refreshParentViews();
      setSelectedGroups(current => {
        const next = new Set(current);
        next.delete(group.id);
        return next;
      });
    } catch (nextError) {
      setDataError(humanizeFirebaseError(nextError));
      throw nextError;
    }
  }
  async function synchronizeGroupRoster(groupId: string, roster: NonNullable<Lesson['studentRoster']>, savedLessonId: string, membershipDate: string) {
    if (!canManage) return;
    const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru').replaceAll('ё', 'е');
    const groupLessons = lessons.filter(lesson => lesson.groupId === groupId);
    const uniqueRoster = Array.from(new Map(roster.map(student => [normalize(student.fullName), student])).values());
    const knownStudents = [...students];
    const memberStudentIds: string[] = [];
    const joinedAtByStudentId: Record<string, string> = {};
    const enrichedRoster: NonNullable<Lesson['studentRoster']> = [];
    const timestampDate = (value: unknown) => {
      if (!value || typeof (value as { toDate?: unknown }).toDate !== 'function') return undefined;
      return DateTime.fromJSDate((value as { toDate: () => Date }).toDate()).setZone('Asia/Yekaterinburg').toFormat('yyyy-MM-dd');
    };
    const earliest = (values: Array<string | undefined>) => values.filter((value): value is string => Boolean(value)).sort()[0];

    for (const rosterStudent of uniqueRoster) {
      const normalizedName = normalize(rosterStudent.fullName);
      let student = knownStudents.find(item => item.active !== false && (item.id === rosterStudent.id || normalize(item.fullName) === normalizedName));
      const matchingRosterIds = new Set(groupLessons.flatMap(lesson => (lesson.studentRoster ?? [])
        .filter(item => item.id === rosterStudent.id || normalize(item.fullName) === normalizedName)
        .map(item => item.id)));
      matchingRosterIds.add(rosterStudent.id);
      const previousJoinedAt = earliest(groupLessons.flatMap(lesson => (lesson.studentRoster ?? [])
        .filter(item => matchingRosterIds.has(item.id) || normalize(item.fullName) === normalizedName)
        .map(item => item.joinedAt)));
      const firstSavedStatus = earliest(groupLessons.flatMap(lesson => Object.entries(lesson.studentStatusByDate ?? {}).flatMap(([date, statuses]) =>
        Array.from(matchingRosterIds).some(id => Boolean(statuses[id])) ? [date] : [])));
      const wasAlreadyInGroup = Boolean(student?.groupIds?.includes(groupId) || previousJoinedAt || firstSavedStatus);
      const studentCreatedAt = timestampDate(student?.createdAt);
      const legacyJoinedAt = student?.groupIds?.length === 1
        ? earliest([firstSavedStatus, studentCreatedAt])
        : firstSavedStatus ?? studentCreatedAt;
      const joinedAt = rosterStudent.joinedAt
        ?? student?.groupJoinedAt?.[groupId]
        ?? previousJoinedAt
        ?? (wasAlreadyInGroup ? legacyJoinedAt ?? earliest(groupLessons.map(lesson => lesson.date)) : membershipDate)
        ?? membershipDate;
      if (!student) {
        const reference = await createStudent(profile.schoolId, rosterStudent.fullName, [groupId], joinedAt);
        student = { id: reference.id, schoolId: profile.schoolId, fullName: rosterStudent.fullName, groupIds: [groupId], groupJoinedAt: { [groupId]: joinedAt }, active: true } as Student;
        knownStudents.push(student);
      }
      memberStudentIds.push(student.id);
      joinedAtByStudentId[student.id] = joinedAt;
      enrichedRoster.push({ ...rosterStudent, joinedAt });
    }

    await replaceGroupStudentMembership(groupId, knownStudents, memberStudentIds, joinedAtByStudentId);
    await Promise.all([
      updateLesson(savedLessonId, { studentRoster: enrichedRoster }),
      ...groupLessons.filter(lesson => lesson.id !== savedLessonId).map(lesson => updateLesson(lesson.id, { studentRoster: enrichedRoster })),
    ]);
  }
  async function saveLesson(input: LessonInput) {
    if (input.endTime <= input.startTime) throw new Error('Время окончания должно быть позже начала.');
    if (input.recurrenceUntil && input.recurrenceUntil < input.date) throw new Error('Дата окончания повторения не может быть раньше первого занятия.');
    const { students: lessonStudents, parentComment, homeworkAssigned, homework, currentHomework: submittedCurrentHomework, notes, ...lessonFields } = input;
    const statusDate = editingOccurrenceDate ?? input.date;
    const recurring = isRecurringLesson(input);
    const outgoingHomeworkAssigned = homeworkAssigned && Boolean(homework.trim());
    const nextGroupOccurrence = editingLesson
      ? nextGroupLessonOccurrence(lessons, input.groupId, statusDate, editingLesson.id, input.startTime)
      : undefined;
    const nextHomeworkDate = nextGroupOccurrence?.occurrenceDate ?? nextLessonOccurrenceDate(input, statusDate);
    const homeworkTargetDate = nextHomeworkDate ?? statusDate;
    const storedCurrentHomework = editingLesson
      ? homeworkForGroupOccurrence(lessons, input.groupId, statusDate, editingLesson.id)
      : '';
    const publicCurrentHomework = editingLesson && !submittedCurrentHomework.trim() && !storedCurrentHomework.trim()
      ? await getPublicLessonHomework(editingLesson.id, statusDate, (editingLesson.studentRoster ?? []).map(student => student.id)).catch(() => '')
      : '';
    const currentHomework = submittedCurrentHomework.trim()
      || storedCurrentHomework.trim()
      || publicCurrentHomework;
    const studentRoster = lessonStudents.map(student => ({ id: student.id, fullName: student.fullName.trim(), ...(student.joinedAt ? { joinedAt: student.joinedAt } : {}) })).filter(student => student.fullName);
    const dateStatuses = Object.fromEntries(lessonStudents.filter(student => student.fullName.trim()).map(student => [student.id, { attended: student.attended, homeworkDone: student.homeworkAssigned ? student.homeworkDone : false, homeworkAssigned: student.homeworkAssigned }]));
    const studentStatusByDate = { ...(editingLesson?.studentStatusByDate ?? {}), [statusDate]: dateStatuses };
    const attendanceCompletedDates = lessonStudents.some(student => student.fullName.trim())
      ? Array.from(new Set([...(editingLesson?.attendanceCompletedDates ?? []), statusDate])).sort()
      : (editingLesson?.attendanceCompletedDates ?? []);
    const commentsForDate = Object.fromEntries(lessonStudents.filter(student => student.fullName.trim()).map(student => [student.id, student.parentComment.trim()]));
    commentsForDate.__general = parentComment.trim();
    commentsForDate[HOMEWORK_DATE_KEY] = currentHomework;
    const parentCommentByDate = { ...(editingLesson?.parentCommentByDate ?? {}), [statusDate]: commentsForDate };
    if (!editingLesson) {
      const homeworkComments = homeworkTargetDate === statusDate ? commentsForDate : {};
      homeworkComments[HOMEWORK_DATE_KEY] = homework.trim();
      parentCommentByDate[homeworkTargetDate] = homeworkComments;
    }
    const changedComments = Object.entries(commentsForDate).filter(([commentKey]) => commentKey !== HOMEWORK_DATE_KEY);
    const currentHomeworkAssigned = Object.values(dateStatuses).some(status => status.homeworkAssigned === true)
      || (!Object.keys(dateStatuses).length && Boolean(currentHomework));
    const publishCurrentProgress = async (lessonId: string) => {
      if (!changedComments.length) return;
      const writes = Promise.all(changedComments.map(([commentKey, comment]) => {
        const isGeneral = commentKey === '__general';
        return savePublicLessonComment(profile.schoolId, lessonId, statusDate, commentKey, comment, isGeneral ? undefined : dateStatuses[commentKey]?.homeworkDone, isGeneral ? currentHomeworkAssigned : dateStatuses[commentKey]?.homeworkAssigned, currentHomework);
      }));
      await Promise.race([
        writes,
        new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('Firebase слишком долго сохраняет комментарий. Проверьте интернет и попробуйте ещё раз.')), 15000)),
      ]);
    };
    const homeworkRecipientIds = Array.from(new Set([...studentRoster.map(student => student.id), ...(nextGroupOccurrence?.lesson.studentRoster ?? []).map(student => student.id)]));
    const publishNextHomework = (sourceLessonId: string, targetLessonId = sourceLessonId) => Promise.all(['__general', ...homeworkRecipientIds].flatMap(commentKey => [
      savePublicLessonHomework(profile.schoolId, targetLessonId, homeworkTargetDate, commentKey, outgoingHomeworkAssigned, homework),
      savePublicNextLessonHomework(profile.schoolId, sourceLessonId, statusDate, commentKey, nextHomeworkDate, outgoingHomeworkAssigned, homework),
    ]));
    const saveProgress = (lessonId: string) => saveLessonProgress(lessonId, statusDate, {
      notes,
      studentRoster,
      statuses: dateStatuses,
      comments: commentsForDate,
    });
    const saveNextHomework = (sourceLessonId: string) => saveLessonHomework(nextGroupOccurrence?.lesson.id ?? sourceLessonId, homeworkTargetDate, homework);
    const propagateCorrectedStudentNames = async () => {
      if (!canManage || !editingLesson) return;
      const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru').replaceAll('ё', 'е');
      const corrections = studentRoster.flatMap(current => {
        const previous = editingLesson.studentRoster?.find(item => item.id === current.id);
        return previous && normalize(previous.fullName) !== normalize(current.fullName)
          ? [{ rosterId: current.id, previousName: previous.fullName, fullName: current.fullName }]
          : [];
      });
      for (const correction of corrections) {
        await updateScheduledStudentName(profile.schoolId, input.groupId, correction.rosterId, correction.previousName, correction.fullName);
        await Promise.all(lessons.filter(item => item.id !== editingLesson.id).map(item => {
          const roster = item.studentRoster ?? [];
          let changed = false;
          const updatedRoster = roster.map(rosterStudent => {
            if (rosterStudent.id !== correction.rosterId && normalize(rosterStudent.fullName) !== normalize(correction.previousName)) return rosterStudent;
            changed = true;
            return { ...rosterStudent, fullName: correction.fullName };
          });
          return changed ? updateLesson(item.id, { studentRoster: updatedRoster }) : Promise.resolve();
        }));
      }
    };
    if (teacherMode && editingLesson) {
      await saveProgress(editingLesson.id);
      await saveNextHomework(editingLesson.id);
      await publishCurrentProgress(editingLesson.id);
      await publishNextHomework(editingLesson.id, nextGroupOccurrence?.lesson.id);
      return;
    }
    const assignedTeacherId = groups.find(group => group.id === input.groupId)?.teacherId;
    const selectedGroup = groups.find(group => group.id === input.groupId);
    const lessonPayload = {
      ...lessonFields,
      homework: recurring || !outgoingHomeworkAssigned ? '' : homework,
      notes,
      ...(assignedTeacherId ? { teacherId: assignedTeacherId } : {}),
    };
    if (editingLesson) {
      await updateLesson(editingLesson.id, lessonPayload);
      await saveProgress(editingLesson.id);
      await saveNextHomework(editingLesson.id);
      await propagateCorrectedStudentNames();
      await synchronizeGroupRoster(input.groupId, studentRoster, editingLesson.id, statusDate);
      if (editingLesson.groupId !== input.groupId) {
        const previousGroupRoster = lessons
          .filter(lesson => lesson.groupId === editingLesson.groupId && lesson.id !== editingLesson.id)
          .flatMap(lesson => lesson.studentRoster ?? []);
        await synchronizeGroupRoster(editingLesson.groupId, previousGroupRoster, editingLesson.id, statusDate);
      }
      await publishPublicLesson(editingLesson.id, profile.schoolId, { ...editingLesson, ...lessonPayload, studentRoster, parentCommentByDate }, selectedGroup);
      await publishCurrentProgress(editingLesson.id);
      await publishNextHomework(editingLesson.id, nextGroupOccurrence?.lesson.id);
    } else {
      const newLesson = { ...lessonPayload, studentRoster, studentStatusByDate, attendanceCompletedDates, parentCommentByDate };
      const created = await createLesson(profile.schoolId, newLesson);
      await saveNextHomework(created.id);
      await synchronizeGroupRoster(input.groupId, studentRoster, created.id, input.date);
      await publishPublicLesson(created.id, profile.schoolId, newLesson, selectedGroup);
      await publishCurrentProgress(created.id);
      await publishNextHomework(created.id);
    }
    // Group links read the published lesson directly. Updating legacy parent
    // snapshots remains best-effort and must never block saving a new child.
    void refreshParentViews().catch(error => setDataError(humanizeFirebaseError(error)));
  }
  async function addStudentManually(fullName: string, groupIds: string[]) {
    const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru').replaceAll('ё', 'е');
    const cleanName = fullName.trim().replace(/\s+/g, ' ');
    const joinedAt = DateTime.now().setZone('Asia/Yekaterinburg').toFormat('yyyy-MM-dd');
    let student = students.find(item => item.active !== false && normalize(item.fullName) === normalize(cleanName));
    if (student) {
      const newGroupIds = groupIds.filter(groupId => !student!.groupIds.includes(groupId));
      if (newGroupIds.length) {
        await attachStudentToGroups(student, newGroupIds, joinedAt);
        student = {
          ...student,
          groupIds: Array.from(new Set([...student.groupIds, ...newGroupIds])),
          groupJoinedAt: { ...(student.groupJoinedAt ?? {}), ...Object.fromEntries(newGroupIds.map(groupId => [groupId, joinedAt])) },
        };
      }
    } else {
      const reference = await createStudent(profile.schoolId, cleanName, groupIds, joinedAt);
      student = { id: reference.id, schoolId: profile.schoolId, fullName: cleanName, groupIds, groupJoinedAt: Object.fromEntries(groupIds.map(groupId => [groupId, joinedAt])), active: true } as Student;
    }
    const rosterUpdate = Promise.all(lessons.filter(lesson => groupIds.includes(lesson.groupId)).map(lesson => {
      const roster = lesson.studentRoster ?? [];
      const exists = roster.some(item => normalize(item.fullName) === normalize(cleanName));
      const group = groups.find(item => item.id === lesson.groupId);
      const pairIndex = pairStudentNames(group).findIndex(name => normalize(name) === normalize(cleanName));
      const rosterStudentId = group?.kind === 'pair' && pairIndex >= 0 ? `pair_${group.id}_${pairIndex}` : student!.id;
      const membershipJoinedAt = student!.groupJoinedAt?.[lesson.groupId] ?? joinedAt;
      return exists ? Promise.resolve() : updateLesson(lesson.id, { studentRoster: [...roster, { id: rosterStudentId, fullName: cleanName, joinedAt: membershipJoinedAt }] });
    }));
    await rosterUpdate;
    return student;
  }
  async function prepareSimpleGroupLink(fullName: string, groupId: string) {
    const group = groups.find(item => item.id === groupId);
    if (!group) throw new Error('Выбранная группа или пара не найдена.');
    if (!['group', 'pair'].includes(group.kind ?? 'group')) throw new Error('Простая ссылка создаётся только для групповых занятий и пар.');
    const publication = Promise.all(lessons.filter(lesson => lesson.groupId === groupId).map(lesson => publishPublicLesson(lesson.id, profile.schoolId, lesson, group)));
    void publication.catch(error => setDataError(humanizeFirebaseError(error)));
    const student = await addStudentManually(fullName, [groupId]);
    await Promise.race([publication.catch(() => undefined), new Promise(resolve => window.setTimeout(resolve, 6000))]);
    return student.id;
  }
  async function assignTeacher(group: Group, teacherId: string) {
    try {
      await setGroupTeacher(group.id, teacherId);
      await Promise.all(lessons.filter(lesson => lesson.groupId === group.id).map(lesson => setLessonTeacher(lesson.id, teacherId)));
      await refreshParentViews();
    } catch (error) {
      setDataError(humanizeFirebaseError(error));
    }
  }
  async function assignSubstitute(group: Group, substituteTeacherId: string, dateFrom: string, dateTo: string) {
    if (dateTo < dateFrom) throw new Error('Дата окончания замены не может быть раньше даты начала.');
    try {
      let assignedCount = 0;
      const groupLessons = lessons.filter(item => item.groupId === group.id);
      const assignedSlots = new Set<string>();
      const slotKey = (date: string, lesson: Lesson) => `${date}|${lesson.startTime}|${lesson.endTime}`;

      // A previously substituted occurrence is stored as a separate one-off
      // lesson. It is visible in the calendar and must remain selectable for
      // another replacement instead of being reported as a missing lesson.
      for (const replacementLesson of groupLessons.filter(item => Boolean(item.substitutionDate))) {
        const date = replacementLesson.substitutionDate ?? replacementLesson.date;
        if (date < dateFrom || date > dateTo) continue;
        const originalTeacherId = replacementLesson.substituteForTeacherId ?? group.teacherId ?? replacementLesson.teacherId ?? '';
        const replacement = {
          teacherId: substituteTeacherId,
          substituteForTeacherId: originalTeacherId,
          authorizedTeacherIds: originalTeacherId && originalTeacherId !== substituteTeacherId ? [originalTeacherId] : [],
        };
        await updateLesson(replacementLesson.id, replacement);
        await publishPublicLesson(replacementLesson.id, profile.schoolId, { ...replacementLesson, ...replacement }, group);
        assignedSlots.add(slotKey(date, replacementLesson));
        assignedCount += 1;
      }

      for (const source of groupLessons.filter(item => !item.substitutionDate)) {
        const dates = expandLessonOccurrences(source)
          .map(item => item.occurrenceDate)
          .filter(date => date >= dateFrom && date <= dateTo)
          .filter(date => !assignedSlots.has(slotKey(date, source)));
        if (!dates.length) continue;
        if (source.recurrenceWeekdays?.length && source.recurrenceUntil) {
          for (const date of dates) {
            const statusForDate = source.studentStatusByDate?.[date];
            const originalTeacherIds = Array.from(new Set([...(source.authorizedTeacherIds ?? []), source.teacherId].filter((id): id is string => Boolean(id) && id !== substituteTeacherId)));
            const cloneInput = Object.fromEntries(Object.entries({
              groupId: source.groupId, teacherId: substituteTeacherId, substituteForTeacherId: source.teacherId ?? '', substitutionDate: date,
              authorizedTeacherIds: originalTeacherIds,
              date, startTime: source.startTime, endTime: source.endTime, course: source.course ?? '', unit: source.unit ?? '', lesson: source.lesson ?? '', topic: source.topic ?? '',
              homework: homeworkForOccurrence(source, date), notes: source.notes ?? '', room: source.room ?? '', minAge: source.minAge, maxAge: source.maxAge,
              billingType: source.billingType ?? 'subscription', recurrenceWeekdays: [], recurrenceUntil: '', excludedDates: [], studentRoster: source.studentRoster ?? [],
              studentStatusByDate: statusForDate ? { [date]: statusForDate } : {},
              parentCommentByDate: source.parentCommentByDate?.[date] ? { [date]: source.parentCommentByDate[date] } : {},
            }).filter(([, value]) => value !== undefined)) as unknown as Omit<Lesson, 'id' | 'schoolId' | 'createdAt' | 'updatedAt'>;
            const created = await createLesson(profile.schoolId, cloneInput);
            await publishPublicLesson(created.id, profile.schoolId, cloneInput, group);
            const occurrenceHomework = homeworkForOccurrence(source, date);
            const occurrenceComments = source.parentCommentByDate?.[date] ?? {};
            const occurrenceStatuses = source.studentStatusByDate?.[date] ?? {};
            const generalHomeworkAssigned = Object.values(occurrenceStatuses).some(status => status.homeworkAssigned === true)
              || (!Object.keys(occurrenceStatuses).length && Boolean(occurrenceHomework));
            await Promise.all(Object.entries(occurrenceComments).filter(([commentKey]) => commentKey !== HOMEWORK_DATE_KEY).map(([commentKey, comment]) => {
              const isGeneral = commentKey === '__general';
              return savePublicLessonComment(profile.schoolId, created.id, date, commentKey, comment, isGeneral ? undefined : occurrenceStatuses[commentKey]?.homeworkDone, isGeneral ? generalHomeworkAssigned : occurrenceStatuses[commentKey]?.homeworkAssigned, occurrenceHomework);
            }));
            assignedCount += 1;
          }
          const excludedDates = Array.from(new Set([...(source.excludedDates ?? []), ...dates])).sort();
          await updateLesson(source.id, { excludedDates });
          await publishPublicLesson(source.id, profile.schoolId, { ...source, excludedDates }, group);
        } else {
          const originalTeacherIds = Array.from(new Set([...(source.authorizedTeacherIds ?? []), source.teacherId].filter((id): id is string => Boolean(id) && id !== substituteTeacherId)));
          const replacement = {
            teacherId: substituteTeacherId,
            substituteForTeacherId: source.teacherId ?? group.teacherId ?? '',
            substitutionDate: source.date,
            authorizedTeacherIds: originalTeacherIds,
          };
          await updateLesson(source.id, replacement);
          await publishPublicLesson(source.id, profile.schoolId, { ...source, ...replacement }, group);
          assignedCount += 1;
        }
      }
      if (assignedCount) {
        await updateGroup(group.id, { authorizedTeacherIds: Array.from(new Set([...(group.authorizedTeacherIds ?? []), substituteTeacherId])) });
      }
      await refreshParentViews();
      return assignedCount;
    } catch (error) {
      setDataError(humanizeFirebaseError(error));
      throw error;
    }
  }
  async function deleteLesson(scope: 'occurrence' | 'series') {
    if (!editingLesson) return;
    if (scope === 'occurrence' && editingOccurrenceDate && editingLesson.recurrenceWeekdays?.length) {
      const excludedDates = Array.from(new Set([...(editingLesson.excludedDates ?? []), editingOccurrenceDate])).sort();
      await updateLesson(editingLesson.id, { excludedDates });
      await publishPublicLesson(editingLesson.id, profile.schoolId, { ...editingLesson, excludedDates }, groups.find(group => group.id === editingLesson.groupId));
      await refreshParentViews();
      return;
    }
    await removeLesson(editingLesson.id);
    await removePublicLesson(editingLesson.id);
    await refreshParentViews();
  }
  async function moveLesson(info: EventDropArg) {
    const start = info.event.start; const end = info.event.end;
    if (!start || !end) return info.revert();
    try { const patch = { date: DateTime.fromJSDate(start).toFormat('yyyy-MM-dd'), startTime: DateTime.fromJSDate(start).toFormat('HH:mm'), endTime: DateTime.fromJSDate(end).toFormat('HH:mm') }; const lesson = info.event.extendedProps.lesson as Lesson; await updateLesson(info.event.id, patch); await publishPublicLesson(info.event.id, profile.schoolId, { ...lesson, ...patch }, groups.find(group => group.id === lesson.groupId)); await refreshParentViews(); }
    catch { info.revert(); setDataError('Не удалось перенести занятие.'); }
  }
  async function resizeLesson(info: { event: EventDropArg['event']; revert: () => void }) {
    if (!info.event.end) return info.revert();
    try { const patch = { endTime: DateTime.fromJSDate(info.event.end).toFormat('HH:mm') }; const lesson = info.event.extendedProps.lesson as Lesson; await updateLesson(info.event.id, patch); await publishPublicLesson(info.event.id, profile.schoolId, { ...lesson, ...patch }, groups.find(group => group.id === lesson.groupId)); await refreshParentViews(); }
    catch { info.revert(); setDataError('Не удалось изменить длительность.'); }
  }
  const openedLessonGroup = editingLesson ? groupMap.get(editingLesson.groupId) : undefined;
  const openedLessonTeacher = editingLesson ? teacherMap.get(editingLesson.teacherId ?? openedLessonGroup?.teacherId ?? '') : undefined;

  return <div className="app-shell">
    <Sidebar profile={userProfile} groups={groups} selected={selectedGroups} onToggle={toggleGroup} onAddGroup={() => { setEditingGroup(null); setGroupDialog(true); }} onEditGroup={group => { setEditingGroup(group); setGroupDialog(true); }} onDeleteGroup={deleteGroup} activeView={activeView} onNavigate={setActiveView} canManage={canManage} canViewParents={canViewParents} onManageTeachers={() => setTeacherDialog(true)} onManageParents={() => setParentDialog(true)} onExportGroups={() => setExportDialog(true)} onLogout={logout} />
    <main className="workspace">
      {activeView === 'payments' ? <PaymentsPage profile={profile} groups={groups} lessons={lessons} onError={setDataError} /> : activeView === 'reports' ? <ParentReportsPage profile={profile} currentUserId={firebaseUser.uid} groups={groups} lessons={lessons} students={students} teachers={teachers} reports={parentReports} onSave={saveParentReport} onPublish={publishParentReport} onUnpublish={unpublishParentReport} onError={message => setDataError(message)} /> : <>
      <header className="topbar">
        <div><p className="eyebrow">КАЛЕНДАРЬ ШКОЛЫ</p><h1>Расписание</h1></div>
        {controllerMode && <span className="controller-badge">Контроль · только просмотр</span>}
        <div className="clocks"><Clock3 size={18} /><div><span>Пермь {now.setZone('Asia/Yekaterinburg').toFormat('HH:mm')}</span><small>Москва {now.setZone('Europe/Moscow').toFormat('HH:mm')}</small></div><button onClick={() => setZone(zone === 'Asia/Yekaterinburg' ? 'Europe/Moscow' : 'Asia/Yekaterinburg')} title="Сменить часовой пояс"><ChevronLeft size={15} /><ChevronRight size={15} /></button></div>
        <label className="search-box"><Search size={18} /><input placeholder="Поиск занятий" value={search} onChange={e => setSearch(e.target.value)} /></label>
        {controllerMode && <button className="primary-button" onClick={() => setParentDialog(true)}><Link2 size={18} />Родительские ссылки</button>}
        {canManage && <button className="primary-button" onClick={() => openNewLesson()}><Plus size={18} />Новое занятие</button>}
      </header>
      {dataError && <div className="data-error" role="alert">{dataError}<button onClick={() => setDataError(null)}>×</button></div>}
      <section className="calendar-card">
        <div className="zone-caption">Расписание показано: {zone === 'Asia/Yekaterinburg' ? 'Пермь' : 'Москва'}</div>
        <div className="attendance-legend"><span className="complete">Посещаемость заполнена</span><span className="missing">Нужно заполнить</span></div>
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView={localStorage.getItem('calendar-view') || 'dayGridMonth'}
          locale="ru" firstDay={1} height="100%" timeZone={zone}
          headerToolbar={{ left: 'prev,next today', center: 'title', right: 'timeGridDay,timeGridWeek,dayGridMonth' }}
          buttonText={{ today: 'Сегодня', day: 'День', week: 'Неделя', month: 'Месяц' }}
          events={events} editable={canManage} selectable={canManage} nowIndicator dayMaxEvents
          eventContent={arg => <div className="calendar-event-content">
            {showTeacherInCalendar && <strong className="calendar-event-teacher">{arg.event.extendedProps.teacherName}</strong>}
            <span className="calendar-event-main">{arg.timeText && <b>{arg.timeText}</b>}{arg.event.title}</span>
          </div>}
          slotMinTime="07:00:00" slotMaxTime="23:00:00" slotDuration="00:15:00"
          datesSet={arg => localStorage.setItem('calendar-view', arg.view.type)}
          dateClick={(arg: DateClickArg) => { if (canManage) openNewLesson(arg.dateStr.slice(0, 10)); }}
          eventClick={(arg: EventClickArg) => {
            arg.el.closest('.fc-more-popover')?.querySelector<HTMLElement>('.fc-popover-close')?.click();
            setEditingLesson(arg.event.extendedProps.lesson as Lesson);
            setEditingOccurrenceDate(arg.event.extendedProps.occurrenceDate as string);
            setLessonDialog(true);
          }}
          eventDrop={moveLesson}
          eventResize={resizeLesson}
        />
      </section>
      </>}
      {dataError && activeView !== 'calendar' && <div className="data-error floating-error" role="alert">{dataError}<button onClick={() => setDataError(null)}>×</button></div>}
    </main>
    {groupDialog && canManage && <GroupDialog group={editingGroup} onClose={() => { setGroupDialog(false); setEditingGroup(null); }} onSave={saveGroup} />}
    {teacherDialog && canManage && <TeacherAssignmentsDialog groups={groups} teachers={teachers} onAssign={assignTeacher} onSubstitute={assignSubstitute} onClose={() => setTeacherDialog(false)} />}
    {parentDialog && canViewParents && <ParentAccessDialog students={students} groups={groups} lessons={lessons} access={parentAccess} syncing={parentSyncing} syncError={parentSyncError} readOnly={controllerMode} onCreateStudent={addStudentManually} onCreateSimpleLink={prepareSimpleGroupLink}
      onCreateIndividualLink={groupId => ensureIndividualParentLink(profile.schoolId, groupId)}
      onRename={renameParentStudent} onPrepare={rebuildParentView} onDisable={disableParentLink} onRebuild={syncParents} onClose={() => setParentDialog(false)} />}
    {exportDialog && canManage && <GroupsExportDialog groups={groups} lessons={lessons} students={students} access={parentAccess} teachers={teachers} syncing={parentSyncing} onClose={() => setExportDialog(false)} />}
    {lessonDialog && <LessonDialog groups={groups} allLessons={lessons} lesson={editingLesson} occurrenceDate={editingOccurrenceDate} initialDate={initialDate} teacherMode={teacherMode} readOnly={controllerMode} teacherName={openedLessonTeacher?.name || openedLessonTeacher?.email} onClose={() => setLessonDialog(false)} onSave={saveLesson} onDelete={canManage && editingLesson ? deleteLesson : undefined} />}
  </div>;
}
