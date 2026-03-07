'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowLeft,
  Brain,
  X,
  ExternalLink,
  Target,
  TrendingUp,
  BookOpen,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Card, Button, Badge, Spinner } from '@/components/ui';
import { useCourseStore } from '@/lib/stores/courseStore';

// Dynamic import for Three.js component (no SSR)
const KnowledgeGalaxy = dynamic(
  () => import('@/components/three/KnowledgeGalaxy').then((mod) => mod.KnowledgeGalaxy),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    ),
  }
);

interface Topic {
  id: string;
  name: string;
  importance: number;
  description?: string;
  connections?: string[];
  color?: string;
  slideCount?: number;
  questionCount?: number;
}

export default function KnowledgeGalaxyPage() {
  const { courses, fetchCourses } = useCourseStore();
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    // Simulate fetching topics (in real app, fetch from API)
    setIsLoading(true);
    
    // Mock data for demonstration
    const mockTopics: Topic[] = [
      { id: '1', name: 'Data Structures', importance: 9, description: 'Fundamental data organization methods', slideCount: 15, questionCount: 45, connections: ['2', '3', '5'] },
      { id: '2', name: 'Algorithms', importance: 9, description: 'Problem-solving approaches and techniques', slideCount: 20, questionCount: 60, connections: ['1', '4', '6'] },
      { id: '3', name: 'Arrays', importance: 7, description: 'Linear data structure with contiguous memory', slideCount: 8, questionCount: 25, connections: ['1', '5'] },
      { id: '4', name: 'Recursion', importance: 8, description: 'Self-referential problem solving', slideCount: 6, questionCount: 20, connections: ['2', '7'] },
      { id: '5', name: 'Linked Lists', importance: 7, description: 'Dynamic linear data structure', slideCount: 10, questionCount: 30, connections: ['1', '3', '8'] },
      { id: '6', name: 'Sorting', importance: 8, description: 'Ordering elements efficiently', slideCount: 12, questionCount: 35, connections: ['2', '9'] },
      { id: '7', name: 'Trees', importance: 8, description: 'Hierarchical data structure', slideCount: 14, questionCount: 40, connections: ['4', '8', '10'] },
      { id: '8', name: 'Graphs', importance: 8, description: 'Non-linear data structure with nodes and edges', slideCount: 16, questionCount: 45, connections: ['5', '7', '11'] },
      { id: '9', name: 'Searching', importance: 7, description: 'Finding elements in data structures', slideCount: 8, questionCount: 22, connections: ['6', '10'] },
      { id: '10', name: 'Binary Search Trees', importance: 7, description: 'Sorted tree structure for efficient lookup', slideCount: 9, questionCount: 28, connections: ['7', '9'] },
      { id: '11', name: 'Dynamic Programming', importance: 9, description: 'Optimization through subproblem decomposition', slideCount: 18, questionCount: 50, connections: ['8', '12'] },
      { id: '12', name: 'Greedy Algorithms', importance: 7, description: 'Locally optimal choices', slideCount: 10, questionCount: 25, connections: ['11'] },
    ];

    setTimeout(() => {
      setTopics(mockTopics);
      setIsLoading(false);
    }, 500);
  }, [selectedCourseId]);

  const handleTopicClick = (topic: Topic) => {
    setSelectedTopic(topic);
  };

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-120px)] flex flex-col">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <div>
            <Link
              href="/analytics"
              className="inline-flex items-center gap-2 text-dark-400 hover:text-white transition-colors mb-2"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Analytics
            </Link>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Brain className="w-8 h-8 text-accent-purple" />
              Knowledge Galaxy
            </h1>
            <p className="text-dark-400 mt-1">
              Explore connections between topics in 3D space
            </p>
          </div>

          <div className="flex gap-3">
            <select
              value={selectedCourseId || ''}
              onChange={(e) => setSelectedCourseId(e.target.value || null)}
              className="px-4 py-2 bg-dark-800 border border-dark-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-accent-purple"
            >
              <option value="">All Courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Controls hint */}
        <div className="flex items-center gap-4 mb-4 px-4 py-2 bg-dark-800/50 rounded-lg text-sm text-dark-400">
          <span>🖱️ Click & drag to rotate</span>
          <span>🔍 Scroll to zoom</span>
          <span>👆 Click node for details</span>
        </div>

        {/* Main visualization */}
        <div className="flex-1 relative rounded-xl overflow-hidden border border-dark-700">
          {isLoading ? (
            <div className="w-full h-full flex items-center justify-center bg-dark-900">
              <Spinner size="lg" />
            </div>
          ) : (
            <KnowledgeGalaxy
              topics={topics}
              onTopicClick={handleTopicClick}
              selectedTopicId={selectedTopic?.id}
            />
          )}

          {/* Topic detail panel */}
          <AnimatePresence>
            {selectedTopic && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="absolute top-4 right-4 w-80"
              >
                <Card className="glass-effect p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        {selectedTopic.name}
                      </h3>
                      <Badge
                        variant={
                          selectedTopic.importance > 7
                            ? 'danger'
                            : selectedTopic.importance > 4
                            ? 'warning'
                            : 'default'
                        }
                      >
                        Importance: {selectedTopic.importance}/10
                      </Badge>
                    </div>
                    <button
                      onClick={() => setSelectedTopic(null)}
                      className="p-1 hover:bg-dark-700 rounded-lg transition-colors"
                    >
                      <X className="w-5 h-5 text-dark-400" />
                    </button>
                  </div>

                  <p className="text-dark-300 text-sm mb-4">
                    {selectedTopic.description || 'No description available'}
                  </p>

                  <div className="space-y-3 mb-4">
                    <div className="flex items-center gap-3 text-sm">
                      <div className="p-2 rounded-lg bg-accent-purple/20">
                        <BookOpen className="w-4 h-4 text-accent-purple" />
                      </div>
                      <div>
                        <p className="text-dark-400">Slides</p>
                        <p className="text-white font-medium">
                          {selectedTopic.slideCount || 0} slides cover this topic
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-sm">
                      <div className="p-2 rounded-lg bg-accent-cyan/20">
                        <Target className="w-4 h-4 text-accent-cyan" />
                      </div>
                      <div>
                        <p className="text-dark-400">Questions</p>
                        <p className="text-white font-medium">
                          {selectedTopic.questionCount || 0} questions available
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-sm">
                      <div className="p-2 rounded-lg bg-status-success/20">
                        <TrendingUp className="w-4 h-4 text-status-success" />
                      </div>
                      <div>
                        <p className="text-dark-400">Connections</p>
                        <p className="text-white font-medium">
                          {selectedTopic.connections?.length || 0} related topics
                        </p>
                      </div>
                    </div>
                  </div>

                  {selectedTopic.connections && selectedTopic.connections.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm text-dark-400 mb-2">Related Topics</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedTopic.connections.slice(0, 4).map((connId) => {
                          const connTopic = topics.find((t) => t.id === connId);
                          return connTopic ? (
                            <button
                              key={connId}
                              onClick={() => setSelectedTopic(connTopic)}
                              className="px-2 py-1 text-xs bg-dark-700/50 rounded-lg hover:bg-dark-700 transition-colors text-dark-300"
                            >
                              {connTopic.name}
                            </button>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button variant="primary" size="sm" className="flex-1">
                      Practice
                      <Target className="w-4 h-4 ml-1" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Legend */}
          <div className="absolute bottom-4 left-4">
            <Card className="glass-effect p-3">
              <p className="text-xs text-dark-400 mb-2">Node Size = Importance</p>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded-full bg-status-success" />
                  <span className="text-xs text-dark-300">Low</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-4 h-4 rounded-full bg-status-warning" />
                  <span className="text-xs text-dark-300">Medium</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-5 h-5 rounded-full bg-status-error" />
                  <span className="text-xs text-dark-300">High</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
