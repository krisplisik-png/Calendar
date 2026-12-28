import { reportLearningNote } from '../domain/parentReports';
import type { ParentReportStats } from '../types';

export function ReportLearningNote({ stats }: { stats: ParentReportStats }) {
  const note = reportLearningNote(stats);
  if (!note) return null;

  return <aside className="report-learning-note">
    <strong>Что поможет закрепить материал</strong>
    <span>{note}</span>
  </aside>;
}
