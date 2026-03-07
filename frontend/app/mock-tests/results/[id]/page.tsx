'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  ArrowLeft,
  Trophy,
  Target,
  Clock,
  CheckCircle,
  XCircle,
  BarChart3,
  RefreshCw,
  Share2,
  Download,
  Sparkles,
  BookOpen,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Card, Button, Badge, Spinner, DifficultyBadge } from '@/components/ui';
import { PerformanceChart, TopicMasteryChart } from '@/components/charts';
import { useMockTestStore, AttemptResults } from '@/lib/stores/mockTestStore';
import api from '@/lib/api';

type TopicPerf = AttemptResults['topicPerformance'][0];
type ResponseType = AttemptResults['responses'][0];

interface AIAnalysis {
  overall_score: number;
  grade: string;
  topic_performance: Array<{ topic: string; accuracy: number; status: string }>;
  feedback: string[];
  improvement_areas: string[];
  suggested_resources?: Array<{ topic: string; resource: string }>;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function MockTestResultsPage() {
  const params = useParams();
  const attemptId = params.id as string;
  const { currentAttempt, results, fetchAttemptResults, isLoading } = useMockTestStore();
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);

  useEffect(() => {
    fetchAttemptResults(attemptId);
  }, [attemptId, fetchAttemptResults]);

  useEffect(() => {
    if (results && results.topicPerformance?.length > 0) {
      fetchAIAnalysis();
    }
  }, [results]);

  const fetchAIAnalysis = async () => {
    if (!results) return;
    setLoadingAnalysis(true);
    try {
      const topicScores = results.topicPerformance.map((tp: TopicPerf) => ({
        topic: tp.topic,
        score: tp.correctAnswers,
        total: tp.totalQuestions,
      }));
      const response = await api.post('/insights/performance-analysis', {
        topicScores,
        overallScore: Math.round(results.attempt.percentage),
      });
      setAiAnalysis(response.data.analysis);
    } catch (error) {
      console.error('Failed to fetch AI analysis:', error);
      // Set default analysis
      setAiAnalysis({
        overall_score: Math.round(results.attempt.percentage),
        grade: results.attempt.percentage >= 80 ? 'A' : results.attempt.percentage >= 60 ? 'B' : 'C',
        topic_performance: results.topicPerformance.map((tp: TopicPerf) => ({
          topic: tp.topic,
          accuracy: Math.round(tp.accuracy * 100),
          status: tp.accuracy > 0.7 ? 'strong' : tp.accuracy > 0.5 ? 'moderate' : 'weak',
        })),
        feedback: ['Review the topics you struggled with', 'Practice more questions'],
        improvement_areas: results.topicPerformance
          .filter((tp: TopicPerf) => tp.accuracy < 0.6)
          .map((tp: TopicPerf) => tp.topic),
      });
    } finally {
      setLoadingAnalysis(false);
    }
  };

