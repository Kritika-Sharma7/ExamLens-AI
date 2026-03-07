import { create } from 'zustand';
import api, { handleApiError } from '@/lib/api';
import { Topic } from './courseStore';

export interface MockTest {
  id: string;
  name: string;
  title?: string; // Alias for name
  description?: string;
  duration: number;
  timeLimit?: number; // Alias for duration
  totalMarks: number;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'MIXED';
  isGenerated: boolean;
  createdAt: string;
  courseId?: string;
  course?: { id: string; name: string; color?: string };
  sections?: MockSection[];
  _count?: {
    sections: number;
    attempts: number;
    questions?: number;
  };
}

export interface MockSection {
  id: string;
  name: string;
  description?: string;
  order: number;
  questions: MockQuestion[];
  _count?: {
    questions: number;
  };
}

export interface MockQuestion {
  id: string;
  questionText: string;
  questionType: 'MCQ' | 'SUBJECTIVE' | 'SHORT_ANSWER' | 'LONG_ANSWER';
  marks: number;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
  topic?: Topic;
  order: number;
}

export interface MockAttempt {
  id: string;
  startedAt: string;
  completedAt?: string;
  score?: number;
  totalMarks?: number;
  timeTaken?: number;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
  mockTest: MockTest;
  responses?: QuestionResponse[];
}

export interface QuestionResponse {
  id: string;
  questionId: string;
  answer?: string;
  isCorrect?: boolean;
  marksAwarded?: number;
  isMarkedForReview: boolean;
  answeredAt?: string;
}

export interface AttemptResults {
  attempt: {
    id: string;
    score: number;
    totalMarks: number;
    percentage: number;
    timeTaken: number;
    completedAt: string;
  };
  topicPerformance: Array<{
    topic: string;
    accuracy: number;
    correctAnswers: number;
    totalQuestions: number;
    marksObtained: number;
    totalMarks: number;
  }>;
  weakAreas: Array<{ topic: string; accuracy: number }>;
  strongAreas: Array<{ topic: string; accuracy: number }>;
  responses: Array<{
    questionId: string;
    questionText: string;
    yourAnswer?: string;
    correctAnswer?: string;
    isCorrect?: boolean;
    marksAwarded?: number;
    totalMarks: number;
    explanation?: string;
    topic?: string;
  }>;
}

interface MockTestState {
  mockTests: MockTest[];
  currentMockTest: MockTest | null;
  currentTest: MockTest | null; // Alias
  currentAttempt: MockAttempt | null;
  userAttempts: MockAttempt[];
  attempts: MockAttempt[]; // Alias for userAttempts
  results: AttemptResults | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchMockTests: (courseId?: string) => Promise<void>;
  fetchMockTest: (mockTestId: string) => Promise<void>;
  generateMockTest: (courseId: string, config: GenerateMockTestConfig) => Promise<MockTest>;
  
  startAttempt: (mockTestId: string) => Promise<MockAttempt>;
  fetchAttempt: (attemptId: string) => Promise<void>;
  fetchAttempts: (courseId?: string) => Promise<void>; // Alias
  saveResponse: (attemptId: string, questionId: string, answer?: string, isMarkedForReview?: boolean) => Promise<void>;
  submitAttempt: (attemptId: string, responses: Array<{ questionId: string; answer?: string }>) => Promise<void>;
  
  fetchAttemptResults: (attemptId: string) => Promise<void>;
  fetchUserAttempts: (courseId?: string) => Promise<void>;
  
  clearError: () => void;
  clearCurrentAttempt: () => void;
}

export interface GenerateMockTestConfig {
  name: string;
  description?: string;
  duration?: number;
  totalMarks?: number;
  sections?: Array<{
    name: string;
    questionCount: number;
    marksPerQuestion: number;
    questionType?: 'MCQ' | 'SUBJECTIVE' | 'SHORT_ANSWER' | 'LONG_ANSWER';
    difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
  }>;
}

