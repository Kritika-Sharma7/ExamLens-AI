'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  ArrowLeft,
  Brain,
  TrendingUp,
  Calendar,
  Target,
  Lightbulb,
  BookOpen,
  ChevronRight,
  Sparkles,
  AlertTriangle,
  CheckCircle,
  MessageCircle,
  Clock,
  Zap,
  Network,
  Send,
  RefreshCw,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Card, Button, Badge, Spinner, Input } from '@/components/ui';
import { useCourseStore } from '@/lib/stores/courseStore';
import { useAdvancedStore } from '@/lib/stores/advancedStore';
import api from '@/lib/api';

interface TopicFrequency {
  topic: string;
  count: number;
}

interface ExamInsights {
  high_priority_topics: string[];
  medium_priority_topics: string[];
  low_priority_topics: string[];
  predictions: string[];
  study_recommendations: string[];
}

interface StudyPlan {
  total_days: number;
  weak_areas: string[];
  strong_areas: string[];
  daily_plan: Array<{ day: number; focus: string; tasks: string[] }>;
  recommendations: string[];
}

interface VisualExplanation {
  concept: string;
  problem_it_solves: string;
  steps: Array<{ step: number; title: string; description: string }>;
  key_formulas: Array<{ name: string; formula: string }>;
  tips: string[];
  real_world_example: string;
}

