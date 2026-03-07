'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  BookOpen,
  FileText,
  Target,
  TrendingUp,
  Clock,
  ArrowRight,
  Plus,
  ChevronRight,
  Zap,
  Brain,
  Award,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Card, Button, Badge, Spinner } from '@/components/ui';
import { useCourseStore } from '@/lib/stores/courseStore';
import { useAuthStore } from '@/lib/stores/authStore';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down';
  color: string;
}

const StatCard = ({ icon, label, value, change, trend, color }: StatCardProps) => (
  <motion.div variants={itemVariants}>
    <Card className="relative overflow-hidden p-6 h-full">
      <div className={`absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full opacity-10 ${color}`} />
      <div className="relative">
        <div className={`inline-flex p-3 rounded-xl ${color} bg-opacity-20 mb-4`}>
          {icon}
        </div>
        <p className="text-dark-400 text-sm mb-1">{label}</p>
        <p className="text-3xl font-bold text-white">{value}</p>
        {change && (
          <p className={`text-sm mt-2 ${trend === 'up' ? 'text-status-success' : 'text-status-error'}`}>
            {trend === 'up' ? '↑' : '↓'} {change} from last week
          </p>
        )}
      </div>
    </Card>
  </motion.div>
);

interface RecentItemProps {
  title: string;
  subtitle: string;
  time: string;
  icon: React.ReactNode;
  href: string;
}

const RecentItem = ({ title, subtitle, time, icon, href }: RecentItemProps) => (
  <Link href={href}>
    <motion.div
      whileHover={{ x: 4 }}
      className="flex items-center gap-4 p-4 rounded-xl hover:bg-dark-700/50 transition-colors group"
    >
      <div className="p-3 rounded-xl bg-dark-700/50 text-accent-purple">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-white truncate">{title}</p>
        <p className="text-sm text-dark-400 truncate">{subtitle}</p>
      </div>
      <div className="text-right">
        <p className="text-xs text-dark-400">{time}</p>
        <ChevronRight className="w-5 h-5 text-dark-500 group-hover:text-accent-purple transition-colors mt-1 ml-auto" />
      </div>
    </motion.div>
  </Link>
);

interface QuickActionProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  href: string;
  color: string;
}

