import type { PublicParentReport } from '../types';
import { DateTime } from 'luxon';
import { ReportLearningNote } from './ReportLearningNote';

export function ParentFeedbackReports({ reports }: { reports: PublicParentReport[] }) {
  if (!reports.length) return null;
  return <section className="parent-feedback-card">
    <div className="parent-feedback-heading">
      <div><p className="eyebrow">ОБРАТНАЯ СВЯЗЬ</p><h2>Отчёты преподавателя</h2></div>
      <span>{reports.length}</span>
    </div>
    {reports.map(report => <details key={`${report.id}_${report.groupId}`} open={reports[0]?.id === report.id}>
      <summary>
        <span><strong>{report.periodLabel}</strong><small>{report.teacherName ? `Преподаватель: ${report.teacherName}` : 'Отчёт школы'}</small></span>
        <b>{report.stats.attended}/{report.stats.scheduled} занятий</b>
      </summary>
      <div className="parent-feedback-content">
        <ReportLearningNote stats={report.stats} />
        <div className="parent-feedback-stats">
          <article>
            <span>Посещения</span><strong>{report.stats.attended} из {report.stats.scheduled}</strong>
            {report.stats.countedFrom && <small>С {DateTime.fromISO(report.stats.countedFrom).setLocale('ru').toFormat('d MMMM yyyy')}</small>}
          </article>
          <article><span>Домашние</span><strong>{report.stats.homeworkDone} из {report.stats.homeworkAssigned}</strong></article>
          {typeof report.controlEarned === 'number' && typeof report.controlMax === 'number' && <article>
            <span>Контрольная</span><strong>{report.controlEarned} из {report.controlMax}</strong>
          </article>}
        </div>
        <p>{report.generatedText}</p>
      </div>
    </details>)}
  </section>;
}
