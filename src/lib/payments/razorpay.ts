/**
 * Razorpay Integration
 *
 * Utility functions for Razorpay payment processing.
 */

import Razorpay from 'razorpay';
import crypto from 'crypto';

// ============================================================================
// Configuration
// ============================================================================

const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

/**
 * Get Razorpay instance
 */
export function getRazorpayInstance(): Razorpay {
  if (!razorpayKeyId || !razorpayKeySecret) {
    throw new Error('Razorpay credentials not configured');
  }

  return new Razorpay({
    key_id: razorpayKeyId,
    key_secret: razorpayKeySecret,
  });
}

/**
 * Check if Razorpay is configured
 */
export function isRazorpayConfigured(): boolean {
  return !!(razorpayKeyId && razorpayKeySecret);
}

/**
 * Get Razorpay key ID for client
 */
export function getRazorpayKeyId(): string {
  if (!razorpayKeyId) {
    throw new Error('Razorpay key ID not configured');
  }
  return razorpayKeyId;
}

// ============================================================================
// Order Management
// ============================================================================

interface CreateOrderOptions {
  amount: number; // Amount in rupees
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}

interface RazorpayOrder {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: string;
  notes: Record<string, string>;
  created_at: number;
}

/**
 * Create a Razorpay order
 */
export async function createRazorpayOrder(
  options: CreateOrderOptions
): Promise<RazorpayOrder> {
  const razorpay = getRazorpayInstance();

  const order = await razorpay.orders.create({
    amount: Math.round(options.amount * 100), // Convert to paise
    currency: options.currency || 'INR',
    receipt: options.receipt,
    notes: options.notes || {},
  });

  return order as RazorpayOrder;
}

/**
 * Fetch a Razorpay order by ID
 */
export async function fetchRazorpayOrder(orderId: string): Promise<RazorpayOrder> {
  const razorpay = getRazorpayInstance();
  const order = await razorpay.orders.fetch(orderId);
  return order as RazorpayOrder;
}

// ============================================================================
// Payment Verification
// ============================================================================

interface VerifyPaymentOptions {
  orderId: string;
  paymentId: string;
  signature: string;
}

/**
 * Verify Razorpay payment signature
 */
export function verifyPaymentSignature(options: VerifyPaymentOptions): boolean {
  if (!razorpayKeySecret) {
    throw new Error('Razorpay key secret not configured');
  }

  const { orderId, paymentId, signature } = options;

  const generatedSignature = crypto
    .createHmac('sha256', razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return generatedSignature === signature;
}

// ============================================================================
// Refund Management
// ============================================================================

interface RefundOptions {
  paymentId: string;
  amount?: number; // Amount in rupees, if not provided full refund
  notes?: Record<string, string>;
}

interface RazorpayRefund {
  id: string;
  entity: string;
  amount: number;
  currency: string;
  payment_id: string;
  notes: Record<string, string>;
  receipt: string | null;
  status: string;
  speed_requested: string;
  speed_processed: string;
  created_at: number;
}

/**
 * Create a refund for a payment
 */
export async function createRefund(options: RefundOptions): Promise<RazorpayRefund> {
  const razorpay = getRazorpayInstance();

  const refund = await razorpay.payments.refund(options.paymentId, {
    amount: options.amount ? Math.round(options.amount * 100) : undefined,
    notes: options.notes || {},
  });

  return refund as unknown as RazorpayRefund;
}

/**
 * Fetch payment details
 */
export async function fetchPayment(paymentId: string) {
  const razorpay = getRazorpayInstance();
  return razorpay.payments.fetch(paymentId);
}
