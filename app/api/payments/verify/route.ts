/**
 * Verify Razorpay Payment API
 *
 * POST /api/payments/verify - Verify a Razorpay payment
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { verifyPaymentSignature } from '@/lib/payments/razorpay';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      await request.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        { error: 'Missing payment details' },
        { status: 400 }
      );
    }

    // Verify signature
    const isValid = verifyPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid payment signature' },
        { status: 400 }
      );
    }

    // Find payment by order ID
    const payment = await prisma.payment.findFirst({
      where: { razorpayOrderId: razorpay_order_id },
      include: {
        appointment: {
          include: {
            patient: true,
            psychiatrist: true,
          },
        },
      },
    });

    if (!payment) {
      return NextResponse.json(
        { error: 'Payment record not found' },
        { status: 404 }
      );
    }

    // Verify the user owns this payment
    if (payment.appointment.patient.userId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Update payment and appointment
    const [updatedPayment, updatedAppointment] = await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          status: 'PAID',
          paidAt: new Date(),
        },
      }),
      prisma.appointment.update({
        where: { id: payment.appointmentId },
        data: {
          paymentStatus: 'PAID',
          status: 'CONFIRMED',
        },
      }),
    ]);

    // Create notifications
    await prisma.$transaction([
      // Notification for patient
      prisma.notification.create({
        data: {
          userId: session.user.id,
          type: 'PAYMENT_RECEIVED',
          title: 'Payment Successful',
          message: `Your payment of Rs. ${Number(payment.amount)} for the appointment with Dr. ${payment.appointment.psychiatrist.firstName} ${payment.appointment.psychiatrist.lastName} has been received.`,
          actionUrl: `/patient/appointments`,
        },
      }),
      // Notification for psychiatrist
      prisma.notification.create({
        data: {
          userId: payment.appointment.psychiatristId,
          type: 'PAYMENT_RECEIVED',
          title: 'Payment Received',
          message: `Payment of Rs. ${Number(payment.amount)} received from ${payment.appointment.patient.firstName} ${payment.appointment.patient.lastName} for appointment on ${payment.appointment.scheduledAt.toLocaleDateString()}.`,
          actionUrl: `/appointments/${payment.appointmentId}`,
        },
      }),
    ]);

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'UPDATE',
        entityType: 'Payment',
        entityId: payment.id,
        changes: {
          type: 'payment_completed',
          razorpayPaymentId: razorpay_payment_id,
          amount: Number(payment.amount),
        },
      },
    });

    return NextResponse.json({
      message: 'Payment verified successfully',
      payment: updatedPayment,
      appointment: updatedAppointment,
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    return NextResponse.json(
      { error: 'Failed to verify payment' },
      { status: 500 }
    );
  }
}