  if (isLoading || !results) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Spinner size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  const { attempt, topicPerformance, responses } = results;
  const percentage = Math.round(attempt.percentage);
  const correctAnswers = responses.filter(r => r.isCorrect).length;
  const totalQuestions = responses.length;
  const timeTaken = attempt.timeTaken;
  const grade = percentage >= 90 ? 'A' : percentage >= 80 ? 'B' : percentage >= 70 ? 'C' : percentage >= 60 ? 'D' : 'F';

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  return (
    <DashboardLayout>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {/* Header */}
        <motion.div variants={itemVariants}>
          <Link
            href="/mock-tests"
            className="inline-flex items-center gap-2 text-dark-400 hover:text-white transition-colors mb-4"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Mock Tests
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white">Test Results</h1>
              <p className="text-dark-400 mt-1">{currentAttempt?.mockTest?.name || 'Mock Test'}</p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Button variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              <Link href="/mock-tests/new">
                <Button variant="primary">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Take Another Test
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Score Card */}
        <motion.div variants={itemVariants}>
          <Card className="p-8 bg-gradient-to-br from-accent-purple/20 to-accent-blue/20 border-accent-purple/30">
            <div className="flex flex-col lg:flex-row items-center gap-8">
              <div className="relative">
                <svg className="w-40 h-40 transform -rotate-90">
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    fill="none"
                    stroke="#1F2937"
                    strokeWidth="12"
                  />
                  <motion.circle
                    cx="80"
                    cy="80"
                    r="70"
                    fill="none"
                    stroke={percentage >= 70 ? '#10B981' : percentage >= 50 ? '#F59E0B' : '#EF4444'}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={440}
                    initial={{ strokeDashoffset: 440 }}
                    animate={{ strokeDashoffset: 440 - (440 * percentage) / 100 }}
                    transition={{ duration: 1, delay: 0.5 }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-bold text-white">{percentage}%</span>
                  <span className="text-dark-400">Score</span>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-6 text-center lg:text-left">
                <div>
                  <div className="flex items-center justify-center lg:justify-start gap-2 mb-1">
                    <Trophy className={`w-5 h-5 ${percentage >= 70 ? 'text-status-success' : 'text-status-warning'}`} />
                    <span className="text-dark-400 text-sm">Grade</span>
                  </div>
                  <p className="text-3xl font-bold text-white">{grade}</p>
                </div>
                <div>
                  <div className="flex items-center justify-center lg:justify-start gap-2 mb-1">
                    <CheckCircle className="w-5 h-5 text-status-success" />
                    <span className="text-dark-400 text-sm">Correct</span>
                  </div>
                  <p className="text-3xl font-bold text-white">{correctAnswers}</p>
                </div>
                <div>
                  <div className="flex items-center justify-center lg:justify-start gap-2 mb-1">
                    <Target className="w-5 h-5 text-accent-purple" />
                    <span className="text-dark-400 text-sm">Total</span>
                  </div>
                  <p className="text-3xl font-bold text-white">{totalQuestions}</p>
                </div>
                <div>
                  <div className="flex items-center justify-center lg:justify-start gap-2 mb-1">
                    <Clock className="w-5 h-5 text-accent-cyan" />
                    <span className="text-dark-400 text-sm">Time</span>
                  </div>
                  <p className="text-3xl font-bold text-white">{formatTime(timeTaken)}</p>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div variants={itemVariants}>
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-accent-purple" />
                Topic Performance
              </h3>
              {topicPerformance && topicPerformance.length > 0 ? (
                <TopicMasteryChart
                  data={topicPerformance.map((tp: TopicPerf) => ({
                    topic: tp.topic,
                    mastery: Math.round(tp.accuracy * 100),
                  }))}
                  height={300}
                />
              ) : (
                <p className="text-dark-400 text-center py-12">No topic data available</p>
              )}
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Performance Breakdown</h3>
              <div className="space-y-4">
                {topicPerformance?.map((topic: TopicPerf, index: number) => {
                  const accuracyPercent = Math.round(topic.accuracy * 100);
                  return (
                  <div key={index}>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm text-dark-300">{topic.topic}</span>
                      <span className="text-sm text-dark-400">
                        {topic.correctAnswers}/{topic.totalQuestions} ({accuracyPercent}%)
                      </span>
                    </div>
                    <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${accuracyPercent}%` }}
                        transition={{ duration: 0.5, delay: 0.1 * index }}
                        className={`h-full rounded-full ${
                          accuracyPercent >= 70
                            ? 'bg-status-success'
                            : accuracyPercent >= 50
                            ? 'bg-status-warning'
                            : 'bg-status-error'
                        }`}
                      />
                    </div>
                  </div>
                )})}
              </div>
            </Card>
          </motion.div>
        </div>

        {/* AI Analysis Section */}
        <motion.div variants={itemVariants}>
          <Card className="p-6 bg-gradient-to-br from-accent-purple/10 to-accent-blue/10 border-accent-purple/20">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-accent-purple" />
                AI-Powered Analysis
              </h3>
              {currentAttempt?.mockTest?.courseId && (
                <Link href={`/courses/${currentAttempt.mockTest.courseId}/insights`}>
                  <Button variant="outline" size="sm">
                    <BookOpen className="w-4 h-4 mr-2" />
                    Get Study Plan
                  </Button>
                </Link>
              )}
            </div>

            {loadingAnalysis ? (
              <div className="flex justify-center py-8">
                <Spinner size="lg" />
              </div>
            ) : aiAnalysis ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Feedback */}
                <div>
                  <h4 className="text-sm font-medium text-dark-400 mb-3 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Feedback
                  </h4>
                  <ul className="space-y-2">
                    {aiAnalysis.feedback.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-dark-300">
                        <CheckCircle className="w-4 h-4 text-accent-purple flex-shrink-0 mt-0.5" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Areas to Improve */}
                <div>
                  <h4 className="text-sm font-medium text-dark-400 mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    Areas to Improve
                  </h4>
                  {aiAnalysis.improvement_areas.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {aiAnalysis.improvement_areas.map((area, i) => (
                        <Badge key={i} variant="warning">{area}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-status-success">Great job! No major weak areas detected.</p>
                  )}
                </div>

                {/* Topic Status */}
                <div className="md:col-span-2">
                  <h4 className="text-sm font-medium text-dark-400 mb-3">Topic Status</h4>
                  <div className="flex flex-wrap gap-2">
                    {aiAnalysis.topic_performance.map((tp, i) => (
                      <Badge 
                        key={i} 
                        variant={tp.status === 'strong' ? 'success' : tp.status === 'moderate' ? 'warning' : 'danger'}
                      >
                        {tp.topic} ({tp.accuracy}%)
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-dark-400 text-center py-4">Analysis not available</p>
            )}
          </Card>
        </motion.div>

        {/* Questions Review */}
        <motion.div variants={itemVariants}>
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-white mb-6">Question Review</h3>
            <div className="space-y-4">
              {responses?.map((q: ResponseType, index: number) => (
                <div
                  key={q.questionId}
                  className={`p-4 rounded-xl border ${
                    q.isCorrect
                      ? 'bg-status-success/5 border-status-success/20'
                      : 'bg-status-error/5 border-status-error/20'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        q.isCorrect ? 'bg-status-success/20' : 'bg-status-error/20'
                      }`}
                    >
                      {q.isCorrect ? (
                        <CheckCircle className="w-5 h-5 text-status-success" />
                      ) : (
                        <XCircle className="w-5 h-5 text-status-error" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-dark-400 text-sm">Q{index + 1}</span>
                        {q.topic && <Badge variant="info" size="sm">{q.topic}</Badge>}
                      </div>
                      <p className="text-white mb-3">{q.questionText}</p>

                      <div className="space-y-2">
                        <div className={`px-3 py-2 rounded-lg text-sm ${
                          q.isCorrect
                            ? 'bg-status-success/20 text-status-success'
                            : 'bg-status-error/20 text-status-error'
                        }`}>
                          <span className="font-medium mr-2">Your answer:</span>
                          {q.yourAnswer || 'No answer'}
                        </div>
                        {!q.isCorrect && q.correctAnswer && (
                          <div className="px-3 py-2 rounded-lg text-sm bg-status-success/20 text-status-success">
                            <span className="font-medium mr-2">Correct answer:</span>
                            {q.correctAnswer}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
