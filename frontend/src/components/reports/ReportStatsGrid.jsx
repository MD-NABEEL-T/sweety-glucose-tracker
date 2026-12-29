import { ArrowUp, ArrowDown, Activity, Hash } from 'lucide-react';
import StatCard from '../common/StatCard';
import { formatAverage } from '../../utils/dateUtils';

const ReportStatsGrid = ({ report, countHelper }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard
      label="Highest Reading"
      value={report?.highest ?? '—'}
      unit="mg/dL"
      icon={ArrowUp}
      tone="sky"
    />
    <StatCard
      label="Lowest Reading"
      value={report?.lowest ?? '—'}
      unit="mg/dL"
      icon={ArrowDown}
      tone="emerald"
    />
    <StatCard
      label="Average Reading"
      value={formatAverage(report?.average)}
      unit="mg/dL"
      icon={Activity}
      tone="teal"
    />
    <StatCard
      label="Total Readings"
      value={report?.total ?? 0}
      helper={countHelper}
      icon={Hash}
      tone="slate"
    />
  </div>
);

export default ReportStatsGrid;
