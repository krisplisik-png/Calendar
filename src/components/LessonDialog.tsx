import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { DateTime } from 'luxon';
import type { Group, GroupKind, Lesson } from '../types';
import { getPublicLessonHomework } from '../data/firestore';
import { HOMEWORK_DATE_KEY, homeworkCanBeGraded, homeworkForGroupOccurrence, homeworkForOccurrence, nextGroupLessonOccurrence, nextLessonOccurrenceDate } from '../domain/lessonProgress';
import { pairStudentNames } from '../domain/groupStudents';

export interface StudentStatusInput {
  id: string;
  fullName: string;
  joinedAt?: string;
  attended: boolean;
  homeworkDone: boolean;
  homeworkAssigned: boolean;
  parentComment: string;
}

export interface LessonInput {
  groupId: string; date: string; startTime: string; endTime: string;
  minAge?: number; maxAge?: number;
  course: string; unit: string; lesson: string; topic: string; homework: string; currentHomework: string; notes: string;
  room: '' | '1' | '2';
  parentComment: string;
  homeworkAssigned: boolean;
  recurrenceWeekdays: number[]; recurrenceUntil: string; excludedDates: string[];
  students: StudentStatusInput[];
  billingType: 'subscription' | 'single';
}

const empty = (): LessonInput => ({ groupId: '', date: new Date().toISOString().slice(0, 10), startTime: '10:00', endTime: '11:00', course: '', unit: '', lesson: '', topic: '', homework: '', currentHomework: '', notes: '', room: '', parentComment: '', homeworkAssigned: false, recurrenceWeekdays: [], recurrenceUntil: '', excludedDates: [], students: [], billingType: 'single' });

