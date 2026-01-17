'use client';

/**
 * Practice Pulse Component
 *
 * Visual activity indicator using Matrix VU meter.
 */

import { useState, useEffect } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Matrix, wave, loader } from '@/components/ui/matrix';
import { Activity, Zap } from 'lucide-react';

interface PracticePulseProps {
  todayAppointments: number;
  activeConsultations: number;
  recentActivity: number;
}

export function PracticePulse({
  todayAppointments = 0,
  activeConsultations = 0,
  recentActivity = 0,
}: PracticePulseProps) {
  // Generate VU meter levels based on activity metrics
  const [levels, setLevels] = useState<number[]>(Array(12).fill(0.1));

  useEffect(() => {
    // Create levels based on actual metrics
    const maxActivity = Math.max(todayAppointments, activeConsultations, recentActivity, 1);

    // Generate varied levels for visual interest
    const generateLevels = () => {
      return Array.from({ length: 12 }, (_, i) => {
        const baseLevel = (todayAppointments / maxActivity) * 0.3 +
          (activeConsultations / maxActivity) * 0.4 +
          (recentActivity / maxActivity) * 0.3;

        // Add some variation
        const variation = Math.sin(Date.now() / 500 + i) * 0.2 + 0.1;
        return Math.min(1, Math.max(0.1, baseLevel + variation));
      });
    };

    // Update levels periodically for animation
    const interval = setInterval(() => {
      setLevels(generateLevels());
    }, 100);

    return () => clearInterval(interval);
  }, [todayAppointments, activeConsultations, recentActivity]);

  const totalActivity = todayAppointments + activeConsultations + recentActivity;
  const activityLevel = totalActivity > 10 ? 'High' : totalActivity > 5 ? 'Moderate' : 'Low';

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity className="h-4 w-4 text-primary" />
          Practice Pulse
        </CardTitle>
        <CardDescription>
          Real-time activity visualization
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Matrix VU Meter */}
        <div className="flex justify-center py-2">
          <Matrix
            rows={7}
            cols={12}
            mode="vu"
            levels={levels}
            size={8}
            gap={2}
            palette={{
              on: 'hsl(var(--primary))',
              off: 'hsl(var(--muted))',
            }}
            ariaLabel="Practice activity level meter"
          />
        </div>

        {/* Activity Indicator */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <Zap className={`h-4 w-4 ${activityLevel === 'High' ? 'text-green-500' : activityLevel === 'Moderate' ? 'text-yellow-500' : 'text-gray-400'}`} />
            <span className="font-medium">{activityLevel} Activity</span>
          </div>
          <span className="text-muted-foreground">
            {totalActivity} events today
          </span>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t">
          <div className="text-center">
            <p className="text-lg font-semibold text-primary">{todayAppointments}</p>
            <p className="text-xs text-muted-foreground">Appointments</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-blue-500">{activeConsultations}</p>
            <p className="text-xs text-muted-foreground">Consultations</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-green-500">{recentActivity}</p>
            <p className="text-xs text-muted-foreground">Recent</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Server wrapper component
export function PracticePulseWrapper({
  todayAppointments,
  activeConsultations,
  recentActivity,
}: PracticePulseProps) {
  return (
    <PracticePulse
      todayAppointments={todayAppointments}
      activeConsultations={activeConsultations}
      recentActivity={recentActivity}
    />
  );
}