export default function CourseInsightsPage() {
  const params = useParams();
  const courseId = params.id as string;
  const { currentCourse, topics, fetchCourse, fetchTopics, isLoading } = useCourseStore();
  const {
    knowledgeGraph,
    examReadiness,
    chatSession,
    currentRevision,
    loadingGraph,
    loadingReadiness,
    loadingChat,
    loadingRevision,
    sendingMessage,
    fetchKnowledgeGraph,
    buildKnowledgeGraph,
    fetchExamReadiness,
    calculateExamReadiness,
    getChatSession,
    sendChatMessage,
    startRevisionSession,
    completeRevisionSession,
  } = useAdvancedStore();

  const [activeFeature, setActiveFeature] = useState<'insights' | 'graph' | 'readiness' | 'chat' | 'revision'>('insights');
  const [topicFrequency, setTopicFrequency] = useState<TopicFrequency[]>([]);
  const [examInsights, setExamInsights] = useState<ExamInsights | null>(null);
  const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [visualExplanation, setVisualExplanation] = useState<VisualExplanation | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [loadingExplanation, setLoadingExplanation] = useState(false);
  const [loadingStudyPlan, setLoadingStudyPlan] = useState(false);
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    if (courseId) {
      fetchCourse(courseId);
      fetchTopics(courseId);
      loadTopicFrequency();
    }
  }, [courseId]);

  const loadTopicFrequency = async () => {
    try {
      const response = await api.get(`/insights/courses/${courseId}/topic-frequency`);
      setTopicFrequency(response.data.topic_frequency || []);
      
      // Auto-load exam insights if we have frequency data
      if (response.data.topic_frequency?.length > 0) {
        loadExamInsights(response.data.topic_frequency, response.data.total_questions);
      }
    } catch (error) {
      console.error('Failed to load topic frequency:', error);
      // Use mock data if API fails
      setTopicFrequency([
        { topic: 'Linear Regression', count: 12 },
        { topic: 'Gradient Descent', count: 10 },
        { topic: 'Neural Networks', count: 8 },
        { topic: 'Regularization', count: 7 },
        { topic: 'Decision Trees', count: 5 },
        { topic: 'SVM', count: 4 },
      ]);
    }
  };

  const loadExamInsights = async (frequency: TopicFrequency[], totalQuestions: number) => {
    setLoadingInsights(true);
    try {
      const response = await api.post('/insights/exam-insights', {
        topicFrequency: frequency,
        totalQuestions,
      });
      setExamInsights(response.data.insights);
    } catch (error) {
      console.error('Failed to load exam insights:', error);
      // Mock insights
      setExamInsights({
        high_priority_topics: frequency.slice(0, 3).map(t => t.topic),
        medium_priority_topics: frequency.slice(3, 5).map(t => t.topic),
        low_priority_topics: frequency.slice(5).map(t => t.topic),
        predictions: [
          'High probability of questions on Linear Regression and Gradient Descent',
          'Expect numerical problems involving optimization algorithms',
        ],
        study_recommendations: [
          'Focus 60% of study time on high-priority topics',
          'Practice past paper problems for pattern recognition',
        ],
      });
    } finally {
      setLoadingInsights(false);
    }
  };

  const loadVisualExplanation = async (topic: string) => {
    setSelectedTopic(topic);
    setLoadingExplanation(true);
    try {
      const response = await api.post('/insights/visual-explanation', { topic });
      setVisualExplanation(response.data.explanation);
    } catch (error) {
      console.error('Failed to load visual explanation:', error);
      // Mock explanation
      setVisualExplanation({
        concept: topic,
        problem_it_solves: 'Finding the best parameters for predictive modeling',
        steps: [
          { step: 1, title: 'Initialize Parameters', description: 'Start with random weights and bias' },
          { step: 2, title: 'Calculate Predictions', description: 'Use current parameters to make predictions' },
          { step: 3, title: 'Compute Error', description: 'Measure the difference between predictions and actual values' },
          { step: 4, title: 'Update Parameters', description: 'Adjust weights to minimize error' },
        ],
        key_formulas: [
          { name: 'Prediction', formula: 'ŷ = wx + b' },
          { name: 'Loss Function', formula: 'MSE = (1/n) Σ(y - ŷ)²' },
        ],
        tips: ['Always normalize your data', 'Start with a small learning rate'],
        real_world_example: 'Predicting house prices based on square footage',
      });
    } finally {
      setLoadingExplanation(false);
    }
  };

  const generateStudyPlan = async () => {
    setLoadingStudyPlan(true);
    try {
      const weakTopics = examInsights?.high_priority_topics || topicFrequency.slice(0, 3).map(t => t.topic);
      const strongTopics = examInsights?.low_priority_topics || topicFrequency.slice(-3).map(t => t.topic);
      
      const response = await api.post('/insights/study-plan', {
        weakTopics,
        strongTopics,
        daysAvailable: 7,
      });
      setStudyPlan(response.data.study_plan);
    } catch (error) {
      console.error('Failed to generate study plan:', error);
      // Mock study plan
      setStudyPlan({
        total_days: 7,
        weak_areas: ['Linear Regression', 'Gradient Descent'],
        strong_areas: ['Decision Trees', 'SVM'],
        daily_plan: [
          { day: 1, focus: 'Linear Regression', tasks: ['Review theory', 'Practice 5 problems', 'Watch tutorial video'] },
          { day: 2, focus: 'Gradient Descent', tasks: ['Understand the algorithm', 'Implement from scratch', 'Solve optimization problems'] },
          { day: 3, focus: 'Neural Networks', tasks: ['Learn architecture basics', 'Study backpropagation', 'Practice forward pass calculations'] },
          { day: 4, focus: 'Regularization', tasks: ['Compare L1 vs L2', 'Implement dropout', 'Tune hyperparameters'] },
          { day: 5, focus: 'Practice Day', tasks: ['Solve past papers', 'Review mistakes', 'Time yourself'] },
          { day: 6, focus: 'Weak Areas Review', tasks: ['Revisit Linear Regression', 'More Gradient Descent practice'] },
          { day: 7, focus: 'Final Review', tasks: ['Quick revision of all topics', 'Solve sample questions', 'Rest and relax'] },
        ],
        recommendations: ['Study during your peak hours', 'Take short breaks every 45 minutes'],
      });
    } finally {
      setLoadingStudyPlan(false);
    }
  };

  if (!currentCourse && isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Spinner size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link
            href={`/courses/${courseId}`}
            className="inline-flex items-center gap-2 text-dark-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Course
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">AI Insights</h1>
            <p className="text-dark-400">{currentCourse?.name || 'Course'}</p>
          </div>
        </div>

        {/* Topic Frequency Chart */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent-purple/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-accent-purple" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Topic Frequency Analysis</h2>
                <p className="text-sm text-dark-400">Based on PYQ patterns</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            {topicFrequency.map((item, index) => {
              const maxCount = topicFrequency[0]?.count || 1;
              const percentage = (item.count / maxCount) * 100;
              
              return (
                <div key={item.topic} className="group">
                  <div className="flex items-center justify-between mb-2">
                    <button
                      onClick={() => loadVisualExplanation(item.topic)}
                      className="text-sm text-dark-300 hover:text-accent-purple transition-colors flex items-center gap-2"
                    >
                      {item.topic}
                      <Lightbulb className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                    <span className="text-sm text-dark-400">{item.count} questions</span>
                  </div>
                  <div className="h-3 bg-dark-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      className={`h-full rounded-full ${
                        index < 2 ? 'bg-gradient-to-r from-status-error to-status-warning' :
                        index < 4 ? 'bg-gradient-to-r from-status-warning to-status-success' :
                        'bg-gradient-to-r from-accent-purple to-accent-blue'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          
          <p className="text-xs text-dark-400 mt-4">
            Click on any topic to see a visual explanation
          </p>
        </Card>

        {/* Visual Explanation Modal */}
        {selectedTopic && (
          <Card className="p-6 border-accent-purple/30">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent-cyan/20 flex items-center justify-center">
                  <Brain className="w-5 h-5 text-accent-cyan" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">Visual Explanation</h2>
                  <p className="text-sm text-dark-400">{selectedTopic}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedTopic(null)}>
                Close
              </Button>
            </div>
            
            {loadingExplanation ? (
              <div className="flex justify-center py-8">
                <Spinner size="lg" />
              </div>
            ) : visualExplanation ? (
              <div className="space-y-6">
                <div className="bg-dark-700/50 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-dark-400 mb-2">Problem It Solves</h3>
                  <p className="text-white">{visualExplanation.problem_it_solves}</p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-dark-400 mb-3">Step-by-Step Process</h3>
                  <div className="space-y-3">
                    {visualExplanation.steps.map((step) => (
                      <div key={step.step} className="flex gap-4">
                        <div className="w-8 h-8 rounded-full bg-accent-purple/20 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-bold text-accent-purple">{step.step}</span>
                        </div>
                        <div>
                          <h4 className="font-medium text-white">{step.title}</h4>
                          <p className="text-sm text-dark-400">{step.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {visualExplanation.key_formulas.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-dark-400 mb-3">Key Formulas</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {visualExplanation.key_formulas.map((formula) => (
                        <div key={formula.name} className="bg-dark-700/50 rounded-lg p-3">
                          <p className="text-xs text-dark-400 mb-1">{formula.name}</p>
                          <p className="text-white font-mono">{formula.formula}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="bg-accent-purple/10 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-accent-purple mb-2">Real-World Example</h3>
                  <p className="text-dark-300">{visualExplanation.real_world_example}</p>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {visualExplanation.tips.map((tip, i) => (
                    <Badge key={i} variant="default">
                      💡 {tip}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>
        )}

        {/* Exam Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-status-warning/20 flex items-center justify-center">
                <Target className="w-5 h-5 text-status-warning" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Exam Predictions</h2>
                <p className="text-sm text-dark-400">AI-powered insights</p>
              </div>
            </div>
            
            {loadingInsights ? (
              <div className="flex justify-center py-8">
                <Spinner size="lg" />
              </div>
            ) : examInsights ? (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-status-error mb-2 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    High Priority (Must Know)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {examInsights.high_priority_topics.map((topic) => (
                      <Badge key={topic} variant="danger">{topic}</Badge>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-status-warning mb-2">Medium Priority</h3>
                  <div className="flex flex-wrap gap-2">
                    {examInsights.medium_priority_topics.map((topic) => (
                      <Badge key={topic} variant="warning">{topic}</Badge>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-status-success mb-2 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Lower Priority
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {examInsights.low_priority_topics.map((topic) => (
                      <Badge key={topic} variant="success">{topic}</Badge>
                    ))}
                  </div>
                </div>
                
                <div className="border-t border-dark-700 pt-4">
                  <h3 className="text-sm font-medium text-dark-400 mb-2">Predictions</h3>
                  <ul className="space-y-2">
                    {examInsights.predictions.map((prediction, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-dark-300">
                        <Sparkles className="w-4 h-4 text-accent-purple flex-shrink-0 mt-0.5" />
                        {prediction}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-dark-400 text-center py-8">Upload PYQs to see exam insights</p>
            )}
          </Card>

          {/* Study Plan */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent-blue/20 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-accent-blue" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">Study Plan</h2>
                  <p className="text-sm text-dark-400">7-day revision schedule</p>
                </div>
              </div>
              {!studyPlan && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={generateStudyPlan}
                  disabled={loadingStudyPlan}
                >
                  {loadingStudyPlan ? <Spinner size="sm" /> : <Sparkles className="w-4 h-4 mr-2" />}
                  Generate
                </Button>
              )}
            </div>
            
            {loadingStudyPlan ? (
              <div className="flex justify-center py-8">
                <Spinner size="lg" />
              </div>
            ) : studyPlan ? (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {studyPlan.daily_plan.map((day) => (
                  <div key={day.day} className="bg-dark-700/50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-6 h-6 rounded-full bg-accent-blue/20 text-accent-blue text-xs font-bold flex items-center justify-center">
                        {day.day}
                      </span>
                      <h3 className="font-medium text-white">{day.focus}</h3>
                    </div>
                    <ul className="space-y-1">
                      {day.tasks.map((task, i) => (
                        <li key={i} className="text-sm text-dark-400 flex items-start gap-2">
                          <ChevronRight className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          {task}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                
                <div className="border-t border-dark-700 pt-4">
                  <h3 className="text-sm font-medium text-dark-400 mb-2">Recommendations</h3>
                  <ul className="space-y-1">
                    {studyPlan.recommendations.map((rec, i) => (
                      <li key={i} className="text-sm text-dark-300 flex items-start gap-2">
                        <BookOpen className="w-4 h-4 flex-shrink-0 mt-0.5 text-accent-purple" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-dark-400 text-center py-8">
                Click Generate to create a personalized study plan
              </p>
            )}
          </Card>
        </div>

        {/* Advanced Features Section */}
        <Card className="p-6">
          <h2 className="text-xl font-bold text-white mb-6">Advanced AI Features</h2>
          
          {/* Feature Navigation */}
          <div className="flex flex-wrap gap-2 mb-6">
            <Button
              variant={activeFeature === 'graph' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => { setActiveFeature('graph'); fetchKnowledgeGraph(courseId); }}
            >
              <Network className="w-4 h-4 mr-2" />
              Knowledge Graph
            </Button>
            <Button
              variant={activeFeature === 'readiness' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => { setActiveFeature('readiness'); fetchExamReadiness(courseId); }}
            >
              <Target className="w-4 h-4 mr-2" />
              Exam Readiness
            </Button>
            <Button
              variant={activeFeature === 'chat' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => { setActiveFeature('chat'); getChatSession(courseId); }}
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              AI Study Chat
            </Button>
            <Button
              variant={activeFeature === 'revision' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setActiveFeature('revision')}
            >
              <Clock className="w-4 h-4 mr-2" />
              Smart Revision
            </Button>
          </div>

          {/* Knowledge Graph Feature */}
          {activeFeature === 'graph' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-dark-400 text-sm">Visual representation of topic relationships</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => buildKnowledgeGraph(courseId)}
                  disabled={loadingGraph}
                >
                  {loadingGraph ? <Spinner size="sm" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                  Build Graph
                </Button>
              </div>
              
              {loadingGraph ? (
                <div className="flex justify-center py-12">
                  <Spinner size="lg" />
                </div>
              ) : knowledgeGraph && knowledgeGraph.nodes.length > 0 ? (
                <div className="bg-dark-800 rounded-lg p-4 min-h-[300px]">
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {knowledgeGraph.nodes.map((node) => (
                      <div
                        key={node.id}
                        className="p-3 bg-dark-700 rounded-lg border border-dark-600 hover:border-accent-purple/50 transition-colors"
                      >
                        <h4 className="font-medium text-white text-sm truncate">{node.name}</h4>
                        <div className="mt-2">
                          <div className="flex justify-between text-xs text-dark-400 mb-1">
                            <span>Importance</span>
                            <span>{Math.round(node.importance * 100)}%</span>
                          </div>
                          <div className="h-1.5 bg-dark-600 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-accent-purple to-accent-blue rounded-full"
                              style={{ width: `${node.importance * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {knowledgeGraph.edges.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-dark-700">
                      <h4 className="text-sm font-medium text-dark-400 mb-2">Topic Connections ({knowledgeGraph.edges.length})</h4>
                      <div className="flex flex-wrap gap-2">
                        {knowledgeGraph.edges.slice(0, 10).map((edge, i) => (
                          <Badge key={i} variant="default" size="sm">
                            {knowledgeGraph.nodes.find(n => n.id === edge.from)?.name} → {knowledgeGraph.nodes.find(n => n.id === edge.to)?.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 bg-dark-800 rounded-lg">
                  <Network className="w-12 h-12 text-dark-600 mx-auto mb-3" />
                  <p className="text-dark-400">No knowledge graph data yet</p>
                  <p className="text-dark-500 text-sm mt-1">Click "Build Graph" to generate topic relationships</p>
                </div>
              )}
            </div>
          )}

          {/* Exam Readiness Feature */}
          {activeFeature === 'readiness' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-dark-400 text-sm">Track your exam preparation progress</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => calculateExamReadiness(courseId)}
                  disabled={loadingReadiness}
                >
                  {loadingReadiness ? <Spinner size="sm" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                  Calculate
                </Button>
              </div>
              
              {loadingReadiness ? (
                <div className="flex justify-center py-12">
                  <Spinner size="lg" />
                </div>
              ) : examReadiness ? (
                <div className="space-y-6">
                  {/* Score Circle */}
                  <div className="flex items-center gap-8">
                    <div className="relative w-32 h-32">
                      <svg className="w-32 h-32 transform -rotate-90">
                        <circle
                          cx="64"
                          cy="64"
                          r="56"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="8"
                          className="text-dark-700"
                        />
                        <circle
                          cx="64"
                          cy="64"
                          r="56"
                          fill="none"
                          stroke="url(#gradient)"
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={`${examReadiness.readinessScore * 3.52} 352`}
                        />
                        <defs>
                          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#8B5CF6" />
                            <stop offset="100%" stopColor="#06B6D4" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-3xl font-bold text-white">{examReadiness.readinessScore}%</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white mb-2">Readiness Score</h3>
                      <p className="text-dark-400 text-sm mb-4">
                        {examReadiness.readinessScore >= 80 ? 'Great! You\'re well prepared.' :
                         examReadiness.readinessScore >= 60 ? 'Good progress, keep studying!' :
                         examReadiness.readinessScore >= 40 ? 'You have areas to improve.' :
                         'More study time recommended.'}
                      </p>
                    </div>
                  </div>

                  {/* Strong/Weak Topics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-status-success/10 rounded-lg border border-status-success/20">
                      <h4 className="text-sm font-medium text-status-success mb-2 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        Strong Topics
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {examReadiness.strongTopics.map((topic, i) => (
                          <Badge key={i} variant="success" size="sm">{topic}</Badge>
                        ))}
                        {examReadiness.strongTopics.length === 0 && (
                          <span className="text-dark-400 text-sm">Take more tests to identify strong areas</span>
                        )}
                      </div>
                    </div>
                    <div className="p-4 bg-status-error/10 rounded-lg border border-status-error/20">
                      <h4 className="text-sm font-medium text-status-error mb-2 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Weak Topics
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {examReadiness.weakTopics.map((topic, i) => (
                          <Badge key={i} variant="danger" size="sm">{topic}</Badge>
                        ))}
                        {examReadiness.weakTopics.length === 0 && (
                          <span className="text-dark-400 text-sm">No weak areas identified yet</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Recommendations */}
                  {examReadiness.recommendations.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-dark-400 mb-2">Recommendations</h4>
                      <ul className="space-y-2">
                        {examReadiness.recommendations.map((rec, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-dark-300">
                            <Lightbulb className="w-4 h-4 text-accent-purple flex-shrink-0 mt-0.5" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 bg-dark-800 rounded-lg">
                  <Target className="w-12 h-12 text-dark-600 mx-auto mb-3" />
                  <p className="text-dark-400">No readiness data yet</p>
                  <p className="text-dark-500 text-sm mt-1">Take mock tests to calculate your exam readiness</p>
                </div>
              )}
            </div>
          )}

          {/* AI Chat Feature */}
          {activeFeature === 'chat' && (
            <div className="space-y-4">
              <p className="text-dark-400 text-sm">Ask questions about your course material</p>
              
              {loadingChat ? (
                <div className="flex justify-center py-12">
                  <Spinner size="lg" />
                </div>
              ) : (
                <div className="bg-dark-800 rounded-lg overflow-hidden">
                  {/* Chat Messages */}
                  <div className="h-80 overflow-y-auto p-4 space-y-4">
                    {chatSession?.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] p-3 rounded-lg ${
                            msg.role === 'user'
                              ? 'bg-accent-purple text-white'
                              : 'bg-dark-700 text-dark-200'
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      </div>
                    ))}
                    {(!chatSession || chatSession.messages.length === 0) && (
                      <div className="flex flex-col items-center justify-center h-full text-center">
                        <MessageCircle className="w-12 h-12 text-dark-600 mb-3" />
                        <p className="text-dark-400">Start a conversation</p>
                        <p className="text-dark-500 text-sm mt-1">Ask anything about your course material</p>
                      </div>
                    )}
                    {sendingMessage && (
                      <div className="flex justify-start">
                        <div className="bg-dark-700 p-3 rounded-lg">
                          <Spinner size="sm" />
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Chat Input */}
                  <div className="p-4 border-t border-dark-700">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (chatInput.trim() && chatSession) {
                          sendChatMessage(chatSession.id, chatInput);
                          setChatInput('');
                        }
                      }}
                      className="flex gap-2"
                    >
                      <Input
                        placeholder="Ask a question about your slides..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        className="flex-1"
                      />
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={!chatInput.trim() || sendingMessage || !chatSession}
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Smart Revision Feature */}
          {activeFeature === 'revision' && (
            <div className="space-y-4">
              <p className="text-dark-400 text-sm">Quick revision sessions with flashcards</p>
              
              {loadingRevision ? (
                <div className="flex justify-center py-12">
                  <Spinner size="lg" />
                </div>
              ) : currentRevision && !currentRevision.completed ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-accent-purple/10 rounded-lg border border-accent-purple/20">
                    <div>
                      <h4 className="font-medium text-white">Revision in Progress</h4>
                      <p className="text-sm text-dark-400">
                        Mode: {currentRevision.mode.replace('_', ' ')} • {currentRevision.topics.length} topics
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => completeRevisionSession(currentRevision.id)}
                    >
                      Complete Session
                    </Button>
                  </div>
                  
                  {/* Topics being revised */}
                  <div className="flex flex-wrap gap-2">
                    {currentRevision.topics.map((topic, i) => (
                      <Badge key={i} variant="default">{topic}</Badge>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card
                    className="p-4 cursor-pointer hover:border-status-success/50 transition-colors"
                    onClick={() => startRevisionSession(courseId, 'QUICK_5')}
                  >
                    <Zap className="w-8 h-8 text-status-success mb-3" />
                    <h4 className="font-semibold text-white mb-1">Quick Review</h4>
                    <p className="text-sm text-dark-400">5 minutes</p>
                    <p className="text-xs text-dark-500 mt-2">Perfect for quick refresher</p>
                  </Card>
                  <Card
                    className="p-4 cursor-pointer hover:border-status-warning/50 transition-colors"
                    onClick={() => startRevisionSession(courseId, 'MEDIUM_10')}
                  >
                    <Clock className="w-8 h-8 text-status-warning mb-3" />
                    <h4 className="font-semibold text-white mb-1">Standard Review</h4>
                    <p className="text-sm text-dark-400">10 minutes</p>
                    <p className="text-xs text-dark-500 mt-2">Balanced coverage</p>
                  </Card>
                  <Card
                    className="p-4 cursor-pointer hover:border-accent-purple/50 transition-colors"
                    onClick={() => startRevisionSession(courseId, 'DEEP_30')}
                  >
                    <Brain className="w-8 h-8 text-accent-purple mb-3" />
                    <h4 className="font-semibold text-white mb-1">Deep Dive</h4>
                    <p className="text-sm text-dark-400">30 minutes</p>
                    <p className="text-xs text-dark-500 mt-2">Comprehensive review</p>
                  </Card>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <Link href={`/courses/${courseId}`} className="flex-1">
            <Button variant="outline" className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Course
            </Button>
          </Link>
          <Link href={`/mock-tests?courseId=${courseId}`} className="flex-1">
            <Button variant="primary" className="w-full">
              <Target className="w-4 h-4 mr-2" />
              Take Mock Test
            </Button>
          </Link>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
