'use client';

/**
 * Patient Empty States Component
 *
 * Client component wrappers for patient-specific empty states using Lottie animations.
 */

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PageEmptyState } from '@/components/ui/page-loading-state';
import { Plus } from 'lucide-react';

interface PatientEmptyStateProps {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}

export function PatientAppointmentsEmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: PatientEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <PageEmptyState
        feature="appointments"
        title={title}
        description={description}
        size="md"
      />
      {actionHref && actionLabel && (
        <Button className="mt-6" asChild>
          <Link href={actionHref}>
            <Plus className="mr-2 h-4 w-4" />
            {actionLabel}
          </Link>
        </Button>
      )}
    </div>
  );
}

export function PatientConsultationsEmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: PatientEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <PageEmptyState
        feature="consultations"
        title={title}
        description={description}
        size="md"
      />
      {actionHref && actionLabel && (
        <Button className="mt-6" asChild>
          <Link href={actionHref}>
            <Plus className="mr-2 h-4 w-4" />
            {actionLabel}
          </Link>
        </Button>
      )}
    </div>
  );
}
