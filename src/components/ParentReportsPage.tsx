import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileText, Save, Send, Undo2 } from 'lucide-react';
import { DateTime } from 'luxon';
import type { Group, Lesson, ParentReport, ParentReportStatus, ReportQuestionKey, ReportRating, ReportSkillAssessment, SchoolUser, Student, SuperSafariSkillKey, UserProfile } from '../types';
import {
  calculateReportStats, generateParentReportText, parentReportId, reportRatingLabels, reportTemplateForGroup,
  reportStudentsForGroup, reportingPeriods, superSafariSkills, type ReportQuestion,
} from '../domain/parentReports';
import { humanizeFirebaseError } from '../lib/errors';
import { ReportLearningNote } from './ReportLearningNote';

const statusLabels: Record<ParentReportStatus, string> = { draft: 'Черновик', ready: 'Готов к проверке', published: 'Опубликован' };
const normalizeName = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru').replaceAll('ё', 'е');
const reportDate = (value?: string) => value ? DateTime.fromISO(value).setLocale('ru').toFormat('d MMMM yyyy') : '';
const commonTeacherQuestionKeys = new Set<ReportQuestionKey>(['participation', 'independence', 'progress']);

export function ParentReportsPage({ profile, currentUserId, groups, lessons, students, teachers, reports, onSave, onPublish, onUnpublish, onError }: {
  profile: UserProfile;
  currentUserId: string;
  groups: Group[];
  lessons: Lesson[];
  students: Student[];
  teachers: SchoolUser[];
  reports: ParentReport[];
  onSave: (report: ParentReport) => Promise<void>;
  onPublish: (report: ParentReport, teacherName: string) => Promise<void>;
  onUnpublish: (report: ParentReport) => Promise<void>;
  onError: (message: string) => void;
}) {
  const canManage = ['owner', 'admin'].includes(profile.role);
  const readOnly = profile.role === 'controller';
  const visibleGroups = useMemo(() => groups
    .filter(group => ['group', 'pair', 'individual'].includes(group.kind ?? 'group'))
    .filter(group => profile.role !== 'teacher' || group.teacherId === currentUserId)
    .sort((a, b) => a.name.localeCompare(b.name, 'ru')), [groups, profile.role, currentUserId]);
  const periods = useMemo(() => reportingPeriods(), []);
  const [periodId, setPeriodId] = useState(periods[0].id);
  const [groupId, setGroupId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [drafts, setDrafts] = useState<Record<string, ParentReport>>({});
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [operationError, setOperationError] = useState('');
  const period = periods.find(item => item.id === periodId) ?? periods[0];
  const group = visibleGroups.find(item => item.id === groupId) ?? visibleGroups[0];
  const reportTemplate = useMemo(() => reportTemplateForGroup(group, lessons, period.id), [group, lessons, period.id]);
  const questions = reportTemplate.questions;
  const skills = reportTemplate.id === 'super-safari-semester1' ? superSafariSkills : [];
  const reportStudents = useMemo(() => group ? reportStudentsForGroup(lessons, group.id, students) : [], [lessons, group, students]);

  useEffect(() => {
    if (!groupId && visibleGroups[0]) setGroupId(visibleGroups[0].id);
    if (groupId && !visibleGroups.some(item => item.id === groupId)) setGroupId(visibleGroups[0]?.id ?? '');
  }, [visibleGroups, groupId]);

  useEffect(() => {
    if (!group || !period) { setDrafts({}); return; }
    const next: Record<string, ParentReport> = {};
    reportStudents.forEach(student => {
      const id = parentReportId(profile.schoolId, period.id, group.id, student.id);
      const existing = reports.find(item => item.id === id)
        ?? reports.find(item => item.periodId === period.id && item.groupId === group.id && normalizeName(item.studentName) === normalizeName(student.fullName));
      const canonicalStudent = students.find(item => item.active !== false && item.groupIds.includes(group.id) && normalizeName(item.fullName) === normalizeName(student.fullName))
        ?? students.find(item => item.active !== false && normalizeName(item.fullName) === normalizeName(student.fullName));
      const stats = calculateReportStats(lessons, group.id, { ...student, joinedAt: existing?.startDateOverride ?? student.joinedAt }, period);
      const base: ParentReport = existing ? {
        ...existing, id, groupId: group.id, groupName: group.name, studentId: student.id, studentName: student.fullName,
        teacherId: group.teacherId ?? existing.teacherId, templateId: reportTemplate.id,
        ...(existing.canonicalStudentId || !canonicalStudent ? {} : { canonicalStudentId: canonicalStudent.id }), stats,
      } : {
        id, schoolId: profile.schoolId, periodId: period.id, periodLabel: period.label, periodStart: period.start, periodEnd: period.end,
        groupId: group.id, groupName: group.name, studentId: student.id, ...(canonicalStudent ? { canonicalStudentId: canonicalStudent.id } : {}), studentName: student.fullName, teacherId: group.teacherId ?? '',
        templateId: reportTemplate.id, answers: {}, teacherComment: '', controlNotes: '', recommendation: '', stats, generatedText: '', status: 'draft',
      };
      next[id] = { ...base, generatedText: generateParentReportText(base) };
    });
    setDrafts(next);
    setDirtyIds(new Set());
    setSelectedStudentId(current => reportStudents.some(student => student.id === current) ? current : reportStudents[0]?.id ?? '');
  }, [group?.id, group?.name, group?.teacherId, period.id, reportTemplate.id, reports, lessons, students, profile.schoolId]);

  const draftList = reportStudents.map(student => drafts[parentReportId(profile.schoolId, period.id, group?.id ?? '', student.id)]).filter((value): value is ParentReport => Boolean(value));
  const selected = draftList.find(report => report.studentId === selectedStudentId) ?? draftList[0];
  const readyCount = draftList.filter(report => report.status === 'ready' || report.status === 'published').length;
  const publishedCount = draftList.filter(report => report.status === 'published').length;

  function updateReport(reportId: string, patch: Partial<ParentReport>) {
    setDrafts(current => {
      const previous = current[reportId];
      if (!previous) return current;
      const updated = { ...previous, ...patch };
      updated.generatedText = generateParentReportText(updated);
      return { ...current, [reportId]: updated };
    });
    setDirtyIds(current => new Set(current).add(reportId));
    setNotice('');
    setOperationError('');
  }

  function updateAnswer(reportId: string, question: ReportQuestionKey, rating: ReportRating | '') {
    const report = drafts[reportId];
    if (!report) return;
    const answers = { ...report.answers };
    if (rating) answers[question] = rating; else delete answers[question];
    updateReport(reportId, { answers });
  }

  function ratingSelect(report: ParentReport, question: ReportQuestion) {
    return <select
      aria-label={`${question.shortLabel}: ${report.studentName}`}
      value={report.answers[question.key] ?? ''}
      onClick={event => event.stopPropagation()}
      onChange={event => updateAnswer(report.id, question.key, event.target.value as ReportRating | '')}
      disabled={busy || readOnly || (!canManage && report.status === 'published')}
    >
      <option value="">Не выбрано</option>
      {Object.entries(reportRatingLabels)
        .filter(([value]) => value !== 'notStudied' || !commonTeacherQuestionKeys.has(question.key))
        .map(([value, label]) => <option value={value} key={value}>{label}</option>)}
    </select>;
  }

  function updateSkill(report: ParentReport, key: SuperSafariSkillKey, patch: Partial<ReportSkillAssessment>) {
    const previous = report.skillAssessments?.[key] ?? { status: null, comment: '' };
    updateReport(report.id, {
      skillAssessments: { ...report.skillAssessments, [key]: { ...previous, ...patch } },
    });
  }

  function updateStartDate(report: ParentReport, date: string) {
    const student = reportStudents.find(item => item.id === report.studentId);
    if (!canManage || !student) return;
    const stats = calculateReportStats(lessons, report.groupId, { ...student, joinedAt: date || student.joinedAt }, period);
    updateReport(report.id, { startDateOverride: date || null, stats });
  }

  async function saveReports(items = draftList.filter(report => dirtyIds.has(report.id))) {
    if (!items.length) { setNotice('Все изменения уже сохранены.'); return; }
    setBusy(true); setNotice(''); setOperationError('');
    try {
      await Promise.all(items.map(report => onSave(report)));
      setDirtyIds(current => {
        const next = new Set(current);
        items.forEach(item => next.delete(item.id));
        return next;
      });
      setNotice('Изменения сохранены.');
    } catch (error) {
      const message = humanizeFirebaseError(error);
      setOperationError(message);
      onError(message);
    } finally { setBusy(false); }
  }

  async function markReady(report: ParentReport) {
    const updated = { ...report, status: 'ready' as const };
    updated.generatedText = generateParentReportText(updated);
    setBusy(true); setNotice(''); setOperationError('');
    try {
      await onSave(updated);
      setDrafts(current => ({ ...current, [report.id]: updated }));
      setDirtyIds(current => { const next = new Set(current); next.delete(report.id); return next; });
      setNotice(`Отчёт для ${report.studentName} передан администратору.`);
    } catch (error) { const message = humanizeFirebaseError(error); setOperationError(message); onError(message); }
    finally { setBusy(false); }
  }

  async function publish(report: ParentReport) {
    const teacher = teachers.find(item => item.id === report.teacherId);
    const updated = { ...report, status: 'published' as const, generatedText: generateParentReportText(report) };
    setBusy(true); setNotice(''); setOperationError('');
    try {
      await onPublish(updated, teacher?.name || teacher?.email || '');
      setDrafts(current => ({ ...current, [report.id]: updated }));
      setDirtyIds(current => { const next = new Set(current); next.delete(report.id); return next; });
      setNotice(report.status === 'published'
        ? `Отчёт для ${report.studentName} обновлён на родительской странице.`
        : `Отчёт для ${report.studentName} опубликован родителю.`);
    } catch (error) { const message = humanizeFirebaseError(error); setOperationError(message); onError(message); }
    finally { setBusy(false); }
  }

  async function unpublish(report: ParentReport) {
    if (!window.confirm(`Отменить публикацию отчёта для ${report.studentName}? Родитель перестанет видеть этот отчёт, но заполненные данные сохранятся.`)) return;
    const updated = { ...report, status: 'ready' as const, publishedAt: undefined };
    setBusy(true); setNotice(''); setOperationError('');
    try {
      await onUnpublish(report);
      setDrafts(current => ({ ...current, [report.id]: updated }));
      setDirtyIds(current => { const next = new Set(current); next.delete(report.id); return next; });
      setNotice(`Публикация отчёта для ${report.studentName} отменена. Отчёт снова готов к проверке.`);
    } catch (error) { const message = humanizeFirebaseError(error); setOperationError(message); onError(message); }
    finally { setBusy(false); }
  }

  const missingQuestions = selected ? questions.filter(question => !selected.answers[question.key]) : [];
  const missingSkills = selected ? skills.filter(skill => !selected.skillAssessments?.[skill.key]?.status) : [];
  const selectedComplete = Boolean(selected && !missingQuestions.length && !missingSkills.length);
  const selectedEditable = selected ? !readOnly && (canManage || selected.status !== 'published') : false;
  const selectedControlValid = selected
    ? (selected.controlEarned == null && selected.controlMax == null)
      || (typeof selected.controlEarned === 'number' && typeof selected.controlMax === 'number' && selected.controlMax > 0 && selected.controlEarned >= 0 && selected.controlEarned <= selected.controlMax)
    : false;

  return <section className="reports-page">
    <header className="reports-header"><div><p className="eyebrow">ОБРАТНАЯ СВЯЗЬ</p><h1>Отчёты родителям</h1><span>Преподаватель оценивает детей, календарь сам считает посещения и домашние.</span></div><div className="reports-header-summary"><strong>{publishedCount}</strong><span>опубликовано из {draftList.length}</span></div></header>
    <div className="reports-toolbar">
      <label>Отчётный период<select value={periodId} onChange={event => setPeriodId(event.target.value)}>{periods.map(item => <option value={item.id} key={item.id}>{item.shortLabel} · {item.label}</option>)}</select></label>
      <label>Группа<select value={group?.id ?? ''} onChange={event => setGroupId(event.target.value)}><option value="">Выберите группу</option>{visibleGroups.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
      <div className="reports-progress"><span>Готовность группы</span><strong>{readyCount} из {draftList.length}</strong><div><i style={{ width: `${draftList.length ? readyCount / draftList.length * 100 : 0}%` }} /></div></div>
    </div>

    {!visibleGroups.length ? <div className="reports-empty">Для этого преподавателя пока нет закреплённых групп.</div> : !reportStudents.length ? <div className="reports-empty">В занятиях выбранной группы пока нет учеников.</div> : <>
      <section className="reports-assessment-section">
        <header className="reports-assessment-heading">
          <div><span>ШАГ 1</span><h2>Оцените всех детей группы</h2></div>
          <p><strong>{reportTemplate.label}.</strong> В каждой строке находится ребёнок, а в каждой колонке — учебный раздел или общая оценка учителя. Для тем до даты поступления выберите «Не изучал(а)».</p>
        </header>
        {reportTemplate.intro && <p className="reports-template-intro">{reportTemplate.intro}</p>}
        <ol className="reports-question-guide">
          {questions.map((question, index) => <li key={question.key}><b>{index + 1}</b><span>{question.label}</span></li>)}
        </ol>
        <div className="reports-matrix-wrap">
          <table className="reports-matrix">
            <thead><tr><th>Ученик</th>{questions.map((question, index) => <th title={question.label} key={question.key}><span>{index + 1}.</span> {question.shortLabel}</th>)}<th>Статус</th></tr></thead>
            <tbody>{draftList.map(report => <tr className={selected?.id === report.id ? 'selected' : ''} key={report.id} onClick={() => setSelectedStudentId(report.studentId)}>
              <th>{report.studentName}<small>{report.stats.attended}/{report.stats.scheduled} посещений · Д/з {report.stats.homeworkDone}/{report.stats.homeworkAssigned}</small></th>
              {questions.map(question => <td key={question.key}>{ratingSelect(report, question)}</td>)}
              <td><span className={`report-status ${report.status}`}>{statusLabels[report.status]}</span></td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>
      {selected && skills.length > 0 && <section className="reports-assessment-section">
        <header className="reports-assessment-heading report-skills-heading">
          <div><h2>Навыки на уроке</h2></div>
          <label>Ученик
            <select value={selected.studentId} onChange={event => setSelectedStudentId(event.target.value)}>
              {draftList.map(report => <option key={report.id} value={report.studentId}>{report.studentName}</option>)}
            </select>
          </label>
        </header>
        <div className="reports-matrix-wrap report-skills-wrap">
          <table className="report-skills">
            <thead><tr><th scope="col">Навык</th><th scope="col">Проявляет</th><th scope="col">В процессе</th><th scope="col">Комментарий (необязательно)</th></tr></thead>
            <tbody>{skills.map(skill => {
              const assessment = selected.skillAssessments?.[skill.key];
              return <tr key={skill.key}>
                <th scope="row">{skill.description}</th>
                <td><input type="checkbox" aria-label={`Проявляет: ${skill.title}`}
                  checked={assessment?.status === 'demonstrated'} disabled={busy || !selectedEditable}
                  onChange={event => updateSkill(selected, skill.key, { status: event.target.checked ? 'demonstrated' : null })} /></td>
                <td><input type="checkbox" aria-label={`В процессе: ${skill.title}`}
                  checked={assessment?.status === 'inProgress'} disabled={busy || !selectedEditable}
                  onChange={event => updateSkill(selected, skill.key, { status: event.target.checked ? 'inProgress' : null })} /></td>
                <td><textarea aria-label={`Комментарий: ${skill.title}`} rows={2}
                  value={assessment?.comment ?? ''} disabled={busy || !selectedEditable}
                  onChange={event => updateSkill(selected, skill.key, { comment: event.target.value })} /></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      </section>}
      {!readOnly && <div className="reports-save-row"><span>{dirtyIds.size ? `Несохранённых изменений: ${dirtyIds.size}` : 'Все изменения сохранены'}</span><button className="primary-button" onClick={() => saveReports()} disabled={busy || !dirtyIds.size}><Save size={16} />{busy ? 'Сохраняем…' : 'Сохранить группу'}</button></div>}

      {selected && <section className="report-editor">
        <header><div><p className="eyebrow">ОТЧЁТ РЕБЁНКА</p><h2>{selected.studentName}</h2><span>{selected.groupName} · {period.label}</span></div><span className={`report-status ${selected.status}`}>{statusLabels[selected.status]}</span></header>
        <div className="report-stat-grid"><article><span>Посещения</span><strong>{selected.stats.attended} из {selected.stats.scheduled}</strong><small>Считаем с {reportDate(selected.stats.countedFrom)}</small></article><article><span>Домашние работы</span><strong>{selected.stats.homeworkDone} из {selected.stats.homeworkAssigned}</strong><small>Только после начала обучения</small></article><article><span>Посещаемость</span><strong>{selected.stats.scheduled ? Math.round(selected.stats.attended / selected.stats.scheduled * 100) : 0}%</strong><small>Без уроков до добавления в группу</small></article></div>
        {canManage && <label>Дата начала занятий для этого отчёта
          <input type="date" value={selected.startDateOverride ?? ''} max={period.end} disabled={busy}
            onChange={event => {
              if (event.currentTarget.validity.valid) updateStartDate(selected, event.currentTarget.value);
            }} />
          <small>Пустое поле — дата определяется по журналу. После изменения пересчитываются посещения и домашние работы.</small>
        </label>}
        <label>Комментарий преподавателя (необязательно)<textarea value={selected.teacherComment} onChange={event => updateReport(selected.id, { teacherComment: event.target.value })} placeholder="Главные успехи или важное наблюдение" disabled={!selectedEditable} /></label>
        <div className="report-admin-fields">
          <div><h3>Контрольная работа</h3><span>{canManage ? 'Заполняет администратор' : 'После проверки администратором'}</span></div>
          <div className="report-score"><label>Баллы<input type="number" min="0" value={selected.controlEarned ?? ''} onChange={event => updateReport(selected.id, { controlEarned: event.target.value === '' ? null : Number(event.target.value) })} placeholder="8" disabled={!canManage} /></label><b>/</b><label>Максимум<input type="number" min="1" value={selected.controlMax ?? ''} onChange={event => updateReport(selected.id, { controlMax: event.target.value === '' ? null : Number(event.target.value) })} placeholder="10" disabled={!canManage} /></label></div>
          <label>Ошибки или сложности<textarea value={selected.controlNotes} onChange={event => updateReport(selected.id, { controlNotes: event.target.value })} placeholder="Например: грамматические ошибки в Present Simple" disabled={!canManage} /></label>
          <label>Рекомендация<textarea value={selected.recommendation} onChange={event => updateReport(selected.id, { recommendation: event.target.value })} placeholder="Например: повторить вопросы и отрицания в Present Simple" disabled={!canManage} /></label>
        </div>
        <div className="report-preview">
          <div><FileText size={18} /><h3>Готовый текст для родителя</h3></div>
          <ReportLearningNote stats={selected.stats} />
          <p>{selected.generatedText}</p>
        </div>
        {!selectedComplete && <div className="report-warning report-missing-fields">
          <strong>Что осталось заполнить перед публикацией</strong>
          {missingQuestions.map(question => <label key={question.key}>
            {question.shortLabel}
            {selectedEditable && ratingSelect(selected, question)}
          </label>)}
          {missingSkills.length > 0 && <span>В таблице «Навыки на уроке» отметьте: {missingSkills.map(skill => skill.title).join(', ')}.</span>}
        </div>}
        {!selectedControlValid && <div className="report-warning">Проверьте баллы контрольной: результат не может превышать максимальный балл.</div>}
        {!readOnly && <footer>
          {selectedEditable && <button className="ghost-button" onClick={() => saveReports([selected])} disabled={busy}><Save size={16} />Сохранить</button>}
          {!canManage && selected.status !== 'published' && <button className="primary-button" onClick={() => markReady(selected)} disabled={busy || !selectedComplete}><CheckCircle2 size={16} />Передать на проверку</button>}
          {canManage && <button className="primary-button" onClick={() => publish(selected)} disabled={busy || !selectedComplete || !selectedControlValid}>
            <Send size={16} />{selected.status === 'published' ? 'Обновить у родителя' : 'Опубликовать родителю'}
          </button>}
          {canManage && selected.status === 'published' && <button className="ghost-button" onClick={() => unpublish(selected)} disabled={busy}><Undo2 size={16} />Отменить публикацию</button>}
        </footer>}
      </section>}
    </>}
    {notice && <div className="success-note reports-notice">{notice}</div>}
    {operationError && <div className="data-error reports-notice" role="alert">{operationError}<button onClick={() => setOperationError('')} aria-label="Закрыть">×</button></div>}
  </section>;
}
