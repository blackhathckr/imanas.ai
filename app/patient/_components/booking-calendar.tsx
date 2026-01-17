'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  format,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addWeeks,
  subWeeks,
  isSameDay,
  isToday,
  addDays,
  isBefore,
  startOfDay,
  parse,
  set,
} from 'date-fns';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  Loader2,
  User,
  Check,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageLoadingState } from '@/components/ui/page-loading-state';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ============================================================================
// Types
// ============================================================================

interface Psychiatrist {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  psychiatristProfile: {
    specialization: string | null;
    clinicName: string | null;
    consultationFee: number | null;
    slotDuration: number;
    bufferTime: number;
    workingHours: WorkingHours | null;
  } | null;
}

interface WorkingHours {
  [key: string]: {
    enabled: boolean;
    start: string;
    end: string;
  };
}

interface TimeSlot {
  time: string;
  datetime: Date;
  isAvailable: boolean;
  isBooked: boolean;
}

interface BookingCalendarProps {
  psychiatrists: Psychiatrist[];
  initialPsychiatristId?: string;
}

// ============================================================================
// Constants
// ============================================================================

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ============================================================================
// Helper Functions
// ============================================================================

function generateTimeSlots(
  date: Date,
  workingHours: WorkingHours | null,
  slotDuration: number,
  bufferTime: number,
  bookedSlots: Date[]
): TimeSlot[] {
  const dayName = DAYS[date.getDay()];
  const dayHours = workingHours?.[dayName];

  if (!dayHours?.enabled) {
    return [];
  }

  const slots: TimeSlot[] = [];
  const [startHour, startMinute] = dayHours.start.split(':').map(Number);
  const [endHour, endMinute] = dayHours.end.split(':').map(Number);

  let currentTime = set(date, { hours: startHour, minutes: startMinute, seconds: 0, milliseconds: 0 });
  const endTime = set(date, { hours: endHour, minutes: endMinute, seconds: 0, milliseconds: 0 });
  const now = new Date();

  while (isBefore(currentTime, endTime)) {
    const isPast = isBefore(currentTime, now);
    const isBooked = bookedSlots.some(
      (bookedTime) => Math.abs(bookedTime.getTime() - currentTime.getTime()) < 60000 // Within 1 minute
    );

    slots.push({
      time: format(currentTime, 'HH:mm'),
      datetime: new Date(currentTime),
      isAvailable: !isPast && !isBooked,
      isBooked,
    });

    currentTime = new Date(currentTime.getTime() + (slotDuration + bufferTime) * 60000);
  }

  return slots;
}

// ============================================================================
// Component
// ============================================================================

