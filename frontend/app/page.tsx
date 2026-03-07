'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  Sparkles,
  Brain,
  Target,
  TrendingUp,
  ArrowRight,
  Check,
  Star,
  Upload,
  Zap,
  ChevronRight,
  BookOpen,
  BarChart3,
  Layers,
  Shield,
  Clock,
  Users,
  Award,
  Play,
  X,
  Menu,
  GraduationCap,
  Cpu,
  LineChart,
} from 'lucide-react';
import { useAuthStore } from '@/lib/stores/authStore';
import { Button } from '@/components/ui';

const features = [
  {
    icon: Upload,
    title: 'Upload Slides & PYQs',
    description: 'Simply upload your lecture slides and past papers in PDF format. Our system supports multiple file formats.',
    gradient: 'from-violet-500 to-purple-500',
  },
  {
    icon: Brain,
    title: 'AI Topic Extraction',
    description: 'Advanced neural networks identify key concepts, formulas, and topics from your study materials automatically.',
    gradient: 'from-purple-500 to-pink-500',
  },
  {
    icon: Target,
    title: 'Smart Mock Tests',
    description: 'Generate personalized practice exams based on your materials with adaptive difficulty levels.',
    gradient: 'from-pink-500 to-rose-500',
  },
  {
    icon: TrendingUp,
    title: 'Track Progress',
    description: 'Visualize your improvement with detailed analytics and identify weak areas for focused revision.',
    gradient: 'from-rose-500 to-orange-500',
  },
];

const stats = [
  { value: '10K+', label: 'Active Students', icon: Users },
  { value: '500+', label: 'Universities', icon: GraduationCap },
  { value: '1M+', label: 'Questions Generated', icon: Cpu },
  { value: '95%', label: 'Success Rate', icon: LineChart },
];

const benefits = [
  { text: 'Save hours of manual note organization', icon: Clock },
  { text: 'Identify important topics from past papers', icon: BookOpen },
  { text: 'Practice with AI-generated questions', icon: Brain },
  { text: 'Track your performance over time', icon: BarChart3 },
  { text: 'Visualize topic connections in 3D', icon: Layers },
  { text: 'Enterprise-grade data security', icon: Shield },
];

const testimonials = [
  {
    name: 'Sarah Johnson',
    role: 'Medical Student, Harvard',
    content: 'ExamLens transformed my study routine. I went from struggling with massive syllabi to confidently tackling any topic. My grades improved by 40%!',
    avatar: 'SJ',
    rating: 5,
  },
  {
    name: 'Michael Chen',
    role: 'Engineering, MIT',
    content: 'The AI-powered topic extraction is incredible. It identified patterns in past papers I never noticed. Absolutely essential for any serious student.',
    avatar: 'MC',
    rating: 5,
  },
  {
    name: 'Emily Rodriguez',
    role: 'Law Student, Stanford',
    content: 'Mock tests that actually feel like real exams. The adaptive difficulty helped me prepare for the bar exam like nothing else could.',
    avatar: 'ER',
    rating: 5,
  },
];

const FloatingOrb = ({ className, delay = 0 }: { className: string; delay?: number }) => (
  <motion.div
    className={`absolute rounded-full blur-3xl ${className}`}
    animate={{
      y: [0, -30, 0],
      scale: [1, 1.1, 1],
      opacity: [0.3, 0.5, 0.3],
    }}
    transition={{
      duration: 8,
      repeat: Infinity,
      delay,
      ease: 'easeInOut',
    }}
  />
);