export function LessonDialog({ groups, allLessons = [], lesson, occurrenceDate, initialDate, teacherMode = false, readOnly = false, teacherName = '', onClose, onSave, onDelete }: {
  groups: Group[]; lesson: Lesson | null; occurrenceDate?: string | null; initialDate?: string; onClose: () => void;
  allLessons?: Lesson[];
  teacherMode?: boolean;
  readOnly?: boolean;
  teacherName?: string;
  onSave: (value: LessonInput) => Promise<void>;
  onDelete?: (scope: 'occurrence' | 'series') => Promise<void>;
}) {
  const [value, setValue] = useState<LessonInput>(empty());
  const [selectedKind, setSelectedKind] = useState<GroupKind>('individual');
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [repeats, setRepeats] = useState(false);
  const [currentHomework, setCurrentHomework] = useState('');
  useEffect(() => {
    let active = true;
    const existingGroup = lesson ? groups.find(group => group.id === lesson.groupId) : undefined;
    const initialKind = existingGroup?.kind ?? (lesson ? 'group' : 'individual');
    setSelectedKind(initialKind);
    const statusDate = occurrenceDate ?? lesson?.date ?? initialDate ?? empty().date;
    const statuses = lesson?.studentStatusByDate?.[statusDate] ?? {};
    const comments = lesson?.parentCommentByDate?.[statusDate] ?? {};
    const availableLessons = lesson && allLessons.length ? allLessons : lesson ? [lesson] : [];
    const dateHomework = lesson ? homeworkForGroupOccurrence(availableLessons, lesson.groupId, statusDate, lesson.id) : '';
    const nextGroupOccurrence = lesson ? nextGroupLessonOccurrence(availableLessons, lesson.groupId, statusDate, lesson.id, lesson.startTime) : undefined;
    const nextHomeworkDate = nextGroupOccurrence?.occurrenceDate ?? (lesson ? nextLessonOccurrenceDate(lesson, statusDate) : undefined);
    const nextHomework = lesson && nextHomeworkDate
      ? homeworkForGroupOccurrence(availableLessons, lesson.groupId, nextHomeworkDate, nextGroupOccurrence?.lesson.id ?? lesson.id)
      : dateHomework;
    const nextHomeworkAssigned = Boolean(nextHomework.trim());
    setCurrentHomework(dateHomework);
    const savedStatusEntries = Object.values(statuses);
    const savedCommentEntries = Object.entries(comments).filter(([key]) => !['__general', HOMEWORK_DATE_KEY].includes(key)).map(([, comment]) => comment);
    const initialRoster: NonNullable<Lesson['studentRoster']> = lesson?.studentRoster?.length
      ? lesson.studentRoster
      : initialKind === 'pair' && existingGroup
        ? pairStudentNames(existingGroup).map((fullName, index) => ({ id: `pair_${existingGroup.id}_${index}`, fullName }))
        : [];
    const rosterStudents = initialRoster.map((student, index) => {
      // Older group lessons could receive new roster IDs during synchronization.
      // Fall back to the matching row position once, then the next save migrates
      // the status to the current stable roster ID.
      const savedStatus = statuses[student.id] ?? savedStatusEntries[index];
      return {
        id: student.id,
        fullName: student.fullName,
        joinedAt: student.joinedAt,
        attended: savedStatus?.attended ?? false,
        homeworkDone: savedStatus?.homeworkDone ?? false,
        homeworkAssigned: homeworkCanBeGraded(dateHomework, savedStatus),
        parentComment: comments[student.id] ?? savedCommentEntries[index] ?? '',
      };
    });
    const formStudents = initialKind === 'individual' && existingGroup
      ? (() => {
          const stableId = `individual_${existingGroup.id}`;
          const previousStudent = rosterStudents[0];
          const savedStatus = statuses[stableId]
            ?? (previousStudent ? statuses[previousStudent.id] : undefined)
            ?? Object.values(statuses)[0];
          return [{
            id: stableId,
            fullName: existingGroup.name,
            joinedAt: previousStudent?.joinedAt ?? lesson?.date,
            attended: savedStatus?.attended ?? false,
            homeworkDone: savedStatus?.homeworkDone ?? false,
            homeworkAssigned: homeworkCanBeGraded(dateHomework, savedStatus),
            parentComment: comments[stableId] ?? (previousStudent ? comments[previousStudent.id] : '') ?? '',
          }];
        })()
      : rosterStudents;
    setValue(lesson ? {
      groupId: lesson.groupId, date: lesson.date, startTime: lesson.startTime, endTime: lesson.endTime, minAge: lesson.minAge, maxAge: lesson.maxAge,
      course: lesson.course ?? '', unit: lesson.unit ?? '', lesson: lesson.lesson ?? '', topic: lesson.topic ?? '', homework: nextHomework, currentHomework: dateHomework, notes: lesson.notes ?? '', room: lesson.room ?? '', parentComment: lesson.parentCommentByDate?.[statusDate]?.__general ?? '', homeworkAssigned: nextHomeworkAssigned,
      recurrenceWeekdays: lesson.recurrenceWeekdays ?? [], recurrenceUntil: lesson.recurrenceUntil ?? '', excludedDates: lesson.excludedDates ?? [],
      students: formStudents,
      billingType: lesson.billingType ?? (lesson.recurrenceWeekdays?.length ? 'subscription' : 'single'),
    } : { ...empty(), groupId: '', date: initialDate ?? empty().date });
    setRepeats(Boolean(lesson?.recurrenceWeekdays?.length && lesson.recurrenceUntil));
    if (lesson && !dateHomework.trim()) {
      void getPublicLessonHomework(lesson.id, statusDate, (lesson.studentRoster ?? []).map(student => student.id)).then(recoveredHomework => {
        if (!active || !recoveredHomework) return;
        setCurrentHomework(recoveredHomework);
        setValue(current => ({
          ...current,
          currentHomework: recoveredHomework,
          students: current.students.map(student => ({ ...student, homeworkAssigned: true })),
        }));
      }).catch(() => undefined);
    }
    return () => { active = false; };
  }, [lesson, groups, allLessons, initialDate, occurrenceDate]);
  const availableParticipants = groups.filter(group => (group.kind ?? 'group') === selectedKind);
  const kindLabels: Array<{ kind: GroupKind; label: string }> = [
    { kind: 'individual', label: 'Индивидуал' },
    { kind: 'pair', label: 'Пара' },
    { kind: 'group', label: 'Группа' },
  ];
  function selectKind(kind: GroupKind) {
    setSelectedKind(kind);
    setValue(current => ({ ...current, groupId: '', students: kind === 'group' ? current.students : kind === 'pair' ? current.students.slice(0, 2) : [] }));
  }
  function selectParticipant(groupId: string) {
    const participant = groups.find(group => group.id === groupId);
    setValue(current => ({
      ...current,
      groupId,
      students: selectedKind === 'individual' && participant
        ? [{ id: `individual_${participant.id}`, fullName: participant.name, joinedAt: current.date, attended: false, homeworkDone: false, homeworkAssigned: false, parentComment: '' }]
        : selectedKind === 'pair' && participant
          ? pairStudentNames(participant).map((fullName, index) => ({ id: `pair_${participant.id}_${index}`, fullName, joinedAt: current.date, attended: false, homeworkDone: false, homeworkAssigned: false, parentComment: '' }))
          : selectedKind === 'group' ? current.students : [],
    }));
  }
  function addStudent() {
    setValue(current => selectedKind === 'pair' && current.students.length >= 2 ? current : ({ ...current, students: [...current.students, { id: crypto.randomUUID(), fullName: '', joinedAt: occurrenceDate ?? current.date, attended: false, homeworkDone: false, homeworkAssigned: false, parentComment: '' }] }));
  }
  function updateStudent(id: string, patch: Partial<StudentStatusInput>) {
    setValue(current => ({ ...current, students: current.students.map(student => student.id === id ? { ...student, ...patch } : student) }));
  }
  function setHomeworkResult(id: string, homeworkDone: boolean) {
    setValue(current => ({ ...current, students: current.students.map(student => student.id === id ? { ...student, homeworkAssigned: true, homeworkDone } : student) }));
  }
  function setHomeworkNotAssigned(notAssigned: boolean) {
    setValue(current => ({ ...current, homeworkAssigned: !notAssigned, homework: notAssigned ? '' : current.homework }));
  }
  function removeStudent(id: string) {
    setValue(current => ({ ...current, students: current.students.filter(student => student.id !== id) }));
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (readOnly) return;
    setSaveError('');
    if (repeats && (!value.recurrenceWeekdays.length || !value.recurrenceUntil)) {
      setSaveError('Выберите дни недели и дату окончания повторений.');
      return;
    }
    if (selectedKind === 'group' && (!value.minAge || !value.maxAge || value.minAge > value.maxAge)) {
      setSaveError('Проверьте возраст: заполните оба поля, а возраст «от» должен быть не больше возраста «до».');
      return;
    }
    if (selectedKind === 'pair' && value.students.filter(student => student.fullName.trim()).length !== 2) {
      setSaveError('Для пары укажите фамилию и имя каждого из двух учеников.');
      return;
    }
    if (value.homeworkAssigned && !value.homework.trim()) {
      setSaveError('Напишите домашнее задание или отметьте «Не задавал(а)».');
      return;
    }
    setBusy(true);
    try {
      await onSave(repeats ? value : { ...value, recurrenceWeekdays: [], recurrenceUntil: '', excludedDates: [] });
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setSaveError(message.includes('permission-denied') || message.includes('Missing or insufficient permissions')
        ? 'Firebase отклонил сохранение: не хватает прав доступа. Обновите страницу и войдите снова.'
        : `Не удалось сохранить занятие: ${message}`);
    } finally { setBusy(false); }
  }
  async function remove(scope: 'occurrence' | 'series') { if (!onDelete) return; setBusy(true); try { await onDelete(scope); onClose(); } finally { setBusy(false); } }
  function toggleWeekday(day: number) {
    setValue(current => ({ ...current, recurrenceWeekdays: current.recurrenceWeekdays.includes(day) ? current.recurrenceWeekdays.filter(item => item !== day) : [...current.recurrenceWeekdays, day].sort() }));
  }
  const selectedRecurringOccurrence = Boolean(repeats && occurrenceDate && occurrenceDate !== value.date);
  const displayedDate = selectedRecurringOccurrence ? occurrenceDate! : value.date;
  const nextGroupOccurrence = lesson ? nextGroupLessonOccurrence(allLessons.length ? allLessons : [lesson], value.groupId, displayedDate, lesson.id, value.startTime) : undefined;
  const nextHomeworkDate = nextGroupOccurrence?.occurrenceDate ?? (repeats ? nextLessonOccurrenceDate(value, displayedDate) : undefined);
  const nextHomeworkDateLabel = nextHomeworkDate
    ? DateTime.fromISO(nextHomeworkDate).setLocale('ru').toFormat('d LLLL')
    : '';
  const scheduleLocked = teacherMode || readOnly;
  return <div className="dialog-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <form className="dialog lesson-dialog" onSubmit={submit}>
      <header><div><p className="eyebrow">РАСПИСАНИЕ</p><h2>{readOnly ? 'Просмотр занятия' : lesson ? 'Редактировать занятие' : 'Новое занятие'}</h2></div><button type="button" onClick={onClose}><X /></button></header>
      {lesson && !teacherMode && !readOnly && <div className="lesson-teacher-summary"><span>Преподаватель</span><strong>{teacherName || 'Не назначен'}</strong></div>}
      {teacherMode && <div className="teacher-mode-note">Режим учителя: можно отметить посещение и домашнюю работу, а также написать домашнее задание.</div>}
      {readOnly && <div className="teacher-mode-note"><strong>Только просмотр.</strong> Преподаватель: {teacherName || 'не назначен'}. Изменить или удалить данные нельзя.</div>}
      <fieldset className="lesson-kind-options">
        <legend>Формат занятия</legend>
        {kindLabels.map(option => <label className={selectedKind === option.kind ? 'kind-option selected' : 'kind-option'} key={option.kind}>
          <input type="radio" name="lesson-kind" value={option.kind} checked={selectedKind === option.kind} onChange={() => selectKind(option.kind)} disabled={scheduleLocked} />
          <span>{option.label}</span>
        </label>)}
      </fieldset>
      <label>{selectedKind === 'individual' ? 'Ученик' : selectedKind === 'pair' ? 'Пара' : 'Группа'}<select value={value.groupId} onChange={e => selectParticipant(e.target.value)} required disabled={scheduleLocked}><option value="">{availableParticipants.length ? 'Выберите из списка' : `Сначала добавьте: ${selectedKind === 'individual' ? 'индивидуального ученика' : selectedKind === 'pair' ? 'пару' : 'группу'}`}</option>{availableParticipants.map(participant => <option value={participant.id} key={participant.id}>{participant.name}</option>)}</select></label>
      {selectedKind === 'group' && <div className="form-grid"><label>Возраст от<input type="number" min="3" max="18" value={value.minAge ?? ''} onChange={e => setValue({ ...value, minAge: e.target.value ? Number(e.target.value) : undefined })} required disabled={scheduleLocked} placeholder="Например, 7" /></label><label>Возраст до<input type="number" min="3" max="18" value={value.maxAge ?? ''} onChange={e => setValue({ ...value, maxAge: e.target.value ? Number(e.target.value) : undefined })} required disabled={scheduleLocked} placeholder="Например, 9" /></label></div>}
      <div className="form-grid three"><label>{selectedRecurringOccurrence ? 'Дата выбранного занятия' : 'Дата'}<input type="date" value={displayedDate} onChange={e => setValue({ ...value, date: e.target.value })} required disabled={scheduleLocked || selectedRecurringOccurrence} /></label><label>Начало<input type="time" value={value.startTime} onChange={e => setValue({ ...value, startTime: e.target.value })} required disabled={scheduleLocked} /></label><label>Конец<input type="time" value={value.endTime} onChange={e => setValue({ ...value, endTime: e.target.value })} required disabled={scheduleLocked} /></label></div>
      <label>Кабинет<select value={value.room} onChange={e => setValue({ ...value, room: e.target.value as LessonInput['room'] })} disabled={scheduleLocked}><option value="">Не указан</option><option value="1">Кабинет 1</option><option value="2">Кабинет 2</option></select></label>
      <fieldset className="billing-type"><legend>Как считать оплату</legend><label className={value.billingType === 'subscription' ? 'selected' : ''}><input type="radio" name="billing-type" checked={value.billingType === 'subscription'} onChange={() => setValue({ ...value, billingType: 'subscription' })} disabled={scheduleLocked} />Цена по абонементу</label><label className={value.billingType === 'single' ? 'selected' : ''}><input type="radio" name="billing-type" checked={value.billingType === 'single'} onChange={() => setValue({ ...value, billingType: 'single' })} disabled={scheduleLocked} />Цена разового урока</label><small className="billing-help">Каждое занятие автоматически попадёт в оплату выбранного месяца. Для разового урока конкретному ученику выберите формат «Индивидуал», ученика и «Цена разового урока».</small></fieldset>
      <div className="form-grid"><label>Курс<input value={value.course} onChange={e => setValue({ ...value, course: e.target.value })} disabled={scheduleLocked} /></label><label>Тема<input value={value.topic} onChange={e => setValue({ ...value, topic: e.target.value })} disabled={scheduleLocked} /></label></div>
      <div className="form-grid"><label>Юнит<input value={value.unit} onChange={e => setValue({ ...value, unit: e.target.value })} disabled={scheduleLocked} /></label><label>Урок<input value={value.lesson} onChange={e => setValue({ ...value, lesson: e.target.value })} disabled={scheduleLocked} /></label></div>
      {(selectedKind === 'group' || selectedKind === 'pair') && <section className="student-journal">
        <div className="student-journal-header"><div><span className="field-caption">{selectedKind === 'pair' ? 'Ученики пары' : 'Ученики группы'}</span><small>Посещение и домашняя работа на {occurrenceDate ?? value.date}</small></div>{!readOnly && (selectedKind === 'group' || value.students.length < 2) && <button type="button" className="ghost-button" onClick={addStudent}><Plus size={15} />Добавить ФИ</button>}</div>
        {value.students.length ? <div className="student-list">
          <div className="student-list-head"><span>Фамилия и имя</span><span>Посещение</span><span>Д/з</span><span>Комментарий родителю</span><span /></div>
          {value.students.map(student => <div className="student-row" key={student.id}>
            <input aria-label="Фамилия и имя ученика" placeholder="Фамилия и имя" value={student.fullName} onChange={e => updateStudent(student.id, { fullName: e.target.value })} required disabled={readOnly} />
            <div className="status-choice" aria-label="Посещение">
              <button type="button" className={student.attended ? 'status-option positive selected' : 'status-option'} onClick={() => updateStudent(student.id, { attended: true })} disabled={readOnly}>Был</button>
              <button type="button" className={!student.attended ? 'status-option negative selected' : 'status-option'} onClick={() => updateStudent(student.id, { attended: false })} disabled={readOnly}>Не был</button>
            </div>
            <div className="status-choice" aria-label={`Домашняя работа ${student.fullName}`}>
              <button type="button" className={student.homeworkAssigned && student.homeworkDone ? 'status-option positive selected' : 'status-option'} onClick={() => setHomeworkResult(student.id, true)} disabled={readOnly}>Есть</button>
              <button type="button" className={student.homeworkAssigned && !student.homeworkDone ? 'status-option negative selected' : 'status-option'} onClick={() => setHomeworkResult(student.id, false)} disabled={readOnly}>Нет</button>
            </div>
            <input className="parent-comment-input" aria-label={`Комментарий родителю ${student.fullName}`} placeholder="Похвала или замечание" value={student.parentComment} onChange={e => updateStudent(student.id, { parentComment: e.target.value })} disabled={readOnly} />
            {!readOnly && <button type="button" className="remove-student" onClick={() => removeStudent(student.id)} aria-label="Удалить ученика из списка"><Trash2 size={15} /></button>}
          </div>)}
        </div> : <p className="journal-empty">Добавьте ФИ учеников, чтобы отмечать посещение и домашнюю работу.</p>}
      </section>}
      {selectedKind === 'individual' && value.students[0] && <section className="student-journal individual-attendance"><div className="student-journal-header"><div><span className="field-caption">Посещение и Д/з</span><small>Отметка на {occurrenceDate ?? value.date}</small></div></div><div className="individual-attendance-row"><strong>{value.students[0].fullName}</strong><div className="status-choice" aria-label="Посещение"><button type="button" className={value.students[0].attended ? 'status-option positive selected' : 'status-option'} onClick={() => updateStudent(value.students[0].id, { attended: true })} disabled={readOnly}>Был</button><button type="button" className={!value.students[0].attended ? 'status-option negative selected' : 'status-option'} onClick={() => updateStudent(value.students[0].id, { attended: false })} disabled={readOnly}>Не был</button></div><div className="status-choice" aria-label="Домашняя работа"><button type="button" className={value.students[0].homeworkAssigned && value.students[0].homeworkDone ? 'status-option positive selected' : 'status-option'} onClick={() => setHomeworkResult(value.students[0].id, true)} disabled={readOnly}>Есть</button><button type="button" className={value.students[0].homeworkAssigned && !value.students[0].homeworkDone ? 'status-option negative selected' : 'status-option'} onClick={() => setHomeworkResult(value.students[0].id, false)} disabled={readOnly}>Нет</button></div></div></section>}
      <section className="recurrence-section">
        <label className="repeat-toggle"><input type="checkbox" checked={repeats} onChange={e => { setRepeats(e.target.checked); if (e.target.checked) setValue(current => ({ ...current, billingType: 'subscription' })); }} disabled={scheduleLocked} /><span>Повторять занятие</span></label>
        {repeats && <div className="recurrence-fields">
          <span className="field-caption">Дни недели</span>
          <div className="weekday-picker">{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((label, index) => <button type="button" className={value.recurrenceWeekdays.includes(index + 1) ? 'selected' : ''} onClick={() => toggleWeekday(index + 1)} disabled={scheduleLocked} key={label}>{label}</button>)}</div>
          {!value.recurrenceWeekdays.length && <small className="validation-hint">Выберите хотя бы один день</small>}
          <label>Повторять до<input type="date" min={value.date} value={value.recurrenceUntil} onChange={e => setValue({ ...value, recurrenceUntil: e.target.value })} required={repeats} disabled={scheduleLocked} /></label>
          <small className="calculation-note">Календарь сам посчитает все выбранные дни каждого месяца. Например, понедельник и четверг будут посчитаны по их фактическому количеству в месяце.</small>
        </div>}
      </section>
      {currentHomework && <div className="teacher-mode-note"><strong>Домашнее к выбранному занятию:</strong> {currentHomework}</div>}
      <section className="homework-editor"><label>{nextHomeworkDate ? `Домашнее задание на следующее занятие — ${nextHomeworkDateLabel}` : 'Домашнее задание'}<textarea value={value.homework} onChange={e => setValue({ ...value, homework: e.target.value, homeworkAssigned: Boolean(e.target.value.trim()) })} placeholder="Напишите домашнюю работу" disabled={readOnly} /></label><label className="homework-not-assigned"><input type="checkbox" checked={!value.homeworkAssigned} onChange={e => setHomeworkNotAssigned(e.target.checked)} disabled={readOnly} /><span><strong>Не задавал(а)</strong><small>{nextHomeworkDate ? `Занятие ${nextHomeworkDateLabel} не попадёт в подсчёт домашних работ` : 'Это занятие не попадёт в подсчёт домашних работ'}</small></span></label></section>
      {selectedKind === 'individual' && <label>Комментарий для родителей<textarea value={value.parentComment} onChange={e => setValue({ ...value, parentComment: e.target.value })} placeholder="Например: Сегодня отлично отвечал и очень старался" disabled={readOnly} /><small className="field-help">Родитель увидит этот комментарий при открытии данного урока. Внутренние заметки ниже родителю не показываются.</small></label>}
      <label>Заметки<textarea value={value.notes} onChange={e => setValue({ ...value, notes: e.target.value })} disabled={readOnly} /></label>
      {confirmDelete && <div className="delete-confirm lesson-delete-confirm" role="alert"><span>{lesson?.recurrenceWeekdays?.length ? 'Что нужно удалить?' : 'Точно удалить это занятие?'}</span><button type="button" className="ghost-button" onClick={() => setConfirmDelete(false)}>Отмена</button>{lesson?.recurrenceWeekdays?.length ? <><button type="button" className="danger-button" onClick={() => remove('occurrence')}>Только это занятие</button><button type="button" className="danger-button" onClick={() => remove('series')}>Всю серию</button></> : <button type="button" className="danger-button" onClick={() => remove('series')}>Да, удалить</button>}</div>}
      {saveError && <div className="form-error" role="alert">{saveError}</div>}
      <footer>{!readOnly && onDelete && !confirmDelete && <button type="button" className="danger-button" onClick={() => setConfirmDelete(true)}><Trash2 size={16} />Удалить</button>}<span className="footer-spacer" /><button type="button" className={readOnly ? 'primary-button' : 'ghost-button'} onClick={onClose}>{readOnly ? 'Закрыть' : 'Отмена'}</button>{!readOnly && <button className="primary-button" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить'}</button>}</footer>
    </form>
  </div>;
}
