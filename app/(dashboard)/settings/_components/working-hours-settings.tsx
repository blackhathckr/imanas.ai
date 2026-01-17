'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Clock, Save, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';

// ============================================================================
// Types
// ============================================================================

interface DaySchedule {
  enabled: boolean;
  start: string;
  end: string;
}

interface WorkingHours {
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
}

interface PracticeSettings {
  slotDuration: number;
  bufferTime: number;
  consultationFee: number | null;
  isAcceptingNew: boolean;
  workingHours: WorkingHours;
}

// ============================================================================
// Constants
// ============================================================================

const DAYS: { key: keyof WorkingHours; label: string }[] = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
];

const DEFAULT_HOURS: WorkingHours = {
  monday: { enabled: true, start: '09:00', end: '17:00' },
  tuesday: { enabled: true, start: '09:00', end: '17:00' },
  wednesday: { enabled: true, start: '09:00', end: '17:00' },
  thursday: { enabled: true, start: '09:00', end: '17:00' },
  friday: { enabled: true, start: '09:00', end: '17:00' },
  saturday: { enabled: false, start: '10:00', end: '14:00' },
  sunday: { enabled: false, start: '10:00', end: '14:00' },
};

// ============================================================================
// Component
// ============================================================================

export function WorkingHoursSettings() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [settings, setSettings] = useState<PracticeSettings>({
    slotDuration: 30,
    bufferTime: 0,
    consultationFee: null,
    isAcceptingNew: true,
    workingHours: DEFAULT_HOURS,
  });

  // Fetch current settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch('/api/settings/practice');
        if (response.ok) {
          const data = await response.json();
          setSettings({
            slotDuration: data.slotDuration || 30,
            bufferTime: data.bufferTime || 0,
            consultationFee: data.consultationFee,
            isAcceptingNew: data.isAcceptingNew ?? true,
            workingHours: data.workingHours || DEFAULT_HOURS,
          });
        }
      } catch (error) {
        console.error('Failed to fetch settings:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleDayToggle = (day: keyof WorkingHours, enabled: boolean) => {
    setSettings((prev) => ({
      ...prev,
      workingHours: {
        ...prev.workingHours,
        [day]: {
          ...prev.workingHours[day],
          enabled,
        },
      },
    }));
  };

  const handleTimeChange = (
    day: keyof WorkingHours,
    field: 'start' | 'end',
    value: string
  ) => {
    setSettings((prev) => ({
      ...prev,
      workingHours: {
        ...prev.workingHours,
        [day]: {
          ...prev.workingHours[day],
          [field]: value,
        },
      },
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/settings/practice', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save settings');
      }

      toast.success('Practice settings saved successfully');
    } catch (error) {
      console.error('Save error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const applyToWeekdays = () => {
    const mondaySchedule = settings.workingHours.monday;
    setSettings((prev) => ({
      ...prev,
      workingHours: {
        ...prev.workingHours,
        tuesday: { ...mondaySchedule },
        wednesday: { ...mondaySchedule },
        thursday: { ...mondaySchedule },
        friday: { ...mondaySchedule },
      },
    }));
    toast.info("Monday's schedule applied to all weekdays");
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Appointment Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Appointment Settings
          </CardTitle>
          <CardDescription>
            Configure your appointment duration and pricing
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="slotDuration">Slot Duration (minutes)</Label>
              <Input
                id="slotDuration"
                type="number"
                min={15}
                max={120}
                step={5}
                value={settings.slotDuration}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    slotDuration: parseInt(e.target.value) || 30,
                  }))
                }
              />
              <p className="text-xs text-muted-foreground">
                How long each appointment slot is
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bufferTime">Buffer Time (minutes)</Label>
              <Input
                id="bufferTime"
                type="number"
                min={0}
                max={60}
                step={5}
                value={settings.bufferTime}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    bufferTime: parseInt(e.target.value) || 0,
                  }))
                }
              />
              <p className="text-xs text-muted-foreground">
                Break between appointments
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="consultationFee">Consultation Fee (Rs.)</Label>
              <Input
                id="consultationFee"
                type="number"
                min={0}
                step={100}
                value={settings.consultationFee || ''}
                placeholder="0"
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    consultationFee: e.target.value ? parseFloat(e.target.value) : null,
                  }))
                }
              />
              <p className="text-xs text-muted-foreground">
                Leave empty for free consultations
              </p>
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="acceptingNew">Accept New Patients</Label>
              <p className="text-sm text-muted-foreground">
                Allow new patients to book appointments
              </p>
            </div>
            <Switch
              id="acceptingNew"
              checked={settings.isAcceptingNew}
              onCheckedChange={(checked) =>
                setSettings((prev) => ({ ...prev, isAcceptingNew: checked }))
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Working Hours */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Working Hours</CardTitle>
              <CardDescription>
                Set your availability for each day of the week
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={applyToWeekdays}>
              Apply Monday to Weekdays
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {DAYS.map(({ key, label }) => (
              <div
                key={key}
                className="flex items-center gap-4 rounded-lg border p-4"
              >
                <div className="flex items-center gap-3 min-w-[140px]">
                  <Switch
                    checked={settings.workingHours[key].enabled}
                    onCheckedChange={(checked) => handleDayToggle(key, checked)}
                  />
                  <span
                    className={
                      settings.workingHours[key].enabled
                        ? 'font-medium'
                        : 'text-muted-foreground'
                    }
                  >
                    {label}
                  </span>
                </div>

                {settings.workingHours[key].enabled ? (
                  <div className="flex items-center gap-2 flex-1">
                    <Input
                      type="time"
                      value={settings.workingHours[key].start}
                      onChange={(e) => handleTimeChange(key, 'start', e.target.value)}
                      className="w-32"
                    />
                    <span className="text-muted-foreground">to</span>
                    <Input
                      type="time"
                      value={settings.workingHours[key].end}
                      onChange={(e) => handleTimeChange(key, 'end', e.target.value)}
                      className="w-32"
                    />
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">Closed</span>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Settings
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
