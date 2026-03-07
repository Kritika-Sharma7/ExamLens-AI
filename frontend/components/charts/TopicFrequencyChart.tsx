'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

interface TopicFrequencyChartProps {
  data: Array<{
    topic: string;
    count: number;
    percentage?: number;
  }>;
  height?: number;
}

const COLORS = [
  '#8B5CF6', // accent-purple
  '#3B82F6', // accent-blue  
  '#06B6D4', // accent-cyan
  '#10B981', // green
  '#F59E0B', // amber
  '#EC4899', // pink
  '#6366F1', // indigo
  '#EF4444', // red
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-dark-800 border border-dark-700 rounded-lg p-3 shadow-xl">
        <p className="text-white font-medium mb-1">{label}</p>
        <p className="text-accent-purple">
          Frequency: {payload[0].value}
          {payload[0].payload.percentage && ` (${payload[0].payload.percentage}%)`}
        </p>
      </div>
    );
  }
  return null;
};

export const TopicFrequencyChart = ({ data, height = 400 }: TopicFrequencyChartProps) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 20, right: 30, left: 100, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={false} />
        <XAxis type="number" stroke="#9CA3AF" fontSize={12} />
        <YAxis
          type="category"
          dataKey="topic"
          stroke="#9CA3AF"
          fontSize={12}
          width={90}
          tickFormatter={(value) => (value.length > 15 ? `${value.slice(0, 15)}...` : value)}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(139, 92, 246, 0.1)' }} />
        <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={30}>
          {data.map((_, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export default TopicFrequencyChart;
