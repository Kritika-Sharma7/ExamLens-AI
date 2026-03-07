'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Palette, Check } from 'lucide-react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout';
import { Card, Button, Input } from '@/components/ui';
import { useCourseStore } from '@/lib/stores/courseStore';

const colorOptions = [
  '#8B5CF6', // Purple
  '#3B82F6', // Blue
  '#06B6D4', // Cyan
  '#10B981', // Green
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#EC4899', // Pink
  '#6366F1', // Indigo
];

export default function NewCoursePage() {
  const router = useRouter();
  const { createCourse, isLoading, error } = useCourseStore();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    code: '',
    color: colorOptions[0],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const course = await createCourse(formData);
    if (course) {
      router.push(`/courses/${course.id}`);
    }
  };

  return (
    <DashboardLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto"
      >
        {/* Back Button */}
        <Link href="/courses" className="inline-flex items-center gap-2 text-dark-400 hover:text-white transition-colors mb-6">
          <ArrowLeft className="w-5 h-5" />
          Back to Courses
        </Link>

        <Card className="p-8">
          <div className="flex items-center gap-4 mb-8">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: formData.color }}
            >
              <BookOpen className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Create New Course</h1>
              <p className="text-dark-400">Set up a new study workspace</p>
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

          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label="Course Name"
              placeholder="e.g., Data Structures and Algorithms"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />

            <Input
              label="Course Code (Optional)"
              placeholder="e.g., CS201"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
            />

            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                Description (Optional)
              </label>
              <textarea
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-xl text-white placeholder-dark-500 focus:outline-none focus:ring-2 focus:ring-accent-purple focus:border-transparent resize-none"
                rows={4}
                placeholder="Add a description for your course..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-200 mb-3">
                <span className="flex items-center gap-2">
                  <Palette className="w-4 h-4" />
                  Choose Color
                </span>
              </label>
              <div className="flex flex-wrap gap-3">
                {colorOptions.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    className="relative w-10 h-10 rounded-xl transition-transform hover:scale-110"
                    style={{ backgroundColor: color }}
                  >
                    {formData.color === color && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <Check className="w-5 h-5 text-white" />
                      </motion.div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="pt-6 border-t border-dark-700">
              <p className="text-sm text-dark-400 mb-3">Preview</p>
              <div
                className="p-4 rounded-xl border border-dark-700/50"
                style={{ backgroundColor: `${formData.color}10` }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-lg"
                    style={{ backgroundColor: formData.color }}
                  >
                    {formData.name.charAt(0) || '?'}
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">
                      {formData.name || 'Course Name'}
                    </h3>
                    <p className="text-sm text-dark-400">
                      {formData.code || 'No code'} • 0 slides
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Link href="/courses">
                <Button variant="ghost" type="button">
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                variant="primary"
                loading={isLoading}
                disabled={!formData.name.trim()}
              >
                Create Course
              </Button>
            </div>
          </form>
        </Card>
      </motion.div>
    </DashboardLayout>
  );
}
