/**
 * Appointment Validation Schemas
 *
 * Zod schemas for appointment-related operations including
 * creation, updates, and queries.
 */

import { z } from 'zod';
import { AppointmentStatus, AppointmentType, PaymentStatus } from '@prisma/client';

// ============================================================================
// BASE SCHEMAS
// ============================================================================

const appointmentStatusSchema = z.nativeEnum(AppointmentStatus);
const appointmentTypeSchema = z.nativeEnum(AppointmentType);
const paymentStatusSchema = z.nativeEnum(PaymentStatus);

// ============================================================================
// APPOINTMENT SCHEMAS
// ============================================================================

/**
 * Create appointment schema
 */
export const createAppointmentSchema = z.object({
  patientId: z.string().cuid('Invalid patient ID'),
  scheduledAt: z.coerce.date().refine(
    (date) => date > new Date(),
    'Appointment must be scheduled in the future'
  ),
  duration: z.number().int().min(15, 'Minimum duration is 15 minutes').max(180, 'Maximum duration is 180 minutes').default(30),
  type: appointmentTypeSchema.default('IN_PERSON'),
  reasonForVisit: z.string().max(500, 'Reason must be less than 500 characters').optional(),
  notes: z.string().max(2000, 'Notes must be less than 2000 characters').optional(),
  fee: z.number().positive('Fee must be positive').optional(),
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;

/**
 * Update appointment schema
 */
export const updateAppointmentSchema = z.object({
  scheduledAt: z.coerce.date().optional(),
  duration: z.number().int().min(15).max(180).optional(),
  type: appointmentTypeSchema.optional(),
  status: appointmentStatusSchema.optional(),
  reasonForVisit: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
  fee: z.number().positive().optional(),
  paymentStatus: paymentStatusSchema.optional(),
});

export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;

/**
 * Cancel appointment schema
 */
export const cancelAppointmentSchema = z.object({
  cancelReason: z.string().max(500, 'Reason must be less than 500 characters').optional(),
});

export type CancelAppointmentInput = z.infer<typeof cancelAppointmentSchema>;

/**
 * Appointment query parameters schema
 */
export const appointmentQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  patientId: z.string().cuid().optional(),
  status: appointmentStatusSchema.optional(),
  type: appointmentTypeSchema.optional(),
  paymentStatus: paymentStatusSchema.optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  sortBy: z
    .enum(['scheduledAt', 'createdAt', 'status'])
    .optional()
    .default('scheduledAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type AppointmentQueryInput = z.infer<typeof appointmentQuerySchema>;

/**
 * Today's appointments query
 */
export const todayAppointmentsSchema = z.object({
  date: z.coerce.date().optional().default(() => new Date()),
});

export type TodayAppointmentsInput = z.infer<typeof todayAppointmentsSchema>;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Validate and parse appointment creation data
 */
export function validateCreateAppointment(data: unknown): CreateAppointmentInput {
  return createAppointmentSchema.parse(data);
}

/**
 * Validate and parse appointment update data
 */
export function validateUpdateAppointment(data: unknown): UpdateAppointmentInput {
  return updateAppointmentSchema.parse(data);
}

/**
 * Validate and parse appointment query parameters
 */
export function validateAppointmentQuery(data: unknown): AppointmentQueryInput {
  return appointmentQuerySchema.parse(data);
}

/**
 * Validate and parse cancel appointment data
 */
export function validateCancelAppointment(data: unknown): CancelAppointmentInput {
  return cancelAppointmentSchema.parse(data);
}
