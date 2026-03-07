'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Plus,
  Search,
  Target,
  Clock,
  Award,
  ChevronRight,
  Filter,
  Calendar,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Card, Button, Input, Badge, DifficultyBadge, Spinner } from '@/components/ui';
import { useMockTestStore, MockAttempt } from '@/lib/stores/mockTestStore';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function MockTestsPage() {
  const { mockTests, attempts, fetchMockTests, fetchAttempts, isLoading } = useMockTestStore();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'completed' | 'pending'>('all');

  useEffect(() => {
    fetchMockTests();
    fetchAttempts();
  }, [fetchMockTests, fetchAttempts]);

  const filteredTests = mockTests.filter((test) => {
    const matchesSearch =
      (test.title || test.name).toLowerCase().includes(search.toLowerCase()) ||
      test.course?.name.toLowerCase().includes(search.toLowerCase());

    if (activeTab === 'completed') {
      return matchesSearch && attempts.some((a: MockAttempt) => a.mockTest?.id === test.id && a.status === 'COMPLETED');
    }
    if (activeTab === 'pending') {
      return matchesSearch && !attempts.some((a: MockAttempt) => a.mockTest?.id === test.id && a.status === 'COMPLETED');
    }
    return matchesSearch;
  });

  const getTestAttempt = (testId: string) => {
    return attempts.find((a: MockAttempt) => a.mockTest?.id === testId);
  };

  return (
    <DashboardLayout>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white">Mock Tests</h1>
            <p className="text-dark-400 mt-1">Practice with AI-generated exams</p>
          </div>
          <Link href="/mock-tests/new">
            <Button variant="primary">
              <Plus className="w-5 h-5 mr-2" />
              Generate Test
            </Button>
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-5">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-accent-purple/20">
                <Target className="w-6 h-6 text-accent-purple" />
              </div>
              <div>
                <p className="text-dark-400 text-sm">Total Tests</p>
                <p className="text-2xl font-bold text-white">{mockTests.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-status-success/20">
                <Award className="w-6 h-6 text-status-success" />
              </div>
              <div>
                <p className="text-dark-400 text-sm">Completed</p>
                <p className="text-2xl font-bold text-white">
                  {attempts.filter((a: MockAttempt) => a.status === 'COMPLETED').length}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-accent-cyan/20">
                <Clock className="w-6 h-6 text-accent-cyan" />
              </div>
              <div>
                <p className="text-dark-400 text-sm">Avg. Score</p>
                <p className="text-2xl font-bold text-white">
                  {attempts.length > 0
                    ? Math.round(
                        attempts.reduce((acc: number, a: MockAttempt) => acc + (a.score || 0), 0) / attempts.length
                      )
                    : 0}
                  %
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search mock tests..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                icon={<Search className="w-5 h-5" />}
              />
            </div>
            <div className="flex gap-2">
              {(['all', 'completed', 'pending'] as const).map((tab) => (
                <Button
                  key={tab}
                  variant={activeTab === tab ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setActiveTab(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Button>
              ))}
            </div>
            <Button variant="outline">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
          </div>
        </Card>

        {/* Tests List */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Spinner size="lg" />
          </div>
        ) : filteredTests.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-dark-700/50 flex items-center justify-center">
              <Target className="w-10 h-10 text-dark-400" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">
              {search ? 'No tests found' : 'No mock tests yet'}
            </h2>
            <p className="text-dark-400 mb-6 max-w-md mx-auto">
              {search
                ? 'Try adjusting your search terms'
                : 'Generate your first AI-powered mock test to start practicing'}
            </p>
            {!search && (
              <Link href="/mock-tests/new">
                <Button variant="primary">
                  <Plus className="w-5 h-5 mr-2" />
                  Generate Your First Test
                </Button>
              </Link>
            )}
          </Card>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-4"
          >
            {filteredTests.map((test) => {
              const attempt = getTestAttempt(test.id);
              const isCompleted = attempt?.status === 'COMPLETED';

              return (
                <motion.div key={test.id} variants={itemVariants}>
                  <Card className="p-5 hover:border-accent-purple/30 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-white text-lg">{test.title || test.name}</h3>
                          <Badge variant={isCompleted ? 'success' : 'default'}>
                            {isCompleted ? 'Completed' : 'Not Started'}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-dark-400">
                          <span className="flex items-center gap-1">
                            <Target className="w-4 h-4" />
                            {test._count?.questions || test.sections?.reduce((acc, s) => acc + (s._count?.questions || 0), 0) || 0} questions
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {test.timeLimit || test.duration} mins
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(test.createdAt).toLocaleDateString()}
                          </span>
                          {test.course && (
                            <Badge variant="info" size="sm">
                              {test.course.name}
                            </Badge>
                          )}
                          <DifficultyBadge difficulty={(test.difficulty as 'EASY' | 'MEDIUM' | 'HARD') || 'MEDIUM'} />
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {isCompleted && attempt?.score !== undefined && (
                          <div className="text-center px-4">
                            <p className="text-2xl font-bold text-accent-purple">{attempt.score}%</p>
                            <p className="text-xs text-dark-400">Score</p>
                          </div>
                        )}
                        <Link
                          href={
                            isCompleted
                              ? `/mock-tests/results/${attempt?.id}`
                              : `/mock-tests/${test.id}/take`
                          }
                        >
                          <Button variant={isCompleted ? 'outline' : 'primary'}>
                            {isCompleted ? 'View Results' : 'Start Test'}
                            <ChevronRight className="w-4 h-4 ml-1" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
