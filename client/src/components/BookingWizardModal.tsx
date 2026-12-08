'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Calendar,
  Clock,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Doctor, TimeSlot } from '@/types';
import { apiFetch, ApiError } from '@/lib/api';
import { formatDateReadable, formatTime12h, getTodayDateString } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface BookingWizardModalProps {
  doctor: Doctor | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function BookingWizardModal({
  doctor,
  open,
  onOpenChange,
  onSuccess,
}: BookingWizardModalProps) {
  const { user } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  // Step 1: Date selection, Step 2: Time slot selection, Step 3: Reason & Notes, Step 4: Confirmation
  const [date, setDate] = useState(getTodayDateString());
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(1);
      setDate(getTodayDateString());
      setSelectedSlot(null);
      setReason('');
      setNotes('');
    }
  }, [open, doctor?.id]);

  useEffect(() => {
    if (!open || !doctor || !date) return;

    let cancelled = false;
    async function loadSlots() {
      setLoadingSlots(true);
      setAvailabilityMessage('');
      setSelectedSlot(null);
      try {
        const data = await apiFetch<{
          date: string;
          isAvailable: boolean;
          slots: TimeSlot[];
          reason?: string;
        }>(`/doctors/${doctor!.id}/availability?date=${date}`);

        if (!cancelled) {
          setSlots(data.slots);
          if (!data.isAvailable) {
            setAvailabilityMessage(data.reason || 'No slots available on this date');
          }
        }
      } catch (err) {
        if (!cancelled) {
          setSlots([]);
          setAvailabilityMessage(
            err instanceof ApiError ? err.message : 'Could not fetch available slots'
          );
        }
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    }

    loadSlots();
    return () => {
      cancelled = true;
    };
  }, [open, doctor, date]);

  if (!doctor) return null;

  const handleConfirmBooking = async () => {
    if (!user) {
      toast.info('Please log in as a patient to complete your booking');
      onOpenChange(false);
      router.push('/login');
      return;
    }

    if (user.role !== 'PATIENT') {
      toast.error('Only patient accounts can book appointments');
      return;
    }

    if (!selectedSlot) return;

    setSubmitting(true);
    try {
      await apiFetch('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: doctor.id,
          appointmentDate: date,
          startTime: selectedSlot.startTime,
          reason: reason.trim(),
          notes: notes.trim(),
        }),
      });

      toast.success('Appointment booked! Status is PENDING doctor confirmation.');
      onOpenChange(false);
      if (onSuccess) {
        onSuccess();
      } else {
        router.push('/dashboard/appointments');
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Booking failed';
      toast.error(msg);
      if (err instanceof ApiError && err.status === 409) {
        setStep(2);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Book Appointment</DialogTitle>
          <DialogDescription>
            {doctor.name} • {doctor.specialization} • ₹{doctor.consultationFee}
          </DialogDescription>
        </DialogHeader>

        {/* Stepper */}
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium">
          {[
            { num: 1, label: 'Date' },
            { num: 2, label: 'Time Slot' },
            { num: 3, label: 'Details' },
            { num: 4, label: 'Confirm' },
          ].map((item) => (
            <div
              key={item.num}
              className={`flex items-center gap-1.5 ${
                step === item.num
                  ? 'text-teal-700'
                  : step > item.num
                  ? 'text-emerald-600'
                  : 'text-slate-400'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  step === item.num
                    ? 'bg-teal-700 text-white'
                    : step > item.num
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {item.num}
              </span>
              <span className="hidden sm:inline">{item.label}</span>
            </div>
          ))}
        </div>

        {/* STEP 1: Date */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Select Appointment Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  type="date"
                  min={getTodayDateString()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="pl-9"
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                Schedule: {doctor.availability}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
              {loadingSlots ? (
                <div className="flex items-center gap-2 text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
                  Checking available slots...
                </div>
              ) : slots.length > 0 ? (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>{slots.length} time slots available on {formatDateReadable(date)}</span>
                  <Badge variant="success">Available</Badge>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-amber-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{availabilityMessage || 'No slots available on this date'}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                disabled={loadingSlots || slots.length === 0}
                onClick={() => setStep(2)}
              >
                Choose Time Slot
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: Time Slot */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">
                Available Slots for {formatDateReadable(date)}
              </p>
              <div className="grid max-h-60 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                {slots.map((slot) => {
                  const active = selectedSlot?.startTime === slot.startTime;
                  return (
                    <button
                      key={slot.startTime}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition-all ${
                        active
                          ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:bg-teal-50'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      {formatTime12h(slot.startTime)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button disabled={!selectedSlot} onClick={() => setStep(3)}>
                Continue
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: Reason & Notes */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Reason for Visit <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="e.g. Annual checkup, persistent headache, follow-up"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Additional Notes (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="Share symptoms, current medications, or questions for the doctor..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              />
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button
                disabled={reason.trim().length < 3}
                onClick={() => setStep(4)}
              >
                Review Booking
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 4: Confirmation */}
        {step === 4 && selectedSlot && (
          <div className="space-y-4">
            <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-2.5 text-sm">
              <div className="flex items-center gap-2 font-semibold text-teal-900">
                <CheckCircle2 className="h-4 w-4 text-teal-700" />
                Confirm Your Appointment
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
                <span className="text-slate-500">Doctor:</span>
                <span className="font-medium text-slate-900">{doctor.name}</span>

                <span className="text-slate-500">Specialization:</span>
                <span className="font-medium text-slate-900">{doctor.specialization}</span>

                <span className="text-slate-500">Date:</span>
                <span className="font-medium text-slate-900">{formatDateReadable(date)}</span>

                <span className="text-slate-500">Time Slot:</span>
                <span className="font-medium text-slate-900">
                  {formatTime12h(selectedSlot.startTime)} – {formatTime12h(selectedSlot.endTime)}
                </span>

                <span className="text-slate-500">Consultation Fee:</span>
                <span className="font-medium text-slate-900">₹{doctor.consultationFee}</span>

                <span className="text-slate-500">Reason:</span>
                <span className="font-medium text-slate-900">{reason}</span>
              </div>
            </div>

            {!user && (
              <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                You will be redirected to log in before your booking is submitted.
              </p>
            )}

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(3)} disabled={submitting}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button onClick={handleConfirmBooking} disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Confirming...
                  </>
                ) : (
                  'Confirm Appointment'
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

