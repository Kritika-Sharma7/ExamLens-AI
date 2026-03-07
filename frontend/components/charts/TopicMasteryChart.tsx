'use client';

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface TopicMasteryChartProps {
  data: Array<{
    topic: string;
    mastery: number;
    fullMark?: number;
  }>;
  height?: number;
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-dark-800 border border-dark-700 rounded-lg p-3 shadow-xl">
        <p className="text-white font-medium">{payload[0].payload.topic}</p>
        <p className="text-accent-purple">
          Mastery: {payload[0].value}%
        </p>
      </div>
    );
  }
  return null;
};

export const TopicMasteryChart = ({ data, height = 400 }: TopicMasteryChartProps) => {
  const chartData = data.map((item) => ({
    ...item,
    fullMark: item.fullMark || 100,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={chartData} cx="50%" cy="50%" outerRadius="70%">
        <PolarGrid stroke="#374151" />
        <PolarAngleAxis
          dataKey="topic"
          stroke="#9CA3AF"
          fontSize={11}
          tickFormatter={(value) => (value.length > 12 ? `${value.slice(0, 12)}...` : value)}
        />
        <PolarRadiusAxis
          angle={30}
          domain={[0, 100]}
          stroke="#4B5563"
          fontSize={10}
          tickFormatter={(value) => `${value}%`}
        />
        <Radar
          name="Mastery"
          dataKey="mastery"
          stroke="#8B5CF6"
          fill="#8B5CF6"
          fillOpacity={0.3}
          strokeWidth={2}
        />
        <Tooltip content={<CustomTooltip />} />
      </RadarChart>
    </ResponsiveContainer>
  );
};

export default TopicMasteryChart;
