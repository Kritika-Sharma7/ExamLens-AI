import { create } from 'zustand';
import api, { handleApiError } from '@/lib/api';

// Knowledge Graph Types
export interface TopicNode {
  id: string;
  name: string;
  importance: number;
  x?: number;
  y?: number;
}

export interface TopicEdge {
  from: string;
  to: string;
  strength: number;
  type: string;
}

export interface KnowledgeGraph {
  nodes: TopicNode[];
  edges: TopicEdge[];
}

// Exam Readiness Types
export interface ExamReadiness {
  id: string;
  readinessScore: number;
  topicMastery: Record<string, number>;
  strongTopics: string[];
  weakTopics: string[];
  recommendations: string[];
  calculatedAt: string;
}

// Chat Types
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  title: string;
  courseId: string;
  messages: ChatMessage[];
  createdAt: string;
}

// Revision Types
export interface RevisionSession {
  id: string;
  mode: 'QUICK_5' | 'MEDIUM_10' | 'DEEP_30';
  duration: number;
  topics: string[];
  questions: any[];
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

// Slide Explanation Types
export interface SlideExplanation {
  simplified: string;
  analogy: string;
  examTip: string;
  potentialQuestion: string;
  flashcards?: Array<{ front: string; back: string }>;
  mindmap?: any;
}

interface AdvancedState {
  // Knowledge Graph
  knowledgeGraph: KnowledgeGraph | null;
  loadingGraph: boolean;
  
  // Exam Readiness
  examReadiness: ExamReadiness | null;
  readinessTrend: ExamReadiness[];
  loadingReadiness: boolean;
  
  // Chat
  chatSession: ChatSession | null;
  chatSessions: ChatSession[];
  loadingChat: boolean;
  sendingMessage: boolean;
  
  // Revision
  currentRevision: RevisionSession | null;
  revisionHistory: RevisionSession[];
  loadingRevision: boolean;
  
  // Slide Explanation
  slideExplanation: SlideExplanation | null;
  loadingExplanation: boolean;
  
  error: string | null;

  // Actions - Knowledge Graph
  fetchKnowledgeGraph: (courseId: string) => Promise<void>;
  buildKnowledgeGraph: (courseId: string) => Promise<void>;
  
  // Actions - Exam Readiness
  fetchExamReadiness: (courseId: string) => Promise<void>;
  calculateExamReadiness: (courseId: string) => Promise<void>;
  fetchReadinessTrend: (courseId: string) => Promise<void>;
  
  // Actions - Chat
  getChatSession: (courseId: string) => Promise<void>;
  sendChatMessage: (sessionId: string, message: string) => Promise<void>;
  fetchChatHistory: (sessionId: string) => Promise<void>;
  fetchUserChatSessions: () => Promise<void>;
  
  // Actions - Revision
  startRevisionSession: (courseId: string, mode: 'QUICK_5' | 'MEDIUM_10' | 'DEEP_30') => Promise<void>;
  completeRevisionSession: (sessionId: string) => Promise<void>;
  fetchRevisionHistory: () => Promise<void>;
  
  // Actions - Slide Explanation
  explainSlide: (slideId: string, pageNumber: number) => Promise<void>;
  generateFlashcards: (slideId: string) => Promise<void>;
  