const QuickAction = ({ icon, label, description, href, color }: QuickActionProps) => (
  <Link href={href}>
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="p-6 rounded-xl bg-dark-800/50 border border-dark-700/50 hover:border-accent-purple/30 transition-all group"
    >
      <div className={`inline-flex p-3 rounded-xl ${color} bg-opacity-20 mb-4`}>
        {icon}
      </div>
      <h3 className="font-semibold text-white mb-1 group-hover:text-accent-purple transition-colors">
        {label}
      </h3>
      <p className="text-sm text-dark-400">{description}</p>
    </motion.div>
  </Link>
);

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { courses, fetchCourses, isLoading } = useCourseStore();

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const stats = [
    {
      icon: <BookOpen className="w-6 h-6 text-accent-purple" />,
      label: 'Active Courses',
      value: courses.length,
      change: '12%',
      trend: 'up' as const,
      color: 'bg-accent-purple',
    },
    {
      icon: <FileText className="w-6 h-6 text-accent-blue" />,
      label: 'Slides Uploaded',
      value: courses.reduce((acc, c) => acc + (c._count?.slides || 0), 0),
      change: '8%',
      trend: 'up' as const,
      color: 'bg-accent-blue',
    },
    {
      icon: <Target className="w-6 h-6 text-accent-cyan" />,
      label: 'Mock Tests Taken',
      value: 24,
      change: '15%',
      trend: 'up' as const,
      color: 'bg-accent-cyan',
    },
    {
      icon: <TrendingUp className="w-6 h-6 text-status-success" />,
      label: 'Average Score',
      value: '78%',
      change: '5%',
      trend: 'up' as const,
      color: 'bg-status-success',
    },
  ];

  const quickActions = [
    {
      icon: <Plus className="w-6 h-6 text-accent-purple" />,
      label: 'Create Course',
      description: 'Start a new study workspace',
      href: '/courses/new',
      color: 'bg-accent-purple',
    },
    {
      icon: <FileText className="w-6 h-6 text-accent-blue" />,
      label: 'Upload Slides',
      description: 'Add lecture materials',
      href: '/courses',
      color: 'bg-accent-blue',
    },
    {
      icon: <Zap className="w-6 h-6 text-accent-cyan" />,
      label: 'Generate Test',
      description: 'Create AI-powered mock exam',
      href: '/mock-tests/new',
      color: 'bg-accent-cyan',
    },
    {
      icon: <Brain className="w-6 h-6 text-accent-pink" />,
      label: 'Knowledge Galaxy',
      description: 'Explore topic connections',
      href: '/analytics/galaxy',
      color: 'bg-accent-pink',
    },
  ];

  const recentActivity = [
    {
      title: 'Data Structures Final Review',
      subtitle: '15 topics extracted',
      time: '2 hours ago',
      icon: <FileText className="w-5 h-5" />,
      href: '/courses/1',
    },
    {
      title: 'Algorithms Mock Test',
      subtitle: 'Score: 85%',
      time: '5 hours ago',
      icon: <Target className="w-5 h-5" />,
      href: '/mock-tests/results/1',
    },
    {
      title: 'Database Management PYQs',
      subtitle: '20 questions analyzed',
      time: 'Yesterday',
      icon: <Award className="w-5 h-5" />,
      href: '/courses/2/pyqs',
    },
  ];

  return (
    <DashboardLayout>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-8"
      >
        {/* Header */}
        <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white">
              Welcome back, {user?.name?.split(' ')[0] || 'Student'}!
            </h1>
            <p className="text-dark-400 mt-1">
              Here&apos;s what&apos;s happening with your studies today.
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" size="sm">
              <Clock className="w-4 h-4 mr-2" />
              Study Timer
            </Button>
            <Link href="/courses/new">
              <Button variant="primary" size="sm">
                <Plus className="w-4 h-4 mr-2" />
                New Course
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <StatCard key={index} {...stat} />
          ))}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white">Quick Actions</h2>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {quickActions.map((action, index) => (
                  <QuickAction key={index} {...action} />
                ))}
              </div>
            </Card>
          </motion.div>

          {/* Recent Activity */}
          <motion.div variants={itemVariants}>
            <Card className="p-6 h-full">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">Recent Activity</h2>
                <Link href="/activity" className="text-sm text-accent-purple hover:underline">
                  View all
                </Link>
              </div>
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Spinner size="lg" />
                </div>
              ) : (
                <div className="space-y-2">
                  {recentActivity.map((item, index) => (
                    <RecentItem key={index} {...item} />
                  ))}
                </div>
              )}
            </Card>
          </motion.div>
        </div>

        {/* Courses Section */}
        <motion.div variants={itemVariants}>
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white">Your Courses</h2>
              <Link href="/courses">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-12">
                <Spinner size="lg" />
              </div>
            ) : courses.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-dark-700/50 flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-dark-400" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2">No courses yet</h3>
                <p className="text-dark-400 mb-4">Create your first course to get started</p>
                <Link href="/courses/new">
                  <Button variant="primary">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Course
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {courses.slice(0, 6).map((course) => (
                  <Link key={course.id} href={`/courses/${course.id}`}>
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      className="p-5 rounded-xl bg-dark-700/30 border border-dark-700/50 hover:border-accent-purple/30 transition-all"
                    >
                      <div
                        className="w-10 h-10 rounded-lg mb-4 flex items-center justify-center text-white font-semibold"
                        style={{ backgroundColor: course.color || '#8B5CF6' }}
                      >
                        {course.name.charAt(0)}
                      </div>
                      <h3 className="font-semibold text-white mb-1 truncate">{course.name}</h3>
                      <p className="text-sm text-dark-400 truncate mb-3">
                        {course.description || 'No description'}
                      </p>
                      <div className="flex items-center gap-3">
                        <Badge variant="default" size="sm">
                          {course._count?.slides || 0} slides
                        </Badge>
                        <Badge variant="info" size="sm">
                          {course._count?.pyqs || 0} PYQs
                        </Badge>
                      </div>
                    </motion.div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </motion.div>

        {/* Study Streak Banner */}
        <motion.div variants={itemVariants}>
          <Card className="p-6 bg-gradient-to-r from-accent-purple/20 to-accent-blue/20 border-accent-purple/30">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="flex-shrink-0">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-accent-purple to-accent-blue flex items-center justify-center">
                  <Zap className="w-10 h-10 text-white" />
                </div>
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h3 className="text-xl font-bold text-white mb-1">7 Day Study Streak!</h3>
                <p className="text-dark-300">
                  Keep up the momentum! Complete today&apos;s study goal to maintain your streak.
                </p>
              </div>
              <Link href="/mock-tests/new">
                <Button variant="primary" size="lg">
                  Continue Studying
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
          </Card>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
