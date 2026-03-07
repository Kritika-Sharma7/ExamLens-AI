'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  ArrowLeft,
  FileText,
  Brain,
  ClipboardList,
  BarChart3,
  Upload,
  Plus,
  Trash2,
  Eye,
  Download,
  ChevronRight,
  Search,
  Filter,
  Sparkles,
  Lightbulb,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Card, Button, Input, Badge, Modal, FileUpload, Spinner, DifficultyBadge } from '@/components/ui';
import { useCourseStore, SlideDetails } from '@/lib/stores/courseStore';

type TabType = 'slides' | 'topics' | 'pyqs' | 'analytics';

const tabs = [
  { id: 'slides' as TabType, label: 'Slides', icon: FileText },
  { id: 'topics' as TabType, label: 'Topics', icon: Brain },
  { id: 'pyqs' as TabType, label: 'PYQs', icon: ClipboardList },
  { id: 'analytics' as TabType, label: 'Analytics', icon: BarChart3 },
];

export default function CourseDetailPage() {
  const params = useParams();
  const courseId = params.id as string;
  const {
    currentCourse,
    currentSlide,
    slides,
    topics,
    pyqs,
    analytics,
    fetchCourse,
    fetchSlides,
    fetchSlideDetails,
    clearCurrentSlide,
    fetchTopics,
    fetchPYQs,
    fetchPYQAnalysis,
    uploadSlide,
    uploadPYQ,
    deleteSlide,
    deletePYQ,
    isLoading,
  } = useCourseStore();

  const [activeTab, setActiveTab] = useState<TabType>('slides');
  const [uploadModal, setUploadModal] = useState<{ open: boolean; type: 'slide' | 'pyq' }>({
    open: false,
    type: 'slide',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; type: 'slide' | 'pyq'; id: string | null }>({
    open: false,
    type: 'slide',
    id: null,
  });
  const [slideDetailModal, setSlideDetailModal] = useState(false);
  const [selectedPage, setSelectedPage] = useState(0);

  const handleViewSlide = async (slideId: string) => {
    try {
      await fetchSlideDetails(courseId, slideId);
      setSelectedPage(0);
      setSlideDetailModal(true);
    } catch (error) {
      console.error('Failed to fetch slide details:', error);
    }
  };

  const handleCloseSlideDetail = () => {
    setSlideDetailModal(false);
    clearCurrentSlide();
  };

  useEffect(() => {
    if (courseId) {
      fetchCourse(courseId);
      fetchSlides(courseId);
      fetchTopics(courseId);
      fetchPYQs(courseId);
      fetchPYQAnalysis(courseId);
    }
  }, [courseId, fetchCourse, fetchSlides, fetchTopics, fetchPYQs, fetchPYQAnalysis]);

  const handleFileUpload = async (files: File[]) => {
    if (files.length === 0) return;

    for (const file of files) {
      if (uploadModal.type === 'slide') {
        await uploadSlide(courseId, file);
      } else {
        await uploadPYQ(courseId, file, { year: new Date().getFullYear() });
      }
    }
    setUploadModal({ open: false, type: 'slide' });
  };

  const handleDelete = async () => {
    if (deleteModal.id) {
      if (deleteModal.type === 'slide') {
        await deleteSlide(courseId, deleteModal.id);
      } else {
        await deletePYQ(courseId, deleteModal.id);
      }
      setDeleteModal({ open: false, type: 'slide', id: null });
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

  if (!currentCourse) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <h2 className="text-xl font-semibold text-white mb-2">Course not found</h2>
          <p className="text-dark-400 mb-6">The course you&apos;re looking for doesn&apos;t exist.</p>
          <Link href="/courses">
            <Button variant="primary">Back to Courses</Button>
          </Link>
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
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 text-dark-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </Link>
          <div className="flex-1 flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-xl flex-shrink-0"
              style={{ backgroundColor: currentCourse.color || '#8B5CF6' }}
            >
              {currentCourse.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-white truncate">{currentCourse.name}</h1>
              <p className="text-dark-400 truncate">
                {currentCourse.code && `${currentCourse.code} • `}
                {slides.length} slides • {topics.length} topics • {pyqs.length} PYQs
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Link href={`/courses/${courseId}/insights`}>
              <Button variant="ghost">
                <Lightbulb className="w-4 h-4 mr-2" />
                AI Insights
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => setUploadModal({ open: true, type: 'pyq' })}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add PYQ
            </Button>
            <Button
              variant="primary"
              onClick={() => setUploadModal({ open: true, type: 'slide' })}
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload Slides
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Card className="p-2">
          <div className="flex gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  activeTab === tab.id
                    ? 'bg-accent-purple text-white'
                    : 'text-dark-400 hover:text-white hover:bg-dark-700/50'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                {tab.label}
              </button>
            ))}
          </div>
        </Card>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'slides' && (
            <motion.div
              key="slides"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <SlidesTab
                slides={slides.map(s => ({ ...s, title: s.originalName, filename: s.fileName, status: s.status.toLowerCase() }))}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                onUpload={() => setUploadModal({ open: true, type: 'slide' })}
                onDelete={(id) => setDeleteModal({ open: true, type: 'slide', id })}
                onProcess={() => {}}
                onView={handleViewSlide}
                isLoading={isLoading}
              />
            </motion.div>
          )}

          {activeTab === 'topics' && (
            <motion.div
              key="topics"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <TopicsTab topics={topics.map(t => ({ ...t, importance: t.importanceScore }))} />
            </motion.div>
          )}

          {activeTab === 'pyqs' && (
            <motion.div
              key="pyqs"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <PYQsTab
                pyqs={pyqs.map(p => ({ ...p, title: p.originalName, year: String(p.year || ''), filename: p.fileName }))}
                courseId={courseId}
                onUpload={() => setUploadModal({ open: true, type: 'pyq' })}
                onDelete={(id) => setDeleteModal({ open: true, type: 'pyq', id })}
                isLoading={isLoading}
              />
            </motion.div>
          )}

          {activeTab === 'analytics' && (
            <motion.div
              key="analytics"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AnalyticsTab analytics={analytics} topics={topics.map(t => ({ ...t, importance: t.importanceScore }))} courseId={courseId} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Upload Modal */}
        <Modal
          isOpen={uploadModal.open}
          onClose={() => setUploadModal({ open: false, type: 'slide' })}
          title={uploadModal.type === 'slide' ? 'Upload Slides' : 'Upload PYQ Paper'}
          size="md"
        >
          <FileUpload
            accept=".pdf"
            multiple={uploadModal.type === 'slide'}
            onUpload={handleFileUpload}
            description={
              uploadModal.type === 'slide'
                ? 'Upload PDF lecture slides. AI will extract topics automatically.'
                : 'Upload a past year question paper in PDF format.'
            }
          />
        </Modal>

        {/* Delete Modal */}
        <Modal
          isOpen={deleteModal.open}
          onClose={() => setDeleteModal({ open: false, type: 'slide', id: null })}
          title={`Delete ${deleteModal.type === 'slide' ? 'Slide' : 'PYQ'}`}
          size="sm"
        >
          <p className="text-dark-300 mb-6">
            Are you sure you want to delete this {deleteModal.type}? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <Button
              variant="ghost"
              onClick={() => setDeleteModal({ open: false, type: 'slide', id: null })}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete
            </Button>
          </div>
        </Modal>

        {/* Slide Detail Modal */}
        <Modal
          isOpen={slideDetailModal}
          onClose={handleCloseSlideDetail}
          title={currentSlide?.originalName || 'Slide Details'}
          size="xl"
        >
          {currentSlide ? (
            <div className="space-y-6">
              {/* Slide Info */}
              <div className="flex items-center gap-4 p-4 bg-dark-800 rounded-lg">
                <div className="w-12 h-12 rounded-lg bg-accent-purple/20 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-accent-purple" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-white">{currentSlide.originalName}</h3>
                  <p className="text-sm text-dark-400">
                    {currentSlide.pageCount} pages • Processed {currentSlide.processedAt ? new Date(currentSlide.processedAt).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Page Navigation */}
              {currentSlide.slideChunks && currentSlide.slideChunks.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-white">Page Content</h4>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedPage(Math.max(0, selectedPage - 1))}
                        disabled={selectedPage === 0}
                      >
                        Previous
                      </Button>
                      <span className="text-dark-400 text-sm">
                        Page {selectedPage + 1} of {currentSlide.slideChunks.length}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedPage(Math.min(currentSlide.slideChunks.length - 1, selectedPage + 1))}
                        disabled={selectedPage === currentSlide.slideChunks.length - 1}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                  <div className="p-4 bg-dark-800 rounded-lg max-h-64 overflow-y-auto">
                    <p className="text-dark-200 whitespace-pre-wrap text-sm leading-relaxed">
                      {currentSlide.slideChunks[selectedPage]?.content || 'No content available'}
                    </p>
                  </div>
                </div>
              )}

              {/* Extracted Topics */}
              {currentSlide.topics && currentSlide.topics.length > 0 && (
                <div>
                  <h4 className="font-medium text-white mb-3">Extracted Topics ({currentSlide.topics.length})</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {currentSlide.topics.map((topic) => (
                      <div key={topic.id} className="p-3 bg-dark-800 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-white text-sm">{topic.name}</span>
                          <Badge variant={topic.importanceScore > 0.7 ? 'danger' : topic.importanceScore > 0.4 ? 'warning' : 'default'} size="sm">
                            {Math.round(topic.importanceScore * 10)}/10
                          </Badge>
                        </div>
                        {topic.description && (
                          <p className="text-xs text-dark-400 line-clamp-2">{topic.description}</p>
                        )}
                        {topic.subtopics && topic.subtopics.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {topic.subtopics.slice(0, 3).map((sub) => (
                              <Badge key={sub.id} variant="default" size="sm">{sub.name}</Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center py-12">
              <Spinner size="lg" />
            </div>
          )}
        </Modal>
      </motion.div>
    </DashboardLayout>
  );
}

// Slides Tab Component
interface SlidesTabProps {
  slides: Array<{
    id: string;
    title: string;
    filename: string;
    status: string;
    pageCount?: number;
    createdAt: string;
  }>;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onUpload: () => void;
  onDelete: (id: string) => void;
  onProcess: (id: string) => void;
  onView: (id: string) => void;
  isLoading: boolean;
}

const SlidesTab = ({ slides, searchQuery, setSearchQuery, onUpload, onDelete, onProcess, onView, isLoading }: SlidesTabProps) => {
  const filteredSlides = slides.filter(
    (slide) =>
      slide.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      slide.filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search slides..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="w-5 h-5" />}
          />
        </div>
        <Button variant="outline">
          <Filter className="w-4 h-4 mr-2" />
          Filter
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : filteredSlides.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-dark-700/50 flex items-center justify-center">
            <FileText className="w-8 h-8 text-dark-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No slides yet</h3>
          <p className="text-dark-400 mb-4">Upload your lecture slides to extract topics</p>
          <Button variant="primary" onClick={onUpload}>
            <Upload className="w-4 h-4 mr-2" />
            Upload Slides
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredSlides.map((slide) => (
            <Card 
              key={slide.id} 
              className="p-4 cursor-pointer hover:border-accent-purple/50 transition-all"
              onClick={() => slide.status === 'completed' && onView(slide.id)}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-accent-purple/20 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-6 h-6 text-accent-purple" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white truncate">{slide.title}</h3>
                  <p className="text-sm text-dark-400">
                    {slide.pageCount ? `${slide.pageCount} pages • ` : ''}
                    {new Date(slide.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge
                  variant={
                    slide.status === 'completed'
                      ? 'success'
                      : slide.status === 'processing'
                      ? 'warning'
                      : 'default'
                  }
                >
                  {slide.status}
                </Badge>
                <div className="flex gap-2">
                  {slide.status === 'pending' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => { e.stopPropagation(); onProcess(slide.id); }}
                    >
                      <Sparkles className="w-4 h-4 mr-1" />
                      Process
                    </Button>
                  )}
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={(e) => { e.stopPropagation(); slide.status === 'completed' && onView(slide.id); }}
                    disabled={slide.status !== 'completed'}
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => { e.stopPropagation(); onDelete(slide.id); }}
                  >
                    <Trash2 className="w-4 h-4 text-status-error" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// Topics Tab Component  
interface TopicsTabProps {
  topics: Array<{
    id: string;
    name: string;
    description?: string;
    importance: number;
    subtopics?: Array<{ id: string; name: string }>;
  }>;
}

const TopicsTab = ({ topics }: TopicsTabProps) => {
  if (topics.length === 0) {
    return (
      <Card className="p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-dark-700/50 flex items-center justify-center">
          <Brain className="w-8 h-8 text-dark-400" />
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">No topics extracted yet</h3>
        <p className="text-dark-400">Upload and process slides to extract topics automatically</p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {topics.map((topic) => (
        <Card key={topic.id} className="p-5 hover:border-accent-purple/30 transition-colors">
          <div className="flex items-start justify-between mb-3">
            <h3 className="font-semibold text-white">{topic.name}</h3>
            <Badge variant={topic.importance > 7 ? 'danger' : topic.importance > 4 ? 'warning' : 'default'}>
              {topic.importance}/10
            </Badge>
          </div>
          <p className="text-sm text-dark-400 mb-4 line-clamp-2">
            {topic.description || 'No description'}
          </p>
          {topic.subtopics && topic.subtopics.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {topic.subtopics.slice(0, 3).map((sub) => (
                <Badge key={sub.id} variant="default" size="sm">
                  {sub.name}
                </Badge>
              ))}
              {topic.subtopics.length > 3 && (
                <Badge variant="default" size="sm">
                  +{topic.subtopics.length - 3} more
                </Badge>
              )}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
};

// PYQs Tab Component
interface PYQsTabProps {
  pyqs: Array<{
    id: string;
    title: string;
    year: string;
    examType?: string;
    filename: string;
    _count?: { questions?: number };
    createdAt: string;
  }>;
  courseId: string;
  onUpload: () => void;
  onDelete: (id: string) => void;
  isLoading: boolean;
}

const PYQsTab = ({ pyqs, courseId, onUpload, onDelete, isLoading }: PYQsTabProps) => {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (pyqs.length === 0) {
    return (
      <Card className="p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-dark-700/50 flex items-center justify-center">
          <ClipboardList className="w-8 h-8 text-dark-400" />
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">No PYQs uploaded yet</h3>
        <p className="text-dark-400 mb-4">Upload past year question papers for AI analysis</p>
        <Button variant="primary" onClick={onUpload}>
          <Plus className="w-4 h-4 mr-2" />
          Upload PYQ
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {pyqs.map((pyq) => (
        <Card key={pyq.id} className="p-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-accent-cyan/20 flex items-center justify-center flex-shrink-0">
              <ClipboardList className="w-6 h-6 text-accent-cyan" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-white truncate">{pyq.title}</h3>
              <p className="text-sm text-dark-400">
                {pyq.year} {pyq.examType && `• ${pyq.examType}`} • {pyq._count?.questions || 0} questions
              </p>
            </div>
            <Link href={`/courses/${courseId}/pyqs/${pyq.id}`}>
              <Button variant="ghost" size="sm">
                View Details
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
            <Button variant="ghost" size="icon" onClick={() => onDelete(pyq.id)}>
              <Trash2 className="w-4 h-4 text-status-error" />
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
};

// Analytics Tab Component
interface AnalyticsTabProps {
  analytics: {
    topicFrequency?: Array<{ topic: string; frequency: number; importance: number }>;
    yearlyTrend?: Record<string, { total: number; topics: Record<string, number> }>;
    difficultyDistribution?: Record<string, number>;
  } | null;
  topics: Array<{ id: string; name: string; importance: number }>;
  courseId: string;
}

const AnalyticsTab = ({ analytics, topics, courseId }: AnalyticsTabProps) => {
  if (!analytics || topics.length === 0) {
    return (
      <Card className="p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-dark-700/50 flex items-center justify-center">
          <BarChart3 className="w-8 h-8 text-dark-400" />
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">No analytics available</h3>
        <p className="text-dark-400">Upload slides and PYQs to generate insights</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* AI Insights Banner */}
      <Card className="p-6 bg-gradient-to-r from-accent-purple/20 to-accent-blue/20 border-accent-purple/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-accent-purple/30 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-accent-purple" />
            </div>
            <div>
              <h3 className="font-semibold text-white">AI-Powered Insights Available</h3>
              <p className="text-sm text-dark-400">Get exam predictions, visual explanations, and personalized study plans</p>
            </div>
          </div>
          <Link href={`/courses/${courseId}/insights`}>
            <Button variant="primary">
              View Insights
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Topic Importance</h3>
        <div className="space-y-4">
          {topics.slice(0, 8).map((topic) => (
            <div key={topic.id}>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-dark-300">{topic.name}</span>
                <span className="text-sm text-dark-400">{topic.importance * 10}%</span>
              </div>
              <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${topic.importance * 10}%` }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="h-full bg-gradient-to-r from-accent-purple to-accent-blue rounded-full"
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Difficulty Distribution</h3>
        {analytics.difficultyDistribution ? (
          <div className="space-y-4">
            <DifficultyBar label="Easy" value={analytics.difficultyDistribution.easy} color="bg-status-success" />
            <DifficultyBar label="Medium" value={analytics.difficultyDistribution.medium} color="bg-status-warning" />
            <DifficultyBar label="Hard" value={analytics.difficultyDistribution.hard} color="bg-status-error" />
          </div>
        ) : (
          <p className="text-dark-400 text-center py-8">Process PYQs to see difficulty distribution</p>
        )}
      </Card>
      </div>
    </div>
  );
};

const DifficultyBar = ({ label, value, color }: { label: string; value: number; color: string }) => (
  <div>
    <div className="flex justify-between mb-1">
      <span className="text-sm text-dark-300">{label}</span>
      <span className="text-sm text-dark-400">{value}%</span>
    </div>
    <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className={`h-full ${color} rounded-full`}
      />
    </div>
  </div>
);