  clearError: () => void;
}

export const useAdvancedStore = create<AdvancedState>((set, get) => ({
  // Initial state
  knowledgeGraph: null,
  loadingGraph: false,
  examReadiness: null,
  readinessTrend: [],
  loadingReadiness: false,
  chatSession: null,
  chatSessions: [],
  loadingChat: false,
  sendingMessage: false,
  currentRevision: null,
  revisionHistory: [],
  loadingRevision: false,
  slideExplanation: null,
  loadingExplanation: false,
  error: null,

  // Knowledge Graph Actions
  fetchKnowledgeGraph: async (courseId: string) => {
    set({ loadingGraph: true, error: null });
    try {
      const response = await api.get(`/advanced/courses/${courseId}/knowledge-graph`);
      set({ knowledgeGraph: response.data.data.graph, loadingGraph: false });
    } catch (error: any) {
      set({ error: handleApiError(error), loadingGraph: false });
    }
  },

  buildKnowledgeGraph: async (courseId: string) => {
    set({ loadingGraph: true, error: null });
    try {
      const response = await api.post(`/advanced/courses/${courseId}/knowledge-graph/build`);
      set({ knowledgeGraph: response.data.data.graph, loadingGraph: false });
    } catch (error: any) {
      set({ error: handleApiError(error), loadingGraph: false });
    }
  },

  // Exam Readiness Actions
  fetchExamReadiness: async (courseId: string) => {
    set({ loadingReadiness: true, error: null });
    try {
      const response = await api.get(`/advanced/courses/${courseId}/exam-readiness`);
      set({ examReadiness: response.data.data.readiness, loadingReadiness: false });
    } catch (error: any) {
      set({ error: handleApiError(error), loadingReadiness: false });
    }
  },

  calculateExamReadiness: async (courseId: string) => {
    set({ loadingReadiness: true, error: null });
    try {
      const response = await api.post(`/advanced/courses/${courseId}/exam-readiness/calculate`);
      set({ examReadiness: response.data.data.readiness, loadingReadiness: false });
    } catch (error: any) {
      set({ error: handleApiError(error), loadingReadiness: false });
    }
  },

  fetchReadinessTrend: async (courseId: string) => {
    try {
      const response = await api.get(`/advanced/courses/${courseId}/exam-readiness/trend`);
      set({ readinessTrend: response.data.data.trend });
    } catch (error: any) {
      console.error('Failed to fetch readiness trend:', error);
    }
  },

  // Chat Actions
  getChatSession: async (courseId: string) => {
    set({ loadingChat: true, error: null });
    try {
      const response = await api.get(`/advanced/courses/${courseId}/chat/session`);
      set({ chatSession: response.data.data.session, loadingChat: false });
    } catch (error: any) {
      set({ error: handleApiError(error), loadingChat: false });
    }
  },

  sendChatMessage: async (sessionId: string, message: string) => {
    set({ sendingMessage: true, error: null });
    try {
      // Optimistically add user message
      const userMessage: ChatMessage = {
        id: 'temp-' + Date.now(),
        role: 'user',
        content: message,
        createdAt: new Date().toISOString(),
      };
      
      set((state) => ({
        chatSession: state.chatSession ? {
          ...state.chatSession,
          messages: [...state.chatSession.messages, userMessage],
        } : null,
      }));

      const response = await api.post(`/advanced/chat/sessions/${sessionId}/message`, { message });
      const assistantMessage = response.data.data.message;
      
      set((state) => ({
        chatSession: state.chatSession ? {
          ...state.chatSession,
          messages: [...state.chatSession.messages.filter(m => !m.id.startsWith('temp-')), userMessage, assistantMessage],
        } : null,
        sendingMessage: false,
      }));
    } catch (error: any) {
      set({ error: handleApiError(error), sendingMessage: false });
    }
  },

  fetchChatHistory: async (sessionId: string) => {
    try {
      const response = await api.get(`/advanced/chat/sessions/${sessionId}/history`);
      set((state) => ({
        chatSession: state.chatSession ? {
          ...state.chatSession,
          messages: response.data.data.messages,
        } : null,
      }));
    } catch (error: any) {
      console.error('Failed to fetch chat history:', error);
    }
  },

  fetchUserChatSessions: async () => {
    try {
      const response = await api.get('/advanced/chat/sessions');
      set({ chatSessions: response.data.data.sessions });
    } catch (error: any) {
      console.error('Failed to fetch chat sessions:', error);
    }
  },

  // Revision Actions
  startRevisionSession: async (courseId: string, mode: 'QUICK_5' | 'MEDIUM_10' | 'DEEP_30') => {
    set({ loadingRevision: true, error: null });
    try {
      const response = await api.post(`/advanced/courses/${courseId}/revision/start`, { mode });
      set({ currentRevision: response.data.data.session, loadingRevision: false });
    } catch (error: any) {
      set({ error: handleApiError(error), loadingRevision: false });
    }
  },

  completeRevisionSession: async (sessionId: string) => {
    set({ loadingRevision: true, error: null });
    try {
      await api.post(`/advanced/revision/sessions/${sessionId}/complete`);
      set((state) => ({
        currentRevision: state.currentRevision ? { ...state.currentRevision, completed: true } : null,
        loadingRevision: false,
      }));
    } catch (error: any) {
      set({ error: handleApiError(error), loadingRevision: false });
    }
  },

  fetchRevisionHistory: async () => {
    try {
      const response = await api.get('/advanced/revision/sessions/history');
      set({ revisionHistory: response.data.data.sessions });
    } catch (error: any) {
      console.error('Failed to fetch revision history:', error);
    }
  },

  // Slide Explanation Actions
  explainSlide: async (slideId: string, pageNumber: number) => {
    set({ loadingExplanation: true, error: null });
    try {
      const response = await api.post('/advanced/slides/explain', { slideId, pageNumber });
      set({ slideExplanation: response.data.data.explanation, loadingExplanation: false });
    } catch (error: any) {
      set({ error: handleApiError(error), loadingExplanation: false });
    }
  },

  generateFlashcards: async (slideId: string) => {
    set({ loadingExplanation: true, error: null });
    try {
      const response = await api.post('/advanced/slides/flashcards', { slideId });
      set((state) => ({
        slideExplanation: state.slideExplanation ? {
          ...state.slideExplanation,
          flashcards: response.data.data.flashcards,
        } : { simplified: '', analogy: '', examTip: '', potentialQuestion: '', flashcards: response.data.data.flashcards },
        loadingExplanation: false,
      }));
    } catch (error: any) {
      set({ error: handleApiError(error), loadingExplanation: false });
    }
  },

  clearError: () => set({ error: null }),
}));
