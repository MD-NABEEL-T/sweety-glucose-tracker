import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import Card from '../common/Card';
import { formatShortChartDate, formatDisplayDate } from '../../utils/dateUtils';

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  return (
    <div className="rounded-2xl border border-[#141619]/12 bg-white px-3.5 py-2.5 shadow-soft text-xs">
      <p className="mb-1.5 font-mono text-[11px] font-semibold text-[#141619]">
        {formatDisplayDate(item.date)}
      </p>
      <div className="space-y-0.5 font-mono text-[11px] text-[#5a6270]">
        <p>
          Avg:{' '}
          <span className="font-semibold text-[#17594a]">
            {item.average.toFixed(1)} mg/dL
          </span>
        </p>
        <p>
          High: <span className="font-semibold text-[#141619]">{item.highest} mg/dL</span>
        </p>
        <p>
          Low: <span className="font-semibold text-[#141619]">{item.lowest} mg/dL</span>
        </p>
        <p className="text-[#5a6270]/75">
          {item.count} reading{item.count === 1 ? '' : 's'}
        </p>
      </div>
    </div>
  );
};

const GlucoseTrendChart = ({ dailyTrend = [], title = 'Daily Average Trend' }) => {
  if (!dailyTrend || dailyTrend.length === 0) return null;

  const data = dailyTrend.map((point) => ({
    ...point,
    label: formatShortChartDate(point.date),
  }));

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[#141619]">{title}</h2>
          <p className="font-mono text-[11px] text-[#5a6270]">
            Average logged glucose value per day (mg/dL)
          </p>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="sweetyTrendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#17594a" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#17594a" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(20,22,25,0.08)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: '#5a6270', fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={false}
              axisLine={{ stroke: 'rgba(20,22,25,0.1)' }}
            />
            <YAxis
              domain={['dataMin - 15', 'dataMax + 15']}
              tick={{ fontSize: 10, fill: '#5a6270', fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="average"
              stroke="#17594a"
              strokeWidth={2.2}
              fillOpacity={1}
              fill="url(#sweetyTrendGradient)"
              activeDot={{ r: 5, fill: '#17594a', stroke: '#ffffff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

export default GlucoseTrendChart;
