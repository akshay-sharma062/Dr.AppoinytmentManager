'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Plus, Save, X } from 'lucide-react';
import { DoctorShell } from '@/components/DoctorShell';
import { apiFetch, ApiError } from '@/lib/api';
import { Schedule } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const DAYS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export default function DoctorSchedulePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [workingDays, setWorkingDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [slotDuration, setSlotDuration] = useState(30);
  const [breakStart, setBreakStart] = useState('13:00');
  const [breakEnd, setBreakEnd] = useState('14:00');
  const [dailyAppointmentLimit, setDailyAppointmentLimit] = useState(20);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [newBlockedDate, setNewBlockedDate] = useState('');

  useEffect(() => {
    apiFetch<{ schedule: Schedule }>('/doctor/schedule')
      .then((data) => {
        const s = data.schedule;
        setWorkingDays(s.workingDays);
        setStartTime(s.startTime);
        setEndTime(s.endTime);
        setSlotDuration(s.slotDuration);
        setBreakStart(s.breakStart || '');
        setBreakEnd(s.breakEnd || '');
        setDailyAppointmentLimit(s.dailyAppointmentLimit);
        setBlockedDates(s.blockedDates || []);
      })
      .catch(() => toast.error('Failed to load schedule'))
      .finally(() => setLoading(false));
  }, []);

  const toggleDay = (day: number) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const addBlockedDate = () => {
    if (!newBlockedDate) return;
    if (blockedDates.includes(newBlockedDate)) return;
    setBlockedDates((prev) => [...prev, newBlockedDate].sort());
    setNewBlockedDate('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/doctor/schedule', {
        method: 'PUT',
        body: JSON.stringify({
          workingDays,
          startTime,
          endTime,
          slotDuration: Number(slotDuration),
          breakStart: breakStart || '',
          breakEnd: breakEnd || '',
          blockedDates,
          dailyAppointmentLimit: Number(dailyAppointmentLimit),
        }),
      });
      toast.success('Schedule updated! Available slots recalculated.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update schedule');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DoctorShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Schedule & Availability</h1>
          <p className="text-sm text-slate-500">
            Configure working hours, slot duration, breaks, and unavailable dates.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Clinic Hours Configuration</CardTitle>
            <CardDescription>
              Patients can only book slots generated from these rules.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <form onSubmit={handleSave} className="space-y-6">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Working Days
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {DAYS.map((d) => {
                      const active = workingDays.includes(d.value);
                      return (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => toggleDay(d.value)}
                          className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-teal-700 bg-teal-700 text-white'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Start Time
                    </label>
                    <Input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      End Time
                    </label>
                    <Input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Slot Duration (minutes)
                    </label>
                    <select
                      value={slotDuration}
                      onChange={(e) => setSlotDuration(Number(e.target.value))}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      <option value={15}>15 minutes</option>
                      <option value={20}>20 minutes</option>
                      <option value={30}>30 minutes</option>
                      <option value={45}>45 minutes</option>
                      <option value={60}>60 minutes</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Daily Appointment Limit
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={dailyAppointmentLimit}
                      onChange={(e) => setDailyAppointmentLimit(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Break Start (Optional)
                    </label>
                    <Input
                      type="time"
                      value={breakStart}
                      onChange={(e) => setBreakStart(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Break End (Optional)
                    </label>
                    <Input
                      type="time"
                      value={breakEnd}
                      onChange={(e) => setBreakEnd(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Unavailable / Blocked Dates
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="date"
                      value={newBlockedDate}
                      onChange={(e) => setNewBlockedDate(e.target.value)}
                      className="max-w-xs"
                    />
                    <Button type="button" variant="outline" onClick={addBlockedDate}>
                      <Plus className="h-4 w-4" />
                      Block Date
                    </Button>
                  </div>
                  {blockedDates.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {blockedDates.map((d) => (
                        <span
                          key={d}
                          className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700"
                        >
                          {d}
                          <button
                            type="button"
                            onClick={() =>
                              setBlockedDates((prev) => prev.filter((item) => item !== d))
                            }
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving Schedule...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Schedule
                    </>
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </DoctorShell>
  );
}

