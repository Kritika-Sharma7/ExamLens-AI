import { create } from 'zustand';
import api, { handleApiError } from '@/lib/api';

export interface Course {
  id: string;
  name: string;
  description?: string;
  code?: string;
  color: string;
  icon?: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    slides: number;
    extractedTopics: number;
    pyqs: number;
    mockTests: number;
  };
}

export interface Topic {
  id: string;
  name: string;
  description?: string;
  importanceScore: number;
  subtopics?: { id: string; name: string }[];
  relatedTo?: Array<{
    toTopic: { id: string; name: string; importanceScore: number };
  }>;
}

export interface Slide {
  id: string;
  fileName: string;
  originalName: string;
  fileSize: number;
  pageCount: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  processedAt?: string;
  createdAt: string;
  _count?: {
    topics: number;
  };
}

export interface SlideChunk {
  id: string;
  pageNumber: number;
  content: string;
  summary?: string;
}

export interface SlideDetails extends Slide {
  slideChunks: SlideChunk[];
  topics: Topic[];
}

export interface PYQ {
  id: string;
  fileName: string;
  originalName: string;
  year?: number;
  examType?: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  processedAt?: string;
  createdAt: string;
  _count?: {
    questions: number;
  };
}

export interface PYQQuestion {
  id: string;
  questionNumber: number;
  questionText: string;
  marks: number;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  topic?: Topic;
  answer?: string;
  explanation?: string;
}

export interface Analytics {
  topicFrequency: Array<{ topic: string; frequency: number; importance: number }>;
  difficultyDistribution: Record<string, number>;
  marksDistribution: Record<string, number>;
  yearlyTrend: Record<string, { total: number; topics: Record<string, number> }>;
  totalTopics: number;
  totalQuestions: number;
}

interface CourseState {
  courses: Course[];
  currentCourse: Course | null;
  currentSlide: SlideDetails | null;
  topics: Topic[];
  slides: Slide[];
  pyqs: PYQ[];
  analytics: Analytics | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchCourses: () => Promise<void>;
  fetchCourse: (courseId: string) => Promise<void>;
  createCourse: (data: Partial<Course>) => Promise<Course>;
  updateCourse: (courseId: string, data: Partial<Course>) => Promise<void>;
  deleteCourse: (courseId: string) => Promise<void>;
  
  fetchTopics: (courseId: string) => Promise<void>;
  fetchSlides: (courseId: string) => Promise<void>;
  fetchSlideDetails: (courseId: string, slideId: string) => Promise<SlideDetails>;
  clearCurrentSlide: () => void;
  uploadSlide: (courseId: string, file: File) => Promise<void>;
  deleteSlide: (courseId: string, slideId: string) => Promise<void>;
  
  fetchPYQs: (courseId: string) => Promise<void>;
  uploadPYQ: (courseId: string, file: File, metadata?: { year?: number; examType?: string }) => Promise<void>;
  deletePYQ: (courseId: string, pyqId: string) => Promise<void>;
  fetchPYQAnalysis: (courseId: string) => Promise<void>;
  
  fetchAnalytics: (courseId: string) => Promise<void>;
  clearError: () => void;
}

export const useCourseStore = create<CourseState>((set, get) => ({
  courses: [],
  currentCourse: null,
  currentSlide: null,
  topics: [],
  slides: [],
  pyqs: [],
  analytics: null,
  isLoading: false,
  error: null,

  fetchCourses: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/courses');
      set({ courses: response.data.data.courses, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  fetchCourse: async (courseId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/courses/${courseId}`);
      set({ currentCourse: response.data.data.course, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  createCourse: async (data: Partial<Course>) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/courses', data);
      const course = response.data.data.course;
      set((state) => ({
        courses: [course, ...state.courses],
        isLoading: false,
      }));
      return course;
    } catch (error: any) {
      const message = handleApiError(error);
      set({ error: message, isLoading: false });
      throw new Error(message);
    }
  },

  updateCourse: async (courseId: string, data: Partial<Course>) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/courses/${courseId}`, data);
      const updatedCourse = response.data.data.course;
      set((state) => ({
        courses: state.courses.map((c) => (c.id === courseId ? updatedCourse : c)),
        currentCourse: state.currentCourse?.id === courseId ? updatedCourse : state.currentCourse,
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  deleteCourse: async (courseId: string) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/courses/${courseId}`);
      set((state) => ({
        courses: state.courses.filter((c) => c.id !== courseId),
        currentCourse: state.currentCourse?.id === courseId ? null : state.currentCourse,
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  fetchTopics: async (courseId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/courses/${courseId}/topics`);
      set({ topics: response.data.data.topics, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  fetchSlides: async (courseId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/courses/${courseId}/slides`);
      set({ slides: response.data.data.slides, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  fetchSlideDetails: async (courseId: string, slideId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/courses/${courseId}/slides/${slideId}`);
      const slide = response.data.data.slide;
      set({ currentSlide: slide, isLoading: false });
      return slide;
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
      throw error;
    }
  },

  clearCurrentSlide: () => {
    set({ currentSlide: null });
  },

  uploadSlide: async (courseId: string, file: File) => {
    set({ isLoading: true, error: null });
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await api.post(`/courses/${courseId}/slides`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      const slide = response.data.data.slide;
      set((state) => ({
        slides: [slide, ...state.slides],
        isLoading: false,
      }));
    } catch (error: any) {
      const message = handleApiError(error);
      set({ error: message, isLoading: false });
      throw new Error(message);
    }
  },

  deleteSlide: async (courseId: string, slideId: string) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/courses/${courseId}/slides/${slideId}`);
      set((state) => ({
        slides: state.slides.filter((s) => s.id !== slideId),
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  fetchPYQs: async (courseId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/courses/${courseId}/pyqs`);
      set({ pyqs: response.data.data.pyqs, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  uploadPYQ: async (courseId: string, file: File, metadata?: { year?: number; examType?: string }) => {
    set({ isLoading: true, error: null });
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (metadata?.year) formData.append('year', metadata.year.toString());
      if (metadata?.examType) formData.append('examType', metadata.examType);
      
      const response = await api.post(`/courses/${courseId}/pyqs`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      const pyq = response.data.data.pyq;
      set((state) => ({
        pyqs: [pyq, ...state.pyqs],
        isLoading: false,
      }));
    } catch (error: any) {
      const message = handleApiError(error);
      set({ error: message, isLoading: false });
      throw new Error(message);
    }
  },

  deletePYQ: async (courseId: string, pyqId: string) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/courses/${courseId}/pyqs/${pyqId}`);
      set((state) => ({
        pyqs: state.pyqs.filter((p) => p.id !== pyqId),
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  fetchPYQAnalysis: async (courseId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/courses/${courseId}/pyqs/analysis`);
      set({ analytics: response.data.data.analysis, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  fetchAnalytics: async (courseId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/courses/${courseId}/analytics`);
      set({ analytics: response.data.data.analytics, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
