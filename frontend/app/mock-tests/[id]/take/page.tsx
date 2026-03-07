'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Flag,
  Check,
  AlertTriangle,
  Send,
} from 'lucide-react';
import { Card, Button, Modal, Badge, Spinner } from '@/components/ui';
import { useMockTestStore } from '@/lib/stores/mockTestStore';

type Answer = {
  questionId: string;
  selectedOption?: number;
  answer?: string;
  flagged?: boolean;
};

export default function TakeExamPage() {
  const params = useParams();
  const router = useRouter();
  const testId = params.id as string;
  const {
    currentTest,
    currentAttempt,
    fetchMockTest,
    startAttempt,
    submitAttempt,
    isLoading,
  } = useMockTestStore();

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showTimeWarning, setShowTimeWarning] = useState(false);

  // Fetch test and start attempt
  useEffect(() => {
    const init = async () => {
      await fetchMockTest(testId);
    };
    init();
  }, [testId, fetchMockTest]);

  useEffect(() => {
    if (currentTest && !currentAttempt) {
      startAttempt(testId);
    }
  }, [currentTest, currentAttempt, testId, startAttempt]);

  // Set initial time
  useEffect(() => {
    if (currentTest && timeLeft === 0) {
      setTimeLeft((currentTest.timeLimit || currentTest.duration || 60) * 60);
    }
  }, [currentTest, timeLeft]);

  // Timer countdown
  useEffect(() => {
    if (timeLeft <= 0 || !currentAttempt) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleSubmit();
          return 0;
        }
        if (prev === 300 && !showTimeWarning) {
          setShowTimeWarning(true);
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, currentAttempt]);

  const allQuestions = currentTest?.sections?.flatMap((s) => s.questions) || [];
  const currentQuestion = allQuestions[currentQuestionIndex];
  const totalQuestions = allQuestions.length;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (optionIndex: number) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...prev[currentQuestion.id],
        questionId: currentQuestion.id,
        selectedOption: optionIndex,
      },
    }));
  };

  const handleToggleFlag = () => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...prev[currentQuestion.id],
        questionId: currentQuestion.id,
        flagged: !prev[currentQuestion.id]?.flagged,
      },
    }));
  };

  const handleSubmit = useCallback(async () => {
    if (!currentAttempt) return;

    // Convert selectedOption index to actual answer text
    const responses = Object.values(answers).map((a) => {
      const question = allQuestions.find((q) => q.id === a.questionId);
      let answerText = a.answer;
      
      // If it's an MCQ with selectedOption, convert to option text
      if (a.selectedOption !== undefined && question?.options) {
        answerText = question.options[a.selectedOption];
      }
      
      return {
        questionId: a.questionId,
        answer: answerText,
      };
    });

    await submitAttempt(currentAttempt.id, responses);
    router.push(`/mock-tests/results/${currentAttempt.id}`);
  }, [currentAttempt, answers, allQuestions, submitAttempt, router]);

  const answeredCount = Object.values(answers).filter(
    (a) => a.selectedOption !== undefined || (a.answer && a.answer.trim().length > 0)
  ).length;
  const flaggedCount = Object.values(answers).filter((a) => a.flagged).length;

  if (isLoading || !currentTest || !currentQuestion) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-dark-800/95 backdrop-blur border-b border-dark-700 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-white">{currentTest.title}</h1>
            <p className="text-sm text-dark-400">
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </p>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Badge variant="default">{answeredCount}/{totalQuestions} answered</Badge>
              {flaggedCount > 0 && (
                <Badge variant="warning">
                  <Flag className="w-3 h-3 mr-1" />
                  {flaggedCount} flagged
                </Badge>
              )}
            </div>

            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                timeLeft < 300 ? 'bg-status-error/20 text-status-error' : 'bg-dark-700 text-white'
              }`}
            >
              <Clock className="w-5 h-5" />
              <span className="font-mono text-lg">{formatTime(timeLeft)}</span>
            </div>

            <Button variant="primary" onClick={() => setShowSubmitModal(true)}>
              <Send className="w-4 h-4 mr-2" />
              Submit
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-20 pb-24 px-4">
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestionIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <Card className="p-8">
                <div className="flex items-start justify-between mb-6">
                  <Badge variant={
                    currentQuestion.difficulty === 'HARD' ? 'danger' :
                    currentQuestion.difficulty === 'MEDIUM' ? 'warning' : 'success'
                  }>
                    {currentQuestion.difficulty || 'Medium'}
                  </Badge>
                  <button
                    onClick={handleToggleFlag}
                    className={`p-2 rounded-lg transition-colors ${
                      answers[currentQuestion.id]?.flagged
                        ? 'bg-status-warning/20 text-status-warning'
                        : 'hover:bg-dark-700 text-dark-400'
                    }`}
                  >
                    <Flag className="w-5 h-5" />
                  </button>
                </div>

                <h2 className="text-xl text-white mb-8 leading-relaxed">
                  {currentQuestion.questionText}
                </h2>

                {/* MCQ Options */}
                {currentQuestion.options && currentQuestion.options.length > 0 ? (
                  <div className="space-y-3">
                    {currentQuestion.options.map((option: string, index: number) => {
                      const isSelected = answers[currentQuestion.id]?.selectedOption === index;
                      return (
                        <button
                          key={index}
                          onClick={() => handleSelectOption(index)}
                          className={`w-full p-4 rounded-xl text-left transition-all border ${
                            isSelected
                              ? 'bg-accent-purple/20 border-accent-purple text-white'
                              : 'bg-dark-800/50 border-dark-700 text-dark-200 hover:border-dark-600'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                                isSelected
                                  ? 'border-accent-purple bg-accent-purple'
                                  : 'border-dark-600'
                              }`}
                            >
                              {isSelected && <Check className="w-4 h-4 text-white" />}
                            </div>
                            <span className="font-medium mr-2">
                              {String.fromCharCode(65 + index)}.
                            </span>
                            <span>{option}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  /* Subjective/Text Answer */
                  <div className="space-y-3">
                    <label className="text-sm text-dark-400">Your Answer</label>
                    <textarea
                      value={answers[currentQuestion.id]?.answer || ''}
                      onChange={(e) => {
                        if (!currentQuestion) return;
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: {
                            ...prev[currentQuestion.id],
                            questionId: currentQuestion.id,
                            answer: e.target.value,
                          },
                        }));
                      }}
                      placeholder="Type your answer here..."
                      className="w-full h-48 p-4 rounded-xl bg-dark-800/50 border border-dark-700 text-white placeholder:text-dark-500 focus:outline-none focus:border-accent-purple resize-none"
                    />
                    <p className="text-xs text-dark-500">
                      {currentQuestion.questionType === 'SHORT_ANSWER' 
                        ? 'Write a brief answer (2-3 sentences)' 
                        : 'Write a detailed answer with explanations'}
                    </p>
                  </div>
                )}
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Question Navigator */}
      <footer className="fixed bottom-0 left-0 right-0 bg-dark-800/95 backdrop-blur border-t border-dark-700">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <Button
              variant="ghost"
              onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
            >
              <ChevronLeft className="w-5 h-5 mr-1" />
              Previous
            </Button>
            <Button
              variant="ghost"
              onClick={() => setCurrentQuestionIndex((prev) => Math.min(totalQuestions - 1, prev + 1))}
              disabled={currentQuestionIndex === totalQuestions - 1}
            >
              Next
              <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 justify-center">
            {allQuestions.map((q, index) => {
              const answer = answers[q.id];
              const isAnswered = answer?.selectedOption !== undefined || (answer?.answer && answer.answer.trim().length > 0);
              const isFlagged = answer?.flagged;
              const isCurrent = index === currentQuestionIndex;

              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentQuestionIndex(index)}
                  className={`w-10 h-10 rounded-lg text-sm font-medium transition-all relative ${
                    isCurrent
                      ? 'bg-accent-purple text-white'
                      : isAnswered
                      ? 'bg-status-success/20 text-status-success'
                      : 'bg-dark-700 text-dark-400 hover:bg-dark-600'
                  }`}
                >
                  {index + 1}
                  {isFlagged && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-status-warning rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </footer>

      {/* Submit Confirmation Modal */}
      <Modal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        title="Submit Test"
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-4 bg-dark-800/50 rounded-xl space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-dark-400">Questions Answered</span>
              <span className="text-white">{answeredCount} / {totalQuestions}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-dark-400">Flagged for Review</span>
              <span className="text-status-warning">{flaggedCount}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-dark-400">Time Remaining</span>
              <span className="text-white">{formatTime(timeLeft)}</span>
            </div>
          </div>

          {answeredCount < totalQuestions && (
            <div className="flex items-start gap-2 p-3 bg-status-warning/10 rounded-lg text-status-warning">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm">
                You have {totalQuestions - answeredCount} unanswered questions.
              </p>
            </div>
          )}

          <p className="text-dark-300">
            Are you sure you want to submit? You won&apos;t be able to change your answers.
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowSubmitModal(false)}>
              Continue Test
            </Button>
            <Button variant="primary" onClick={handleSubmit}>
              Submit Test
            </Button>
          </div>
        </div>
      </Modal>

      {/* Time Warning Modal */}
      <Modal
        isOpen={showTimeWarning}
        onClose={() => setShowTimeWarning(false)}
        title="Time Warning"
        size="sm"
      >
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-status-warning/20 flex items-center justify-center">
            <Clock className="w-8 h-8 text-status-warning" />
          </div>
          <p className="text-dark-300 mb-6">
            You have 5 minutes remaining! Make sure to review and submit your answers.
          </p>
          <Button variant="primary" onClick={() => setShowTimeWarning(false)}>
            Continue
          </Button>
        </div>
      </Modal>
    </div>
  );
}
