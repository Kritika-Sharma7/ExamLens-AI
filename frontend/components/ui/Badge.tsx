import { ReactNode } from 'react';
import clsx from 'clsx';

interface BadgeProps {
  children: ReactNode;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge = ({
  children,
  variant = 'default',
  size = 'md',
  className,
}: BadgeProps) => {
  const variants = {
    default: 'bg-dark-700 text-dark-200 border-dark-600',
    primary: 'bg-primary-500/10 text-primary-400 border-primary-500/20',
    success: 'bg-green-500/10 text-green-400 border-green-500/20',
    warning: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    danger: 'bg-red-500/10 text-red-400 border-red-500/20',
    info: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded-full border',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </span>
  );
};

interface DifficultyBadgeProps {
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  size?: 'sm' | 'md';
  className?: string;
}

export const DifficultyBadge = ({ difficulty, size = 'md', className }: DifficultyBadgeProps) => {
  const variants: Record<string, 'success' | 'warning' | 'danger'> = {
    EASY: 'success',
    MEDIUM: 'warning',
    HARD: 'danger',
  };

  const labels: Record<string, string> = {
    EASY: 'Easy',
    MEDIUM: 'Medium',
    HARD: 'Hard',
  };

  return (
    <Badge variant={variants[difficulty]} size={size} className={className}>
      {labels[difficulty]}
    </Badge>
  );
};

interface StatusBadgeProps {
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  size?: 'sm' | 'md';
  className?: string;
}

export const StatusBadge = ({ status, size = 'md', className }: StatusBadgeProps) => {
  const variants: Record<string, 'default' | 'info' | 'success' | 'danger'> = {
    PENDING: 'default',
    PROCESSING: 'info',
    COMPLETED: 'success',
    FAILED: 'danger',
  };

  const labels: Record<string, string> = {
    PENDING: 'Pending',
    PROCESSING: 'Processing',
    COMPLETED: 'Completed',
    FAILED: 'Failed',
  };

  return (
    <Badge variant={variants[status]} size={size} className={className}>
      <span className={clsx(
        'w-1.5 h-1.5 rounded-full mr-1.5',
        status === 'PENDING' && 'bg-dark-400',
        status === 'PROCESSING' && 'bg-blue-400 animate-pulse',
        status === 'COMPLETED' && 'bg-green-400',
        status === 'FAILED' && 'bg-red-400'
      )} />
      {labels[status]}
    </Badge>
  );
};

export default Badge;
