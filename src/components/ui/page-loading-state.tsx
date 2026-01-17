'use client';

/**
 * PageLoadingState Component
 *
 * Page-level loading states using Lottie animations.
 * Uses feature-specific Lottie files from src/assets/lottie/
 */

import { LottieState } from './lottie-state';

// Import all Lottie animation data
import dashboardLottie from '@/assets/lotties/dashboard.json';
import patientsLottie from '@/assets/lotties/patients.json';
import appointmentsLottie from '@/assets/lotties/appointments.json';
import consultationsLottie from '@/assets/lotties/consultations.json';
import chatLottie from '@/assets/lotties/chat.json';
import documentsLottie from '@/assets/lotties/documents.json';
import revenueLottie from '@/assets/lotties/revenue.json';
import settingsLottie from '@/assets/lotties/settings.json';

// ============================================================================
// Types
// ============================================================================

export type FeatureName =
  | 'dashboard'
  | 'patients'
  | 'appointments'
  | 'consultations'
  | 'chat'
  | 'documents'
  | 'revenue'
  | 'settings';

interface PageLoadingStateProps {
  feature: FeatureName;
  title?: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg';
}

interface PageEmptyStateProps extends PageLoadingStateProps {
  action?: {
    label: string;
    onClick: () => void;
  };
}

// ============================================================================
// Lottie Data Map
// ============================================================================

const lottieMap: Record<FeatureName, object> = {
  dashboard: dashboardLottie,
  patients: patientsLottie,
  appointments: appointmentsLottie,
  consultations: consultationsLottie,
  chat: chatLottie,
  documents: documentsLottie,
  revenue: revenueLottie,
  settings: settingsLottie,
};

// Default messages per feature
const defaultMessages: Record<FeatureName, { loading: string; empty: string; emptyDesc: string }> = {
  dashboard: {
    loading: 'Loading dashboard...',
    empty: 'No data yet',
    emptyDesc: 'Start by adding patients and appointments',
  },
  patients: {
    loading: 'Loading patients...',
    empty: 'No patients found',
    emptyDesc: 'Add your first patient to get started',
  },
  appointments: {
    loading: 'Loading appointments...',
    empty: 'No appointments',
    emptyDesc: 'Schedule your first appointment',
  },
  consultations: {
    loading: 'Loading consultations...',
    empty: 'No consultations',
    emptyDesc: 'Start a consultation from an appointment',
  },
  chat: {
    loading: 'Loading chat...',
    empty: 'No messages yet',
    emptyDesc: 'Start a conversation with your AI assistant',
  },
  documents: {
    loading: 'Loading documents...',
    empty: 'No documents',
    emptyDesc: 'Upload documents to your knowledge base',
  },
  revenue: {
    loading: 'Loading revenue data...',
    empty: 'No revenue data',
    emptyDesc: 'Revenue will appear after completed appointments',
  },
  settings: {
    loading: 'Loading settings...',
    empty: 'No settings',
    emptyDesc: 'Configure your preferences',
  },
};

// ============================================================================
// Components
// ============================================================================

export function PageLoadingState({
  feature,
  title,
  description,
  size = 'md',
}: PageLoadingStateProps) {
  const defaults = defaultMessages[feature];

  return (
    <LottieState
      lottieData={lottieMap[feature]}
      type="loading"
      title={title || defaults.loading}
      description={description}
      size={size}
    />
  );
}

export function PageEmptyState({
  feature,
  title,
  description,
  size = 'md',
  action,
}: PageEmptyStateProps) {
  const defaults = defaultMessages[feature];

  return (
    <LottieState
      lottieData={lottieMap[feature]}
      type="empty"
      title={title || defaults.empty}
      description={description || defaults.emptyDesc}
      size={size}
      action={action}
    />
  );
}

// ============================================================================
// Feature-specific exports for convenience
// ============================================================================

export function PatientsLoadingState(props: Omit<PageLoadingStateProps, 'feature'>) {
  return <PageLoadingState feature="patients" {...props} />;
}

export function PatientsEmptyState(props: Omit<PageEmptyStateProps, 'feature'>) {
  return <PageEmptyState feature="patients" {...props} />;
}

export function AppointmentsLoadingState(props: Omit<PageLoadingStateProps, 'feature'>) {
  return <PageLoadingState feature="appointments" {...props} />;
}

export function AppointmentsEmptyState(props: Omit<PageEmptyStateProps, 'feature'>) {
  return <PageEmptyState feature="appointments" {...props} />;
}

export function ConsultationsLoadingState(props: Omit<PageLoadingStateProps, 'feature'>) {
  return <PageLoadingState feature="consultations" {...props} />;
}

export function ConsultationsEmptyState(props: Omit<PageEmptyStateProps, 'feature'>) {
  return <PageEmptyState feature="consultations" {...props} />;
}

export function ChatLoadingState(props: Omit<PageLoadingStateProps, 'feature'>) {
  return <PageLoadingState feature="chat" {...props} />;
}

export function ChatEmptyState(props: Omit<PageEmptyStateProps, 'feature'>) {
  return <PageEmptyState feature="chat" {...props} />;
}

export function DocumentsLoadingState(props: Omit<PageLoadingStateProps, 'feature'>) {
  return <PageLoadingState feature="documents" {...props} />;
}

export function DocumentsEmptyState(props: Omit<PageEmptyStateProps, 'feature'>) {
  return <PageEmptyState feature="documents" {...props} />;
}

export function RevenueLoadingState(props: Omit<PageLoadingStateProps, 'feature'>) {
  return <PageLoadingState feature="revenue" {...props} />;
}

export function RevenueEmptyState(props: Omit<PageEmptyStateProps, 'feature'>) {
  return <PageEmptyState feature="revenue" {...props} />;
}

export function DashboardLoadingState(props: Omit<PageLoadingStateProps, 'feature'>) {
  return <PageLoadingState feature="dashboard" {...props} />;
}

export function DashboardEmptyState(props: Omit<PageEmptyStateProps, 'feature'>) {
  return <PageEmptyState feature="dashboard" {...props} />;
}

// ============================================================================
// Get Lottie data for a feature (for use with FeatureState)
// ============================================================================

export function getFeatureLottie(feature: FeatureName): object {
  return lottieMap[feature];
}
