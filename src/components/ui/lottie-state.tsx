'use client';

/**
 * LottieState Component
 *
 * Unified component for loading and empty states using Lottie animations.
 * One Lottie per feature handles both states with appropriate text.
 */

import Lottie from 'lottie-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

// ============================================================================
// Types
// ============================================================================

export type LottieStateType = 'loading' | 'empty' | 'error' | 'success';

interface LottieStateProps {
  lottieData: object;
  type: LottieStateType;
  title?: string;
  description?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'default' | 'outline' | 'secondary';
  };
}

// ============================================================================
// Size Configuration
// ============================================================================

const sizeClasses = {
  sm: 'w-24 h-24',
  md: 'w-40 h-40',
  lg: 'w-56 h-56',
};

const containerClasses = {
  sm: 'min-h-[200px]',
  md: 'min-h-[300px]',
  lg: 'min-h-[400px]',
};

// ============================================================================
// Default Messages
// ============================================================================

const defaultMessages: Record<LottieStateType, { title: string; description: string }> = {
  loading: {
    title: 'Loading...',
    description: 'Please wait while we fetch your data',
  },
  empty: {
    title: 'No data found',
    description: 'There are no items to display',
  },
  error: {
    title: 'Something went wrong',
    description: 'We encountered an error. Please try again.',
  },
  success: {
    title: 'Success!',
    description: 'Operation completed successfully',
  },
};

// ============================================================================
// Component
// ============================================================================

export function LottieState({
  lottieData,
  type,
  title,
  description,
  className,
  size = 'md',
  action,
}: LottieStateProps) {
  const defaults = defaultMessages[type];
  const displayTitle = title || defaults.title;
  const displayDescription = description || defaults.description;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center w-full py-8',
        containerClasses[size],
        className
      )}
    >
      <Lottie
        animationData={lottieData}
        loop={type === 'loading' || type === 'empty'}
        autoplay
        className={cn(sizeClasses[size], 'opacity-90')}
      />

      <h3 className={cn(
        'mt-4 font-semibold text-center',
        type === 'loading' && 'animate-pulse',
        size === 'sm' ? 'text-sm' : 'text-lg'
      )}>
        {displayTitle}
      </h3>

      {displayDescription && (
        <p className={cn(
          'mt-2 text-muted-foreground text-center max-w-md',
          size === 'sm' ? 'text-xs' : 'text-sm'
        )}>
          {displayDescription}
        </p>
      )}

      {action && type !== 'loading' && (
        <Button
          onClick={action.onClick}
          variant={action.variant || 'default'}
          className="mt-6"
          size={size === 'sm' ? 'sm' : 'default'}
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}

// ============================================================================
// Convenience Components for Common States
// ============================================================================

interface FeatureStateProps {
  lottieData: object;
  isLoading?: boolean;
  isEmpty?: boolean;
  loadingTitle?: string;
  loadingDescription?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  children?: React.ReactNode;
}

/**
 * FeatureState - Wraps content with loading/empty states
 * Uses same Lottie for both loading and empty states
 */
export function FeatureState({
  lottieData,
  isLoading,
  isEmpty,
  loadingTitle,
  loadingDescription,
  emptyTitle,
  emptyDescription,
  emptyAction,
  className,
  size = 'md',
  children,
}: FeatureStateProps) {
  if (isLoading) {
    return (
      <LottieState
        lottieData={lottieData}
        type="loading"
        title={loadingTitle}
        description={loadingDescription}
        className={className}
        size={size}
      />
    );
  }

  if (isEmpty) {
    return (
      <LottieState
        lottieData={lottieData}
        type="empty"
        title={emptyTitle}
        description={emptyDescription}
        className={className}
        size={size}
        action={emptyAction}
      />
    );
  }

  return <>{children}</>;
}
