'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, FileText, Calendar, Tag, CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Card, Badge, Spinner } from '@/components/ui';
import api from '@/lib/api';

interface Question {
  id: string;
  content: string;
  type: string;
  difficulty?: string;
  marks?: number;
  topic?: string;
  options?: string[];
  correctAnswer?: string;
}

interface PYQDetails {
  id: string;
  originalName: string;
  year?: number;
  examType?: string;
  status: string;
  questions: Question[];
  createdAt: string;
}

export default function PYQDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [pyq, setPyq] = useState<PYQDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPYQ = async () => {
      try {
        setIsLoading(true);
        const response = await api.get(`/courses/${params.id}/pyqs/${params.pyqId}`);
        setPyq(response.data.data.pyq);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load PYQ details');
      } finally {
        setIsLoading(false);
      }
    };

    if (params.id && params.pyqId) {
      fetchPYQ();
    }
  }, [params.id, params.pyqId]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <Spinner size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !pyq) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto">
          <Link
            href={`/courses/${params.id}`}
            className="inline-flex items-center gap-2 text-dark-400 hover:text-white transition-colors mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Course
          </Link>
          <Card className="p-12 text-center">
            <XCircle className="w-16 h-16 text-status-error mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">Failed to Load PYQ</h2>
            <p className="text-dark-400">{error || 'PYQ not found'}</p>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const getDifficultyColor = (difficulty?: string) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy': return 'text-status-success';
      case 'medium': return 'text-status-warning';
      case 'hard': return 'text-status-error';
      default: return 'text-dark-400';
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto">
        <Link
          href={`/courses/${params.id}`}
          className="inline-flex items-center gap-2 text-dark-400 hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Course
        </Link>

        {/* Header */}
        <Card className="p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-accent-cyan/20 flex items-center justify-center flex-shrink-0">
              <FileText className="w-7 h-7 text-accent-cyan" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-white mb-2">{pyq.originalName}</h1>
              <div className="flex flex-wrap gap-3">
                {pyq.year && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {pyq.year}
                  </Badge>
                )}
                {pyq.examType && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    {pyq.examType}
                  </Badge>
                )}
                <Badge 
                  variant={pyq.status === 'COMPLETED' ? 'success' : pyq.status === 'FAILED' ? 'error' : 'default'}
                >
                  {pyq.status}
                </Badge>
              </div>
            </div>
          </div>
        </Card>

        {/* Questions */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white">
            Extracted Questions ({pyq.questions?.length || 0})
          </h2>

          {pyq.status !== 'COMPLETED' ? (
            <Card className="p-8 text-center">
              <HelpCircle className="w-12 h-12 text-dark-400 mx-auto mb-3" />
              <p className="text-dark-400">
                {pyq.status === 'PROCESSING' 
                  ? 'PYQ is still being processed. Questions will appear once processing is complete.'
                  : pyq.status === 'FAILED'
                  ? 'Failed to process this PYQ. Please try uploading again.'
                  : 'PYQ is pending processing.'}
              </p>
            </Card>
          ) : pyq.questions?.length === 0 ? (
            <Card className="p-8 text-center">
              <HelpCircle className="w-12 h-12 text-dark-400 mx-auto mb-3" />
              <p className="text-dark-400">No questions were extracted from this PYQ.</p>
            </Card>
          ) : (
            pyq.questions?.map((question, index) => (
              <motion.div
                key={question.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-lg bg-primary-500/20 flex items-center justify-center flex-shrink-0 text-primary-400 font-semibold">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="text-white mb-3">{question.content}</p>
                      
                      {/* Options for MCQ */}
                      {question.options && question.options.length > 0 && (
                        <div className="space-y-2 mb-3">
                          {question.options.map((option, optIndex) => (
                            <div 
                              key={optIndex}
                              className={`p-2 rounded-lg text-sm ${
                                question.correctAnswer === option 
                                  ? 'bg-status-success/10 text-status-success border border-status-success/20'
                                  : 'bg-dark-700/50 text-dark-300'
                              }`}
                            >
                              <span className="font-medium mr-2">{String.fromCharCode(65 + optIndex)}.</span>
                              {option}
                              {question.correctAnswer === option && (
                                <CheckCircle2 className="w-4 h-4 inline ml-2" />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" size="sm">{question.type}</Badge>
                        {question.difficulty && (
                          <Badge variant="outline" size="sm" className={getDifficultyColor(question.difficulty)}>
                            {question.difficulty}
                          </Badge>
                        )}
                        {question.marks && (
                          <Badge variant="outline" size="sm">{question.marks} marks</Badge>
                        )}
                        {question.topic && (
                          <Badge variant="secondary" size="sm">{question.topic}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
