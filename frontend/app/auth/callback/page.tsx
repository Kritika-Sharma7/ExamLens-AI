'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Sparkles, CheckCircle, XCircle } from 'lucide-react';
import { useAuthStore } from '@/lib/stores/authStore';
import { Button } from '@/components/ui';

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setTokens, fetchUser } = useAuthStore();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      const accessToken = searchParams.get('accessToken');
      const refreshToken = searchParams.get('refreshToken');
      const errorMessage = searchParams.get('error');

      if (errorMessage) {
        setStatus('error');
        setError(errorMessage);
        return;
      }

      if (accessToken && refreshToken) {
        try {
          setTokens(accessToken, refreshToken);
          await fetchUser();
          setStatus('success');
          setTimeout(() => {
            router.push('/dashboard');
          }, 1500);
        } catch {
          setStatus('error');
          setError('Failed to authenticate. Please try again.');
        }
      } else {
        setStatus('error');
        setError('Invalid authentication response.');
      }
    };

    handleCallback();
  }, [searchParams, setTokens, fetchUser, router]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-dark-900">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent-purple/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-blue/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative text-center"
      >
        <div className="inline-flex items-center gap-2 mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-purple to-accent-blue flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold gradient-text">ExamLens AI</span>
        </div>

        {status === 'loading' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            <div className="w-16 h-16 mx-auto border-4 border-accent-purple/30 border-t-accent-purple rounded-full animate-spin" />
            <p className="text-dark-300">Completing authentication...</p>
          </motion.div>
        )}

        {status === 'success' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="w-16 h-16 mx-auto bg-status-success/20 rounded-full flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-status-success" />
            </div>
            <h2 className="text-xl font-semibold text-white">Welcome to ExamLens AI!</h2>
            <p className="text-dark-300">Redirecting to your dashboard...</p>
          </motion.div>
        )}

        {status === 'error' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="w-16 h-16 mx-auto bg-status-error/20 rounded-full flex items-center justify-center">
              <XCircle className="w-10 h-10 text-status-error" />
            </div>
            <h2 className="text-xl font-semibold text-white">Authentication Failed</h2>
            <p className="text-dark-300">{error}</p>
            <div className="flex gap-3 justify-center mt-6">
              <Button variant="outline" onClick={() => router.push('/auth/login')}>
                Back to Login
              </Button>
              <Button variant="primary" onClick={() => router.push('/auth/register')}>
                Create Account
              </Button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