export const useMockTestStore = create<MockTestState>((set, get) => ({
  mockTests: [],
  currentMockTest: null,
  currentTest: null,
  currentAttempt: null,
  userAttempts: [],
  attempts: [],
  results: null,
  isLoading: false,
  error: null,

  fetchMockTests: async (courseId?: string) => {
    set({ isLoading: true, error: null });
    try {
      const url = courseId ? `/courses/${courseId}/mock-tests` : '/mock-tests';
      const response = await api.get(url);
      const tests = response.data.data.mockTests.map((t: MockTest) => ({
        ...t,
        title: t.name,
        timeLimit: t.duration,
      }));
      set({ mockTests: tests, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  fetchMockTest: async (mockTestId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/mock-tests/${mockTestId}`);
      const test = response.data.data.mockTest;
      const testWithAliases = {
        ...test,
        title: test.name,
        timeLimit: test.duration,
      };
      set({ currentMockTest: testWithAliases, currentTest: testWithAliases, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  generateMockTest: async (courseId: string, config: GenerateMockTestConfig) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post(`/courses/${courseId}/mock-tests/generate`, config);
      const mockTest = response.data.data.mockTest;
      set((state) => ({
        mockTests: [mockTest, ...state.mockTests],
        currentMockTest: mockTest,
        isLoading: false,
      }));
      return mockTest;
    } catch (error: any) {
      const message = handleApiError(error);
      set({ error: message, isLoading: false });
      throw new Error(message);
    }
  },

  startAttempt: async (mockTestId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post(`/mock-tests/${mockTestId}/start`);
      const attempt = response.data.data.attempt;
      set({ currentAttempt: attempt, isLoading: false });
      return attempt;
    } catch (error: any) {
      const message = handleApiError(error);
      set({ error: message, isLoading: false });
      throw new Error(message);
    }
  },

  fetchAttempt: async (attemptId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/mock-tests/attempts/${attemptId}`);
      set({ currentAttempt: response.data.data.attempt, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  saveResponse: async (attemptId: string, questionId: string, answer?: string, isMarkedForReview?: boolean) => {
    try {
      await api.post(`/mock-tests/attempts/${attemptId}/responses`, {
        questionId,
        answer,
        isMarkedForReview,
      });
      
      set((state) => {
        if (!state.currentAttempt) return state;
        
        const existingResponses = state.currentAttempt.responses || [];
        const existingIndex = existingResponses.findIndex((r) => r.questionId === questionId);
        
        const newResponse: QuestionResponse = {
          id: existingIndex >= 0 ? existingResponses[existingIndex].id : '',
          questionId,
          answer,
          isMarkedForReview: isMarkedForReview ?? false,
          answeredAt: answer ? new Date().toISOString() : undefined,
        };

        const responses = existingIndex >= 0
          ? existingResponses.map((r, i) => (i === existingIndex ? newResponse : r))
          : [...existingResponses, newResponse];

        return {
          currentAttempt: {
            ...state.currentAttempt,
            responses,
          },
        };
      });
    } catch (error: any) {
      console.error('Failed to save response:', error);
    }
  },

  submitAttempt: async (attemptId: string, responses: Array<{ questionId: string; answer?: string }>) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post(`/mock-tests/attempts/${attemptId}/submit`, { responses });
      set({
        currentAttempt: { ...get().currentAttempt!, status: 'COMPLETED' },
        isLoading: false,
      });
    } catch (error: any) {
      const message = handleApiError(error);
      set({ error: message, isLoading: false });
      throw new Error(message);
    }
  },

  fetchAttemptResults: async (attemptId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/mock-tests/attempts/${attemptId}/results`);
      set({ results: response.data.data.results, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  fetchUserAttempts: async (courseId?: string) => {
    set({ isLoading: true, error: null });
    try {
      const url = courseId ? `/mock-tests/attempts?courseId=${courseId}` : '/mock-tests/attempts';
      const response = await api.get(url);
      const attemptsList = response.data.data.attempts || [];
      set({ userAttempts: attemptsList, attempts: attemptsList, isLoading: false });
    } catch (error: any) {
      set({ error: handleApiError(error), isLoading: false });
    }
  },

  // Alias for fetchUserAttempts
  fetchAttempts: async (courseId?: string) => {
    await get().fetchUserAttempts(courseId);
  },

  clearError: () => set({ error: null }),
  clearCurrentAttempt: () => set({ currentAttempt: null, results: null }),
}));