export function BookingCalendar({ psychiatrists, initialPsychiatristId }: BookingCalendarProps) {
  const router = useRouter();
  const [currentWeekStart, setCurrentWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 0 })
  );
  const [selectedPsychiatrist, setSelectedPsychiatrist] = useState<Psychiatrist | null>(
    psychiatrists.find((p) => p.id === initialPsychiatristId) || psychiatrists[0] || null
  );
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [bookedSlots, setBookedSlots] = useState<Date[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [showBookingDialog, setShowBookingDialog] = useState(false);
  const [appointmentType, setAppointmentType] = useState<'IN_PERSON' | 'TELEMEDICINE'>('IN_PERSON');
  const [reasonForVisit, setReasonForVisit] = useState('');

  // Fetch booked slots when psychiatrist or week changes
  useEffect(() => {
    if (!selectedPsychiatrist) return;

    const fetchBookedSlots = async () => {
      setIsLoading(true);
      try {
        const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 0 });
        const response = await fetch(
          `/api/patient/availability?psychiatristId=${selectedPsychiatrist.id}&start=${currentWeekStart.toISOString()}&end=${weekEnd.toISOString()}`
        );

        if (response.ok) {
          const data = await response.json();
          setBookedSlots(data.bookedSlots.map((s: string) => new Date(s)));
        }
      } catch (error) {
        console.error('Failed to fetch availability:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBookedSlots();
  }, [selectedPsychiatrist, currentWeekStart]);

  // Generate week days
  const weekDays = useMemo(() => {
    return eachDayOfInterval({
      start: currentWeekStart,
      end: endOfWeek(currentWeekStart, { weekStartsOn: 0 }),
    });
  }, [currentWeekStart]);

  // Generate slots for selected date
  const slotsForSelectedDate = useMemo(() => {
    if (!selectedDate || !selectedPsychiatrist?.psychiatristProfile) {
      return [];
    }

    return generateTimeSlots(
      selectedDate,
      selectedPsychiatrist.psychiatristProfile.workingHours as WorkingHours,
      selectedPsychiatrist.psychiatristProfile.slotDuration,
      selectedPsychiatrist.psychiatristProfile.bufferTime,
      bookedSlots
    );
  }, [selectedDate, selectedPsychiatrist, bookedSlots]);

  // Check if a day has available slots
  const dayHasSlots = (date: Date): boolean => {
    if (!selectedPsychiatrist?.psychiatristProfile) return false;

    const dayName = DAYS[date.getDay()];
    const dayHours = (selectedPsychiatrist.psychiatristProfile.workingHours as WorkingHours)?.[dayName];

    return dayHours?.enabled ?? false;
  };

  // Navigation handlers
  const goToPreviousWeek = () => {
    const newWeekStart = subWeeks(currentWeekStart, 1);
    if (!isBefore(newWeekStart, startOfDay(new Date()))) {
      setCurrentWeekStart(newWeekStart);
    }
  };

  const goToNextWeek = () => {
    setCurrentWeekStart(addWeeks(currentWeekStart, 1));
  };

  const goToToday = () => {
    setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 }));
  };

  // Handle booking
  const handleBookAppointment = async () => {
    if (!selectedSlot || !selectedPsychiatrist) return;

    setIsBooking(true);
    try {
      const response = await fetch('/api/patient/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          psychiatristId: selectedPsychiatrist.id,
          scheduledAt: selectedSlot.datetime.toISOString(),
          type: appointmentType,
          reasonForVisit,
          duration: selectedPsychiatrist.psychiatristProfile?.slotDuration || 30,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to book appointment');
      }

      toast.success('Appointment booked successfully!');
      setShowBookingDialog(false);
      setSelectedSlot(null);
      setReasonForVisit('');

      // Redirect to payment if needed
      if (data.paymentUrl) {
        router.push(data.paymentUrl);
      } else {
        router.push('/patient/appointments');
      }
    } catch (error) {
      console.error('Booking error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to book appointment');
    } finally {
      setIsBooking(false);
    }
  };

  const isPastDate = (date: Date) => isBefore(startOfDay(date), startOfDay(new Date()));

  return (
    <div className="space-y-6">
      {/* Psychiatrist Selection */}
      {psychiatrists.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Select Psychiatrist</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {psychiatrists.map((psych) => (
                <button
                  key={psych.id}
                  onClick={() => {
                    setSelectedPsychiatrist(psych);
                    setSelectedDate(null);
                    setSelectedSlot(null);
                  }}
                  className={cn(
                    'flex items-start gap-3 rounded-lg border p-4 text-left transition-all',
                    selectedPsychiatrist?.id === psych.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  )}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-medium">
                    {psych.firstName[0]}
                    {psych.lastName[0]}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">
                      Dr. {psych.firstName} {psych.lastName}
                    </p>
                    {psych.psychiatristProfile?.specialization && (
                      <p className="text-sm text-muted-foreground">
                        {psych.psychiatristProfile.specialization}
                      </p>
                    )}
                    {psych.psychiatristProfile?.consultationFee && (
                      <Badge variant="secondary" className="mt-1">
                        Rs. {psych.psychiatristProfile.consultationFee}
                      </Badge>
                    )}
                  </div>
                  {selectedPsychiatrist?.id === psych.id && (
                    <Check className="h-5 w-5 text-primary" />
                  )}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Calendar View */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Select Date & Time
              </CardTitle>
              <CardDescription>
                {selectedPsychiatrist
                  ? `Book with Dr. ${selectedPsychiatrist.firstName} ${selectedPsychiatrist.lastName}`
                  : 'Select a psychiatrist first'}
              </CardDescription>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-2">
              <Button variant="outline" size="sm" onClick={goToToday} className="hidden sm:flex">
                Today
              </Button>
              <Button variant="outline" size="icon" onClick={goToPreviousWeek}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[120px] sm:min-w-[150px] text-center text-xs sm:text-sm font-medium">
                {format(currentWeekStart, 'MMM d')} -{' '}
                {format(endOfWeek(currentWeekStart, { weekStartsOn: 0 }), 'MMM d, yyyy')}
              </span>
              <Button variant="outline" size="icon" onClick={goToNextWeek}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <PageLoadingState feature="patient" title="Loading availability..." />
          ) : !selectedPsychiatrist ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <User className="mr-2 h-5 w-5" />
              Please select a psychiatrist to view availability
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {/* Day Headers */}
              {DAY_LABELS.map((day, index) => (
                <div
                  key={day}
                  className="text-center text-xs sm:text-sm font-medium text-muted-foreground pb-2"
                >
                  <span className="hidden sm:inline">{day}</span>
                  <span className="sm:hidden">{day.charAt(0)}</span>
                </div>
              ))}

              {/* Day Cells */}
              {weekDays.map((day) => {
                const hasSlots = dayHasSlots(day);
                const isPast = isPastDate(day);
                const isSelected = selectedDate && isSameDay(day, selectedDate);

                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => {
                      if (!isPast && hasSlots) {
                        setSelectedDate(day);
                        setSelectedSlot(null);
                      }
                    }}
                    disabled={isPast || !hasSlots}
                    className={cn(
                      'relative flex flex-col items-center justify-center rounded-lg border p-2 sm:p-4 transition-all min-h-[60px] sm:min-h-[80px]',
                      isSelected && 'border-primary bg-primary/10',
                      isToday(day) && !isSelected && 'border-primary/50',
                      isPast && 'opacity-50 cursor-not-allowed',
                      !hasSlots && !isPast && 'bg-muted/50',
                      !isPast && hasSlots && !isSelected && 'hover:border-primary/50 cursor-pointer'
                    )}
                  >
                    <span
                      className={cn(
                        'text-sm sm:text-lg font-medium',
                        isToday(day) && 'text-primary'
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                    {hasSlots ? (
                      <span className="text-[10px] sm:text-xs text-green-600 mt-0.5 sm:mt-1">
                        <span className="hidden sm:inline">Available</span>
                        <span className="sm:hidden">Open</span>
                      </span>
                    ) : (
                      <span className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1">
                        <span className="hidden sm:inline">Unavailable</span>
                        <span className="sm:hidden">-</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Time Slots */}
      {selectedDate && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Available Times - {format(selectedDate, 'EEEE, MMMM d')}
            </CardTitle>
            <CardDescription>
              {selectedPsychiatrist?.psychiatristProfile?.slotDuration || 30} minute appointments
            </CardDescription>
          </CardHeader>
          <CardContent>
            {slotsForSelectedDate.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No available slots for this day
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                {slotsForSelectedDate.map((slot) => (
                  <button
                    key={slot.time}
                    onClick={() => {
                      if (slot.isAvailable) {
                        setSelectedSlot(slot);
                        setShowBookingDialog(true);
                      }
                    }}
                    disabled={!slot.isAvailable}
                    className={cn(
                      'rounded-lg border px-3 py-2 text-sm font-medium transition-all',
                      slot.isAvailable &&
                        'hover:border-primary hover:bg-primary/5 cursor-pointer',
                      !slot.isAvailable && 'opacity-50 cursor-not-allowed bg-muted',
                      slot.isBooked && 'bg-red-50 border-red-200 text-red-600',
                      selectedSlot?.time === slot.time && 'border-primary bg-primary/10'
                    )}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Booking Confirmation Dialog */}
      <Dialog open={showBookingDialog} onOpenChange={setShowBookingDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Appointment</DialogTitle>
            <DialogDescription>
              Book your appointment with Dr. {selectedPsychiatrist?.firstName}{' '}
              {selectedPsychiatrist?.lastName}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="rounded-lg bg-muted p-4">
              <div className="flex items-center gap-4">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">
                    {selectedDate && format(selectedDate, 'EEEE, MMMM d, yyyy')}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {selectedSlot?.time} -{' '}
                    {selectedPsychiatrist?.psychiatristProfile?.slotDuration || 30} min
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Appointment Type</Label>
              <Select
                value={appointmentType}
                onValueChange={(value) =>
                  setAppointmentType(value as 'IN_PERSON' | 'TELEMEDICINE')
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="IN_PERSON">In Person</SelectItem>
                  <SelectItem value="TELEMEDICINE">Telemedicine</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Reason for Visit (Optional)</Label>
              <Textarea
                placeholder="Briefly describe the reason for your visit..."
                value={reasonForVisit}
                onChange={(e) => setReasonForVisit(e.target.value)}
                rows={3}
              />
            </div>

            {selectedPsychiatrist?.psychiatristProfile?.consultationFee && (
              <div className="rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Consultation Fee</span>
                  <span className="text-lg font-bold">
                    Rs. {selectedPsychiatrist.psychiatristProfile.consultationFee}
                  </span>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowBookingDialog(false)}
              disabled={isBooking}
            >
              Cancel
            </Button>
            <Button onClick={handleBookAppointment} disabled={isBooking}>
              {isBooking ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Booking...
                </>
              ) : (
                'Confirm Booking'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
