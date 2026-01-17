/**
 * Create Razorpay Order API
 *
 * POST /api/payments/create-order - Create a Razorpay order for an appointment
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { createRazorpayOrder, isRazorpayConfigured, getRazorpayKeyId } from '@/lib/payments/razorpay';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        { error: 'Payment gateway not configured' },
        { status: 503 }
      );
    }

    const { appointmentId } = await request.json();

    if (!appointmentId) {
      return NextResponse.json(
        { error: 'Appointment ID is required' },
        { status: 400 }
      );
    }

    // Get appointment and payment
    const payment = await prisma.payment.findUnique({
      where: { appointmentId },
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

    // Check if already paid
    if (payment.status === 'PAID') {
      return NextResponse.json(
        { error: 'Payment already completed' },
        { status: 400 }
      );
    }

    // If order already exists and is valid, return it
    if (payment.razorpayOrderId) {
      return NextResponse.json({
        orderId: payment.razorpayOrderId,
        keyId: getRazorpayKeyId(),
        amount: Number(payment.amount),
        currency: payment.currency,
        appointmentId: payment.appointmentId,
        prefill: {
          name: `${session.user.firstName} ${session.user.lastName}`,
          email: session.user.email,
          contact: session.user.phone || '',
        },
      });
    }

    // Create Razorpay order
    const order = await createRazorpayOrder({
      amount: Number(payment.amount),
      currency: payment.currency,
      receipt: `apt_${appointmentId}`,
      notes: {
        appointmentId,
        patientId: payment.appointment.patientId,
        psychiatristId: payment.appointment.psychiatristId,
      },
    });

    // Update payment with order ID
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        razorpayOrderId: order.id,
      },
    });

    return NextResponse.json({
      orderId: order.id,
      keyId: getRazorpayKeyId(),
      amount: Number(payment.amount),
      currency: payment.currency,
      appointmentId: payment.appointmentId,
      prefill: {
        name: `${session.user.firstName} ${session.user.lastName}`,
        email: session.user.email,
        contact: session.user.phone || '',
      },
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: 'Failed to create payment order' },
      { status: 500 }
    );
  }
}
