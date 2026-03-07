'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  ArrowLeft,
  Sparkles,
  Clock,
  Target,
  Brain,
  ChevronDown,
  Check,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Card, Button, Input, Badge, Spinner } from '@/components/ui';
import { useCourseStore } from '@/lib/stores/courseStore';
import { useMockTestStore } from '@/lib/stores/mockTestStore';

const difficultyOptions = [
  { value: 'easy', label: 'Easy', description: 'Fundamental concepts' },
  { value: 'medium', label: 'Medium', description: 'Applied concepts' },
  { value: 'hard', label: 'Hard', description: 'Advanced problems' },
  { value: 'mixed', label: 'Mixed', description: 'All difficulty levels' },
];

const questionCounts = [10, 20, 30, 50, 100];
const timeLimits = [15, 30, 45, 60, 90, 120];

export default function NewMockTestPage() {
  const router = useRouter();
  const { courses, fetchCourses } = useCourseStore();
  const { generateMockTest, isLoading, error } = useMockTestStore();
  const [formData, setFormData] = useState({
    title: '',
    courseId: '',
    questionCount: 20,
    timeLimit: 30,
    difficulty: 'mixed',
    selectedTopics: [] as string[],
  });
  const [showCourseDropdown, setShowCourseDropdown] = useState(false);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const selectedCourse = courses.find((c) => c.id === formData.courseId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const mockTest = await generateMockTest(formData.courseId, {
      name: formData.title || `Mock Test - ${selectedCourse?.name}`,
      duration: formData.timeLimit,
      sections: [{
        name: 'Main Section',
        questionCount: formData.questionCount,
        marksPerQuestion: 1,
        // Only send difficulty if not 'mixed'
        difficulty: formData.difficulty !== 'mixed' ? (formData.difficulty.toUpperCase() as 'EASY' | 'MEDIUM' | 'HARD') : undefined,
      }],
    });

    if (mockTest) {
      router.push(`/mock-tests/${mockTest.id}/take`);
    }
  };

  return (
    <DashboardLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto"
      >
        <Link
          href="/mock-tests"
          className="inline-flex items-center gap-2 text-dark-400 hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Mock Tests
        </Link>

        <Card className="p-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-accent-purple to-accent-blue flex items-center justify-center">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Generate Mock Test</h1>
              <p className="text-dark-400">AI will create a personalized exam for you</p>
            </div>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-6 p-4 bg-status-error/10 border border-status-error/20 rounded-lg"
            >
              <p className="text-status-error text-sm">{error}</p>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Course Selection */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                Select Course *
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowCourseDropdown(!showCourseDropdown)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-xl text-left flex items-center justify-between hover:border-dark-600 transition-colors"
                >
                  {selectedCourse ? (
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-semibold"
                        style={{ backgroundColor: selectedCourse.color || '#8B5CF6' }}
                      >
                        {selectedCourse.name.charAt(0)}
                      </div>
                      <span className="text-white">{selectedCourse.name}</span>
                    </div>
                  ) : (
                    <span className="text-dark-500">Choose a course</span>
                  )}
                  <ChevronDown className="w-5 h-5 text-dark-400" />
                </button>

                {showCourseDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute z-10 w-full mt-2 py-2 bg-dark-800 border border-dark-700 rounded-xl shadow-xl max-h-60 overflow-y-auto"
                  >
                    {courses.length === 0 ? (
                      <p className="px-4 py-2 text-dark-400 text-sm">
                        No courses available. Create a course first.
                      </p>
                    ) : (
                      courses.map((course) => (
                        <button
                          key={course.id}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, courseId: course.id });
                            setShowCourseDropdown(false);
                          }}
                          className="w-full px-4 py-2 flex items-center gap-3 hover:bg-dark-700 transition-colors"
                        >
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-semibold"
                            style={{ backgroundColor: course.color || '#8B5CF6' }}
                          >
                            {course.name.charAt(0)}
                          </div>
                          <span className="text-white">{course.name}</span>
                          {formData.courseId === course.id && (
                            <Check className="w-4 h-4 text-accent-purple ml-auto" />
                          )}
                        </button>
                      ))
                    )}
                  </motion.div>
                )}
              </div>
            </div>

            {/* Test Title */}
            <Input
              label="Test Title (Optional)"
              placeholder="e.g., Final Exam Practice"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />

            {/* Question Count */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-3">
                <span className="flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Number of Questions
                </span>
              </label>
              <div className="flex flex-wrap gap-3">
                {questionCounts.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setFormData({ ...formData, questionCount: count })}
                    className={`px-4 py-2 rounded-lg border transition-all ${
                      formData.questionCount === count
                        ? 'bg-accent-purple text-white border-accent-purple'
                        : 'bg-dark-800 text-dark-300 border-dark-700 hover:border-dark-600'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            {/* Time Limit */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-3">
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Time Limit (minutes)
                </span>
              </label>
              <div className="flex flex-wrap gap-3">
                {timeLimits.map((time) => (
                  <button
                    key={time}
                    type="button"
                    onClick={() => setFormData({ ...formData, timeLimit: time })}
                    className={`px-4 py-2 rounded-lg border transition-all ${
                      formData.timeLimit === time
                        ? 'bg-accent-purple text-white border-accent-purple'
                        : 'bg-dark-800 text-dark-300 border-dark-700 hover:border-dark-600'
                    }`}
                  >
                    {time} min
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-3">
                <span className="flex items-center gap-2">
                  <Brain className="w-4 h-4" />
                  Difficulty Level
                </span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {difficultyOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, difficulty: option.value })}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      formData.difficulty === option.value
                        ? 'bg-accent-purple/10 border-accent-purple'
                        : 'bg-dark-800 border-dark-700 hover:border-dark-600'
                    }`}
                  >
                    <p className="font-medium text-white">{option.label}</p>
                    <p className="text-sm text-dark-400">{option.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div className="p-4 bg-dark-800/50 rounded-xl border border-dark-700">
              <p className="text-sm text-dark-400 mb-3">Test Summary</p>
              <div className="flex flex-wrap gap-4">
                <Badge variant="default">
                  <Target className="w-3 h-3 mr-1" />
                  {formData.questionCount} questions
                </Badge>
                <Badge variant="default">
                  <Clock className="w-3 h-3 mr-1" />
                  {formData.timeLimit} minutes
                </Badge>
                <Badge variant={formData.difficulty === 'hard' ? 'danger' : formData.difficulty === 'medium' ? 'warning' : 'success'}>
                  {formData.difficulty.charAt(0).toUpperCase() + formData.difficulty.slice(1)}
                </Badge>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
              <Link href="/mock-tests">
                <Button variant="ghost" type="button">
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                variant="primary"
                loading={isLoading}
                disabled={!formData.courseId}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Test
              </Button>
            </div>
          </form>
        </Card>
      </motion.div>
    </DashboardLayout>
  );
}
