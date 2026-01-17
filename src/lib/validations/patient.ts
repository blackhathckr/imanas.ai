/**
 * Patient Validation Schemas
 *
 * Zod schemas for patient-related operations including
 * creation, updates, and queries.
 */

import { z } from 'zod';

// ============================================================================
// BASE SCHEMAS
// ============================================================================

const nameSchema = z
  .string()
  .min(2, 'Name must be at least 2 characters')
  .max(50, 'Name must be less than 50 characters')
  .trim();

const phoneSchema = z
  .string()
  .min(10, 'Phone number must be at least 10 digits')
  .max(15, 'Phone number must be less than 15 digits')
  .regex(/^[+]?[\d\s-]+$/, 'Invalid phone number format');

const emailSchema = z
  .string()
  .email('Invalid email address')
  .max(255, 'Email must be less than 255 characters')
  .toLowerCase()
  .trim()
  .optional()
  .or(z.literal(''));

const genderSchema = z.enum(['Male', 'Female', 'Other', 'Prefer not to say']).optional();

const bloodGroupSchema = z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional();

// ============================================================================
// PATIENT SCHEMAS
// ============================================================================

/**
 * Create patient schema
 */
export const createPatientSchema = z.object({
  // Basic Info
  firstName: nameSchema,
  lastName: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  dateOfBirth: z.coerce.date().optional(),
  gender: genderSchema,
  address: z.string().max(500, 'Address must be less than 500 characters').optional(),

  // Medical Info
  bloodGroup: bloodGroupSchema,
  emergencyContact: z.string().max(100).optional(),
  emergencyPhone: z
    .string()
    .min(10, 'Emergency phone must be at least 10 digits')
    .max(15, 'Emergency phone must be less than 15 digits')
    .regex(/^[+]?[\d\s-]+$/, 'Invalid phone number format')
    .optional()
    .or(z.literal('')),
  medicalHistory: z.string().max(5000, 'Medical history must be less than 5000 characters').optional(),
  allergies: z.string().max(1000, 'Allergies must be less than 1000 characters').optional(),
  currentMedications: z.string().max(2000, 'Current medications must be less than 2000 characters').optional(),
  previousDiagnosis: z.string().max(2000, 'Previous diagnosis must be less than 2000 characters').optional(),

  // Notes
  notes: z.string().max(5000, 'Notes must be less than 5000 characters').optional(),
});

export type CreatePatientInput = z.infer<typeof createPatientSchema>;

/**
 * Update patient schema
 */
export const updatePatientSchema = createPatientSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;

/**
 * Patient query parameters schema
 */
export const patientQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  search: z.string().optional(),
  isActive: z
    .string()
    .optional()
    .transform((val) => {
      if (val === 'true') return true;
      if (val === 'false') return false;
      return undefined;
    }),
  sortBy: z
    .enum(['createdAt', 'firstName', 'lastName', 'updatedAt'])
    .optional()
    .default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type PatientQueryInput = z.infer<typeof patientQuerySchema>;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Validate and parse patient creation data
 */
export function validateCreatePatient(data: unknown): CreatePatientInput {
  return createPatientSchema.parse(data);
}

/**
 * Validate and parse patient update data
 */
export function validateUpdatePatient(data: unknown): UpdatePatientInput {
  return updatePatientSchema.parse(data);
}

/**
 * Validate and parse patient query parameters
 */
export function validatePatientQuery(data: unknown): PatientQueryInput {
  return patientQuerySchema.parse(data);
}
