'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  Plus,
  Search,
  BookOpen,
  FileText,
  MoreVertical,
  Edit2,
  Trash2,
  Grid3X3,
  List,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Card, Button, Input, Badge, Modal, Spinner } from '@/components/ui';
import { useCourseStore } from '@/lib/stores/courseStore';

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

interface CourseCardProps {
  course: {
    id: string;
    name: string;
    description?: string;
    color?: string;
    _count?: {
      slides?: number;
      pyqs?: number;
    };
    createdAt: string;
  };
  view: 'grid' | 'list';
  onDelete: (id: string) => void;
}

const CourseCard = ({ course, view, onDelete }: CourseCardProps) => {
  const [showMenu, setShowMenu] = useState(false);

  if (view === 'list') {
    return (
      <motion.div
        variants={itemVariants}
        className="flex items-center gap-4 p-4 rounded-xl bg-dark-800/50 border border-dark-700/50 hover:border-accent-purple/30 transition-all"
      >
        <div
          className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-semibold flex-shrink-0"
          style={{ backgroundColor: course.color || '#8B5CF6' }}
        >
          {course.name.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <Link href={`/courses/${course.id}`}>
            <h3 className="font-semibold text-white truncate hover:text-accent-purple transition-colors">
              {course.name}
            </h3>
          </Link>
          <p className="text-sm text-dark-400 truncate">{course.description || 'No description'}</p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant="default" size="sm">
            {course._count?.slides || 0} slides
          </Badge>
          <Badge variant="info" size="sm">
            {course._count?.pyqs || 0} PYQs
          </Badge>
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowMenu(!showMenu)}
            >
              <MoreVertical className="w-5 h-5" />
            </Button>
            <AnimatePresence>
              {showMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-0 top-full mt-2 w-48 py-2 bg-dark-800 border border-dark-700 rounded-xl shadow-xl z-10"
                >
                  <Link
                    href={`/courses/${course.id}/edit`}
                    className="flex items-center gap-2 px-4 py-2 text-dark-200 hover:bg-dark-700 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit Course
                  </Link>
                  <button
                    onClick={() => onDelete(course.id)}
                    className="flex items-center gap-2 px-4 py-2 text-status-error hover:bg-dark-700 transition-colors w-full"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Course
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={itemVariants}
      className="relative group"
    >
      <Link href={`/courses/${course.id}`}>
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="p-6 rounded-xl bg-dark-800/50 border border-dark-700/50 hover:border-accent-purple/30 transition-all h-full"
        >
          <div
            className="w-14 h-14 rounded-xl mb-4 flex items-center justify-center text-white font-bold text-xl"
            style={{ backgroundColor: course.color || '#8B5CF6' }}
          >
            {course.name.charAt(0)}
          </div>
          <h3 className="font-semibold text-white mb-2 truncate group-hover:text-accent-purple transition-colors">
            {course.name}
          </h3>
          <p className="text-sm text-dark-400 line-clamp-2 mb-4">
            {course.description || 'No description'}
          </p>
          <div className="flex items-center gap-2">
            <Badge variant="default" size="sm">
              {course._count?.slides || 0} slides
            </Badge>
            <Badge variant="info" size="sm">
              {course._count?.pyqs || 0} PYQs
            </Badge>
          </div>
        </motion.div>
      </Link>
      <div className="absolute top-4 right-4">
        <Button
          variant="ghost"
          size="icon"
          className="opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => {
            e.preventDefault();
            setShowMenu(!showMenu);
          }}
        >
          <MoreVertical className="w-5 h-5" />
        </Button>
        <AnimatePresence>
          {showMenu && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute right-0 top-full mt-2 w-48 py-2 bg-dark-800 border border-dark-700 rounded-xl shadow-xl z-10"
            >
              <Link
                href={`/courses/${course.id}/edit`}
                className="flex items-center gap-2 px-4 py-2 text-dark-200 hover:bg-dark-700 transition-colors"
              >
                <Edit2 className="w-4 h-4" />
                Edit Course
              </Link>
              <button
                onClick={() => onDelete(course.id)}
                className="flex items-center gap-2 px-4 py-2 text-status-error hover:bg-dark-700 transition-colors w-full"
              >
                <Trash2 className="w-4 h-4" />
                Delete Course
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default function CoursesPage() {
  const { courses, fetchCourses, deleteCourse, isLoading } = useCourseStore();
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; courseId: string | null }>({
    open: false,
    courseId: null,
  });

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const filteredCourses = courses.filter(
    (course) =>
      course.name.toLowerCase().includes(search.toLowerCase()) ||
      course.description?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async () => {
    if (deleteModal.courseId) {
      await deleteCourse(deleteModal.courseId);
      setDeleteModal({ open: false, courseId: null });
    }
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
            <h1 className="text-3xl font-bold text-white">Courses</h1>
            <p className="text-dark-400 mt-1">Manage your study workspaces</p>
          </div>
          <Link href="/courses/new">
            <Button variant="primary">
              <Plus className="w-5 h-5 mr-2" />
              New Course
            </Button>
          </Link>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search courses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                icon={<Search className="w-5 h-5" />}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={view === 'grid' ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => setView('grid')}
              >
                <Grid3X3 className="w-5 h-5" />
              </Button>
              <Button
                variant={view === 'list' ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => setView('list')}
              >
                <List className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </Card>

        {/* Courses */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Spinner size="lg" />
          </div>
        ) : filteredCourses.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-dark-700/50 flex items-center justify-center">
              <BookOpen className="w-10 h-10 text-dark-400" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">
              {search ? 'No courses found' : 'No courses yet'}
            </h2>
            <p className="text-dark-400 mb-6 max-w-md mx-auto">
              {search
                ? 'Try adjusting your search terms'
                : 'Create your first course to start organizing your study materials'}
            </p>
            {!search && (
              <Link href="/courses/new">
                <Button variant="primary">
                  <Plus className="w-5 h-5 mr-2" />
                  Create Your First Course
                </Button>
              </Link>
            )}
          </Card>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className={
              view === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
                : 'space-y-4'
            }
          >
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                view={view}
                onDelete={(id) => setDeleteModal({ open: true, courseId: id })}
              />
            ))}
          </motion.div>
        )}

        {/* Delete Modal */}
        <Modal
          isOpen={deleteModal.open}
          onClose={() => setDeleteModal({ open: false, courseId: null })}
          title="Delete Course"
          size="sm"
        >
          <p className="text-dark-300 mb-6">
            Are you sure you want to delete this course? This action cannot be undone and all associated slides, topics, and PYQs will be permanently removed.
          </p>
          <div className="flex justify-end gap-3">
            <Button
              variant="ghost"
              onClick={() => setDeleteModal({ open: false, courseId: null })}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete Course
            </Button>
          </div>
        </Modal>
      </motion.div>
    </DashboardLayout>
  );
}
