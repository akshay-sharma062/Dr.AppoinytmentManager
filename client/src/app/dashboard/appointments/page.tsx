'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Calendar, Clock, Eye, XCircle, Loader2 } from 'lucide-react';
import { PatientShell } from '@/components/PatientShell';
import { apiFetch, ApiError } from '@/lib/api';
import { Appointment, AppointmentStatus } from '@/types';
import { formatDateReadable, formatTime12h } from '@/lib/utils';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const STATUS_FILTERS: Array<'ALL' | AppointmentStatus> = [
  'ALL',
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
];

export default function PatientAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | AppointmentStatus>('ALL');

  const [detailAppt, setDetailAppt] = useState<Appointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter !== 'ALL' ? `?status=${statusFilter}&limit=50` : '?limit=50';
      const data = await apiFetch<{ appointments: Appointment[] }>(`/appointments/my${qs}`);
      setAppointments(data.appointments);
    } catch {
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiFetch(`/appointments/${cancelTarget._id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({
          cancellationReason: cancelReason.trim() || 'Cancelled by patient',
        }),
      });
      toast.success('Appointment cancelled and slot released');
      setCancelTarget(null);
      setCancelReason('');
      loadAppointments();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to cancel appointment');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <PatientShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Appointments</h1>
            <p className="text-sm text-slate-500">
              Track status updates, view visit details, or cancel eligible bookings.
            </p>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === s
                  ? 'bg-teal-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-base font-medium text-slate-900">No appointments found</p>
              <p className="mt-1 text-sm text-slate-500">
                No appointments match the selected filter.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {appointments.map((appt) => {
              const doc = typeof appt.doctorId === 'object' ? appt.doctorId : null;
              const canCancel = appt.status === 'PENDING' || appt.status === 'CONFIRMED';

              return (
                <Card key={appt._id}>
                  <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <h3 className="font-semibold text-slate-900">
                          {doc?.userId?.name || 'Doctor'}
                        </h3>
                        <StatusBadge status={appt.status} />
                      </div>
                      <p className="text-xs text-slate-500">
                        {doc?.specialization} • {doc?.clinicAddress}
                      </p>
                      <p className="text-sm text-slate-700">Reason: {appt.reason}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="mr-2 space-y-0.5 text-xs text-slate-600 sm:text-right">
                        <div className="flex items-center gap-1 sm:justify-end">
                          <Calendar className="h-3.5 w-3.5 text-teal-700" />
                          <span>{formatDateReadable(appt.appointmentDate)}</span>
                        </div>
                        <div className="flex items-center gap-1 sm:justify-end">
                          <Clock className="h-3.5 w-3.5 text-teal-700" />
                          <span>
                            {formatTime12h(appt.startTime)} – {formatTime12h(appt.endTime)}
                          </span>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDetailAppt(appt)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Button>

                      {canCancel && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setCancelTarget(appt)}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Details Modal */}
      <Dialog open={!!detailAppt} onOpenChange={(o) => !o && setDetailAppt(null)}>
        <DialogContent>
          {detailAppt && (
            <>
              <DialogHeader>
                <DialogTitle>Appointment Details</DialogTitle>
                <DialogDescription>
                  Booking ID: {detailAppt._id}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <StatusBadge status={detailAppt.status} />
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Doctor</span>
                  <span className="font-medium">
                    {typeof detailAppt.doctorId === 'object'
                      ? detailAppt.doctorId.userId?.name
                      : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date & Time</span>
                  <span className="font-medium">
                    {formatDateReadable(detailAppt.appointmentDate)} at{' '}
                    {formatTime12h(detailAppt.startTime)}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">Reason</p>
                  <p className="mt-1 text-slate-800">{detailAppt.reason}</p>
                  {detailAppt.notes && (
                    <>
                      <p className="mt-2 text-xs font-medium text-slate-500">Notes</p>
                      <p className="mt-1 text-slate-700">{detailAppt.notes}</p>
                    </>
                  )}
                  {detailAppt.cancellationReason && (
                    <>
                      <p className="mt-2 text-xs font-medium text-red-600">
                        Cancellation / Rejection Note
                      </p>
                      <p className="mt-1 text-red-700">{detailAppt.cancellationReason}</p>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Cancel Confirmation Modal */}
      <Dialog open={!!cancelTarget} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Appointment</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this appointment? The time slot will be released.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Reason (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Reason for cancellation..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={cancelling}>
                Keep Appointment
              </Button>
              <Button variant="destructive" onClick={handleCancel} disabled={cancelling}>
                {cancelling ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  'Yes, Cancel Appointment'
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PatientShell>
  );
}

