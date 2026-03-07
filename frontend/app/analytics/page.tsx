'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AnalyticsPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/analytics/galaxy');
  }, [router]);

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-accent-purple border-t-transparent rounded-full" />
    </div>
  );
}