const GlowingCard = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div className={`glass-card group relative overflow-hidden ${className}`}>
    <div className="absolute inset-0 bg-gradient-to-r from-primary-500/0 via-primary-500/10 to-primary-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
    {children}
  </div>
);

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, fetchUser } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-dark-950 overflow-x-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="mesh-gradient opacity-50" />
        <FloatingOrb className="w-[600px] h-[600px] bg-primary-500/20 top-[-200px] left-[-200px]" delay={0} />
        <FloatingOrb className="w-[500px] h-[500px] bg-accent-fuchsia/20 bottom-[-150px] right-[-150px]" delay={2} />
        <FloatingOrb className="w-[400px] h-[400px] bg-accent-cyan/15 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" delay={4} />
      </div>

      {/* Announcement Bar */}
      <div className="relative z-50 bg-gradient-to-r from-primary-600 via-accent-fuchsia to-primary-600 text-white text-center py-2 px-4">
        <div className="flex items-center justify-center gap-2 text-sm">
          <Sparkles className="w-4 h-4" />
          <span className="font-medium">New: AI-Powered 3D Knowledge Galaxy Visualization</span>
          <Link href="/auth/register" className="underline hover:no-underline font-semibold ml-2 flex items-center gap-1">
            Try it free <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sticky top-0 left-0 right-0 z-40 bg-dark-950/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <motion.div 
                className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-fuchsia flex items-center justify-center shadow-glow"
                whileHover={{ scale: 1.05, rotate: 5 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <Sparkles className="w-5 h-5 text-white" />
              </motion.div>
              <span className="text-xl font-bold bg-gradient-to-r from-white to-dark-300 bg-clip-text text-transparent">
                ExamLens AI
              </span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              <Link href="#features" className="text-dark-300 hover:text-white transition-colors text-sm font-medium">
                Features
              </Link>
              <Link href="#how-it-works" className="text-dark-300 hover:text-white transition-colors text-sm font-medium">
                How It Works
              </Link>
              <Link href="#testimonials" className="text-dark-300 hover:text-white transition-colors text-sm font-medium">
                Testimonials
              </Link>
            </div>

            <div className="hidden md:flex items-center gap-4">
              <Link href="/auth/login">
                <Button variant="ghost" className="text-dark-200 hover:text-white">Sign In</Button>
              </Link>
              <Link href="/auth/register">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button className="btn-premium">
                    Get Started
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </motion.div>
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 text-dark-300 hover:text-white"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-dark-900/95 backdrop-blur-xl border-b border-white/5"
            >
              <div className="px-4 py-4 space-y-4">
                <Link href="#features" className="block text-dark-300 hover:text-white py-2">Features</Link>
                <Link href="#how-it-works" className="block text-dark-300 hover:text-white py-2">How It Works</Link>
                <Link href="#testimonials" className="block text-dark-300 hover:text-white py-2">Testimonials</Link>
                <div className="pt-4 space-y-3">
                  <Link href="/auth/login" className="block">
                    <Button variant="outline" className="w-full">Sign In</Button>
                  </Link>
                  <Link href="/auth/register" className="block">
                    <Button className="btn-premium w-full">Get Started</Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              {/* Badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm mb-8"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-500" />
                </span>
                <span className="text-sm text-dark-200">Trusted by 10,000+ students worldwide</span>
              </motion.div>

              {/* Main Headline */}
              <h1 className="text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-bold tracking-tight mb-8">
                <span className="text-white">Study Smarter with</span>
                <br />
                <span className="gradient-text">AI-Powered Insights</span>
              </h1>

              {/* Subheadline */}
              <p className="text-xl lg:text-2xl text-dark-300 max-w-3xl mx-auto mb-12 leading-relaxed">
                Upload your lecture slides and past papers. Let AI extract topics, analyze patterns,
                and generate <span className="text-white font-medium">personalized mock tests</span> to ace your exams.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
                <Link href="/auth/register">
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <button className="btn-premium text-lg px-8 py-4 flex items-center gap-2">
                      Start Free Trial
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </motion.div>
                </Link>
                <Link href="#how-it-works">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-2 px-8 py-4 rounded-xl border border-white/10 bg-white/5 text-white hover:bg-white/10 transition-all text-lg"
                  >
                    <Play className="w-5 h-5" />
                    Watch Demo
                  </motion.button>
                </Link>
              </div>

              {/* Social Proof */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="flex flex-wrap items-center justify-center gap-8 text-sm"
              >
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    {['SJ', 'MC', 'ER', 'AK', '+'].map((initials, i) => (
                      <div key={i} className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-fuchsia flex items-center justify-center text-xs font-medium text-white border-2 border-dark-950">
                        {initials}
                      </div>
                    ))}
                  </div>
                  <span className="text-dark-300">Join 10,000+ learners</span>
                </div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                  ))}
                  <span className="text-dark-300 ml-2">4.9/5 rating</span>
                </div>
              </motion.div>
            </motion.div>
          </div>

          {/* Hero Visual */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="mt-20 relative"
          >
            <div className="relative mx-auto max-w-5xl">
              {/* Glow effect behind */}
              <div className="absolute inset-0 bg-gradient-to-r from-primary-500/30 via-accent-fuchsia/30 to-primary-500/30 blur-3xl rounded-3xl" />
              
              {/* Main dashboard preview */}
              <div className="relative glass-card p-2 rounded-2xl">
                <div className="bg-dark-900 rounded-xl overflow-hidden border border-white/5">
                  {/* Mock browser header */}
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-dark-800/50">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-500/80" />
                      <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                      <div className="w-3 h-3 rounded-full bg-green-500/80" />
                    </div>
                    <div className="flex-1 flex justify-center">
                      <div className="px-4 py-1 rounded-md bg-dark-700 text-xs text-dark-400">
                        app.examlens.ai/dashboard
                      </div>
                    </div>
                  </div>
                  
                  {/* Mock dashboard content */}
                  <div className="aspect-[16/9] bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtNi42MjcgMC0xMiA1LjM3My0xMiAxMnM1LjM3MyAxMiAxMiAxMiAxMi01LjM3MyAxMi0xMi01LjM3My0xMi0xMi0xMnptMCAyMmMtNS41MTQgMC0xMC00LjQ4Ni0xMC0xMHM0LjQ4Ni0xMCAxMC0xMCAxMCA0LjQ4NiAxMCAxMC00LjQ4NiAxMC0xMCAxMHoiIGZpbGw9IiMzMzMiIGZpbGwtb3BhY2l0eT0iLjEiLz48L2c+PC9zdmc+')] opacity-30" />
                    
                    {/* Dashboard mockup content */}
                    <div className="grid grid-cols-3 gap-4 p-8 w-full">
                      <div className="col-span-2 space-y-4">
                        <div className="h-8 bg-white/5 rounded-lg w-3/4" />
                        <div className="grid grid-cols-3 gap-4">
                          {[1, 2, 3].map((i) => (
                            <div key={i} className="h-24 glass-card rounded-xl p-4">
                              <div className="h-3 bg-primary-500/30 rounded w-1/2 mb-2" />
                              <div className="h-6 bg-white/10 rounded w-3/4" />
                            </div>
                          ))}
                        </div>
                        <div className="h-48 glass-card rounded-xl p-4">
                          <div className="h-full bg-gradient-to-t from-primary-500/20 to-transparent rounded-lg" />
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="h-32 glass-card rounded-xl p-4 flex items-center justify-center">
                          <Brain className="w-16 h-16 text-primary-500/50" />
                        </div>
                        <div className="h-40 glass-card rounded-xl" />
                        <div className="h-24 glass-card rounded-xl" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating feature cards */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -left-8 top-1/4 glass-card p-4 rounded-xl hidden lg:block"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary-500/20">
                    <Brain className="w-5 h-5 text-primary-400" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">AI Analysis</div>
                    <div className="text-xs text-dark-400">Processing...</div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                className="absolute -right-8 bottom-1/3 glass-card p-4 rounded-xl hidden lg:block"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-500/20">
                    <Check className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">85% Complete</div>
                    <div className="text-xs text-dark-400">Chapter 5 Quiz</div>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative py-16 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="inline-flex p-3 rounded-xl bg-primary-500/10 mb-4">
                  <stat.icon className="w-6 h-6 text-primary-400" />
                </div>
                <div className="text-4xl font-bold text-white mb-2">{stat.value}</div>
                <div className="text-dark-400 text-sm">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-6">
              <Zap className="w-4 h-4 text-primary-400" />
              <span className="text-sm text-dark-300">Powerful Features</span>
            </div>
            <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
              Everything You Need to <span className="gradient-text">Excel</span>
            </h2>
            <p className="text-dark-400 max-w-2xl mx-auto text-lg">
              Our AI-powered platform transforms how you study with intelligent tools
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <GlowingCard className="p-8 h-full">
                  <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-br ${feature.gradient} mb-6`}>
                    <feature.icon className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-semibold text-white mb-3">{feature.title}</h3>
                  <p className="text-dark-300 leading-relaxed">{feature.description}</p>
                </GlowingCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-24 bg-dark-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
              How <span className="gradient-text">ExamLens</span> Works
            </h2>
            <p className="text-dark-400 max-w-2xl mx-auto text-lg">
              Four simple steps to transform your exam preparation
            </p>
          </motion.div>

          <div className="relative">
            {/* Connection line */}
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary-500/30 to-transparent hidden lg:block" />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { step: 1, icon: Upload, title: 'Upload', desc: 'Upload your lecture slides, notes, and past papers' },
                { step: 2, icon: Brain, title: 'Analyze', desc: 'AI extracts key topics, concepts, and patterns' },
                { step: 3, icon: Target, title: 'Practice', desc: 'Take personalized mock tests and quizzes' },
                { step: 4, icon: Award, title: 'Excel', desc: 'Track progress and ace your exams' },
              ].map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.15 }}
                  className="relative"
                >
                  <div className="glass-card p-6 text-center h-full">
                    <div className="relative inline-block mb-6">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-fuchsia flex items-center justify-center shadow-glow">
                        <item.icon className="w-8 h-8 text-white" />
                      </div>
                      <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-dark-800 border-2 border-primary-500 flex items-center justify-center text-sm font-bold text-white">
                        {item.step}
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">{item.title}</h3>
                    <p className="text-dark-400">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-4xl lg:text-5xl font-bold text-white mb-6">
                Everything You Need to
                <br />
                <span className="gradient-text">Ace Your Exams</span>
              </h2>
              <p className="text-dark-300 mb-10 text-lg leading-relaxed">
                ExamLens combines AI-powered analysis with intuitive study tools to help you
                prepare more effectively than ever before.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {benefits.map((benefit, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-primary-500/30 transition-colors"
                  >
                    <div className="p-2 rounded-lg bg-primary-500/20">
                      <benefit.icon className="w-5 h-5 text-primary-400" />
                    </div>
                    <span className="text-dark-200 text-sm">{benefit.text}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="relative">
                {/* Glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-primary-500/20 to-accent-fuchsia/20 blur-3xl rounded-3xl" />
                
                <div className="relative glass-card p-8 rounded-2xl">
                  <div className="aspect-square rounded-xl bg-gradient-to-br from-dark-800 to-dark-900 flex items-center justify-center overflow-hidden">
                    {/* Animated 3D Knowledge Galaxy Preview */}
                    <div className="relative w-full h-full">
                      <div className="absolute inset-0 flex items-center justify-center">
                        {/* Central brain */}
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
                          className="w-32 h-32 rounded-full bg-gradient-to-br from-primary-500/30 to-accent-fuchsia/30 flex items-center justify-center"
                        >
                          <Brain className="w-16 h-16 text-primary-400" />
                        </motion.div>
                      </div>
                      
                      {/* Orbiting nodes */}
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <motion.div
                          key={i}
                          className="absolute w-12 h-12 rounded-full bg-gradient-to-br from-primary-500/50 to-accent-fuchsia/50 flex items-center justify-center"
                          style={{
                            top: '50%',
                            left: '50%',
                            marginTop: -24,
                            marginLeft: -24,
                          }}
                          animate={{
                            x: Math.cos((i * Math.PI * 2) / 6 + Date.now() / 3000) * 100,
                            y: Math.sin((i * Math.PI * 2) / 6 + Date.now() / 3000) * 100,
                          }}
                          transition={{
                            duration: 10,
                            repeat: Infinity,
                            ease: 'linear',
                          }}
                        >
                          <div className="w-6 h-6 rounded-full bg-primary-500" />
                        </motion.div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-6 text-center">
                    <h3 className="text-xl font-semibold text-white mb-2">3D Knowledge Galaxy</h3>
                    <p className="text-dark-400">Visualize connections between topics in stunning 3D</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-24 bg-dark-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
              Loved by <span className="gradient-text">Students</span>
            </h2>
            <p className="text-dark-400 max-w-2xl mx-auto text-lg">
              See what our users are saying about their experience
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <GlowingCard className="p-8 h-full flex flex-col">
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                    ))}
                  </div>
                  <p className="text-dark-200 mb-6 flex-1 leading-relaxed">&ldquo;{testimonial.content}&rdquo;</p>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-accent-fuchsia flex items-center justify-center text-white font-semibold">
                      {testimonial.avatar}
                    </div>
                    <div>
                      <div className="font-semibold text-white">{testimonial.name}</div>
                      <div className="text-sm text-dark-400">{testimonial.role}</div>
                    </div>
                  </div>
                </GlowingCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            {/* Background glow */}
            <div className="absolute inset-0 bg-gradient-to-r from-primary-500/20 via-accent-fuchsia/20 to-primary-500/20 blur-3xl rounded-3xl" />
            
            <div className="relative glass-card p-12 md:p-16 text-center rounded-3xl overflow-hidden">
              {/* Animated border */}
              <div className="absolute inset-0 rounded-3xl border border-primary-500/30" />
              
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-fuchsia flex items-center justify-center mx-auto mb-8 shadow-glow">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                
                <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
                  Ready to Transform Your
                  <br />
                  <span className="gradient-text">Study Routine?</span>
                </h2>
                <p className="text-dark-300 mb-10 text-lg max-w-xl mx-auto">
                  Join thousands of students who are studying smarter with ExamLens AI.
                  Start your free trial today — no credit card required.
                </p>
                
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Link href="/auth/register">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="btn-premium text-lg px-10 py-4 flex items-center gap-2"
                    >
                      Start Free Trial
                      <ArrowRight className="w-5 h-5" />
                    </motion.button>
                  </Link>
                </div>
                
                <p className="mt-6 text-sm text-dark-400 flex items-center justify-center gap-2">
                  <Shield className="w-4 h-4" />
                  No credit card required. Cancel anytime.
                </p>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-fuchsia flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-white">ExamLens AI</span>
              </div>
              <p className="text-dark-400 mb-6 max-w-sm">
                AI-powered study platform that helps students learn smarter, not harder.
              </p>
              <div className="flex items-center gap-4">
                <Link href="#" className="text-dark-400 hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"/></svg>
                </Link>
                <Link href="#" className="text-dark-400 hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                </Link>
                <Link href="#" className="text-dark-400 hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                </Link>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-3">
                <li><Link href="#features" className="text-dark-400 hover:text-white transition-colors">Features</Link></li>
                <li><Link href="#how-it-works" className="text-dark-400 hover:text-white transition-colors">How It Works</Link></li>
                <li><Link href="#" className="text-dark-400 hover:text-white transition-colors">Pricing</Link></li>
                <li><Link href="#" className="text-dark-400 hover:text-white transition-colors">API</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-3">
                <li><Link href="#" className="text-dark-400 hover:text-white transition-colors">About</Link></li>
                <li><Link href="#" className="text-dark-400 hover:text-white transition-colors">Blog</Link></li>
                <li><Link href="#" className="text-dark-400 hover:text-white transition-colors">Careers</Link></li>
                <li><Link href="#" className="text-dark-400 hover:text-white transition-colors">Contact</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-dark-400 text-sm">
              © {new Date().getFullYear()} ExamLens AI. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-sm">
              <Link href="#" className="text-dark-400 hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="#" className="text-dark-400 hover:text-white transition-colors">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
