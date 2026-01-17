'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  CreditCard,
  Loader2,
  CheckCircle,
  Shield,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

// ============================================================================
// Types
// ============================================================================

interface PaymentCheckoutProps {
  appointmentId: string;
  amount: number;
  currency: string;
  appointment: {
    scheduledAt: string;
    type: string;
    duration: number;
    psychiatrist: {
      firstName: string;
      lastName: string;
      clinicName: string | null;
    };
  };
  user: {
    name: string;
    email: string;
    phone: string;
  };
}

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

// ============================================================================
// Component
// ============================================================================

export function PaymentCheckout({
  appointmentId,
  amount,
  currency,
  appointment,
  user,
}: PaymentCheckoutProps) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);

  // Load Razorpay script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => setRazorpayLoaded(true);
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handlePayment = async () => {
    if (!razorpayLoaded) {
      toast.error('Payment gateway is loading. Please try again.');
      return;
    }

    setIsLoading(true);

    try {
      // Create order
      const orderResponse = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appointmentId }),
      });

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(orderData.error || 'Failed to create order');
      }

      // Open Razorpay checkout
      const options = {
        key: orderData.keyId,
        amount: orderData.amount * 100, // Amount in paise
        currency: orderData.currency,
        name: 'imanas.ai',
        description: `Appointment with Dr. ${appointment.psychiatrist.firstName} ${appointment.psychiatrist.lastName}`,
        order_id: orderData.orderId,
        prefill: orderData.prefill,
        theme: {
          color: '#6366f1', // Primary color
          backdrop_color: resolvedTheme === 'dark' ? 'rgba(0, 0, 0, 0.7)' : 'rgba(0, 0, 0, 0.4)',
        },
        handler: async (response: RazorpayResponse) => {
          setIsProcessing(true);

          try {
            // Verify payment
            const verifyResponse = await fetch('/api/payments/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            });

            const verifyData = await verifyResponse.json();

            if (!verifyResponse.ok) {
              throw new Error(verifyData.error || 'Payment verification failed');
            }

            setIsSuccess(true);
            toast.success('Payment successful! Your appointment is confirmed.');

            // Redirect after delay
            setTimeout(() => {
              router.push('/patient/appointments');
            }, 2000);
          } catch (error) {
            console.error('Verification error:', error);
            toast.error('Payment verification failed. Please contact support.');
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsLoading(false);
            toast.info('Payment cancelled');
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.error('Payment error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to initiate payment');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <Dialog open={true}>
        <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader className="text-center sm:text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30 mb-4">
              <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <DialogTitle className="text-xl">Payment Successful!</DialogTitle>
            <DialogDescription className="text-center">
              Your appointment with Dr. {appointment.psychiatrist.firstName} {appointment.psychiatrist.lastName} has been confirmed.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>{format(new Date(appointment.scheduledAt), 'EEEE, MMMM d, yyyy')}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>{format(new Date(appointment.scheduledAt), 'h:mm a')}</span>
            </div>
            <p className="text-sm text-muted-foreground animate-pulse">
              Redirecting to your appointments...
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Appointment Details */}
      <Card>
        <CardHeader>
          <CardTitle>Appointment Details</CardTitle>
          <CardDescription>Review your appointment information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Psychiatrist */}
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-medium">
              {appointment.psychiatrist.firstName[0]}
              {appointment.psychiatrist.lastName[0]}
            </div>
            <div>
              <p className="font-medium">
                Dr. {appointment.psychiatrist.firstName} {appointment.psychiatrist.lastName}
              </p>
              {appointment.psychiatrist.clinicName && (
                <p className="text-sm text-muted-foreground">
                  {appointment.psychiatrist.clinicName}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {/* Date & Time */}
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">
                  {format(new Date(appointment.scheduledAt), 'EEEE, MMMM d, yyyy')}
                </p>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(appointment.scheduledAt), 'h:mm a')} -{' '}
                  {appointment.duration} minutes
                </p>
              </div>
            </div>

            {/* Type */}
            <div className="flex items-center gap-3">
              {appointment.type === 'IN_PERSON' ? (
                <MapPin className="h-5 w-5 text-muted-foreground" />
              ) : (
                <Video className="h-5 w-5 text-muted-foreground" />
              )}
              <p>
                {appointment.type === 'IN_PERSON' ? 'In-Person Visit' : 'Video Consultation'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Payment Summary
          </CardTitle>
          <CardDescription>
            Secure payment powered by Razorpay
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Amount */}
          <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Consultation Fee</span>
              <span className="text-2xl font-bold">
                {currency === 'INR' ? 'Rs.' : currency} {amount}
              </span>
            </div>
          </div>

          {/* Security Badge */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Shield className="h-4 w-4" />
            <span>Your payment is secure and encrypted</span>
          </div>

          {/* Payment Methods */}
          <div className="flex items-center gap-2">
            <Badge variant="outline">UPI</Badge>
            <Badge variant="outline">Cards</Badge>
            <Badge variant="outline">Net Banking</Badge>
            <Badge variant="outline">Wallets</Badge>
          </div>

          {/* Pay Button */}
          <Button
            className="w-full h-12 text-lg"
            onClick={handlePayment}
            disabled={isLoading || isProcessing || !razorpayLoaded}
          >
            {isLoading || isProcessing ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                {isProcessing ? 'Verifying...' : 'Processing...'}
              </>
            ) : (
              <>
                <CreditCard className="mr-2 h-5 w-5" />
                Pay {currency === 'INR' ? 'Rs.' : currency} {amount}
              </>
            )}
          </Button>

          {/* Cancel Link */}
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => router.push('/patient/appointments')}
            disabled={isLoading || isProcessing}
          >
            Cancel and Pay Later
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
