'use client';

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';

interface DifficultyChartProps {
  data: {
    easy: number;
    medium: number;
    hard: number;
  };
  height?: number;
  showLegend?: boolean;
}

const COLORS = {
  easy: '#10B981',   // green
  medium: '#F59E0B', // amber/warning
  hard: '#EF4444',   // red/error
};

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-dark-800 border border-dark-700 rounded-lg p-3 shadow-xl">
        <p className="text-white font-medium capitalize">{payload[0].name}</p>
        <p style={{ color: payload[0].payload.fill }}>
          {payload[0].value} questions ({payload[0].payload.percentage}%)
        </p>
      </div>
    );
  }
  return null;
};

const renderCustomLegend = (props: any) => {
  const { payload } = props;
  return (
    <div className="flex justify-center gap-6 mt-4">
      {payload.map((entry: any, index: number) => (
        <div key={`legend-${index}`} className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-dark-300 text-sm capitalize">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

export const DifficultyChart = ({ data, height = 300, showLegend = true }: DifficultyChartProps) => {
  const total = data.easy + data.medium + data.hard;

  const chartData = [
    { name: 'easy', value: data.easy, percentage: Math.round((data.easy / total) * 100) },
    { name: 'medium', value: data.medium, percentage: Math.round((data.medium / total) * 100) },
    { name: 'hard', value: data.hard, percentage: Math.round((data.hard / total) * 100) },
  ].filter((item) => item.value > 0);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={90}
          paddingAngle={4}
          dataKey="value"
          strokeWidth={0}
        >
          {chartData.map((entry) => (
            <Cell
              key={`cell-${entry.name}`}
              fill={COLORS[entry.name as keyof typeof COLORS]}
            />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        {showLegend && <Legend content={renderCustomLegend} />}
      </PieChart>
    </ResponsiveContainer>
  );
};

export default DifficultyChart;
