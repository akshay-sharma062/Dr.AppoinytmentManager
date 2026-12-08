'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Search,
  Eye,
  Check,
  X,
  CheckCheck,
  Ban,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { DoctorShell } from '@/components/DoctorShell';
import { apiFetch, ApiError } from '@/lib/api';
import { Appointment, AppointmentStatus } from '@/types';
import { formatDateReadable, formatTime12h } from '@/lib/utils';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function DoctorAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [date, setDate] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [detailAppt, setDetailAppt] = useState<Appointment | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        sortBy: 'appointmentDate',
        sortOrder,
      });
      if (search.trim()) params.set('search', search.trim());
      if (status !== 'ALL') params.set('status', status);
      if (date) params.set('date', date);

      const data = await apiFetch<{
        appointments: Appointment[];
        pagination: { totalPages: number };
      }>(`/doctor/appointments?${params.toString()}`);

      setAppointments(data.appointments);
      setTotalPages(data.pagination.totalPages);
    } catch {
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }, [page, sortOrder, search, status, date]);

  useEffect(() => {
    const t = setTimeout(loadAppointments, 200);
    return () => clearTimeout(t);
  }, [loadAppointments]);

  const handleStatusChange = async (
    id: string,
    nextStatus: 'CONFIRMED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED'
  ) => {
    setUpdatingId(id);
    try {
      await apiFetch(`/doctor/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(`Appointment marked as ${nextStatus.toLowerCase()}`);
      loadAppointments();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Status update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <DoctorShell>
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Appointments</h1>
          <p className="text-sm text-slate-500">
            Review, confirm, complete, or reject appointments assigned to your schedule.
          </p>
        </div>

        {/* Filters */}
        <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search patient or reason..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              className="pl-9"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <Input
            type="date"
            value={date}
            onChange={(e) => {
              setPage(1);
              setDate(e.target.value);
            }}
          />

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
            >
              <ArrowUpDown className="h-4 w-4" />
              Date ({sortOrder === 'desc' ? 'Newest' : 'Oldest'})
            </Button>
            {(search || status !== 'ALL' || date) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatus('ALL');
                  setDate('');
                  setPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Table */}
        <Card className="overflow-hidden">
          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : appointments.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-base font-medium text-slate-900">No appointments found</p>
              <p className="mt-1 text-sm text-slate-500">
                Try adjusting your search or date/status filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Date & Time</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map((appt) => {
                    const patient = typeof appt.patientId === 'object' ? appt.patientId : null;
                    const busy = updatingId === appt._id;

                    return (
                      <tr key={appt._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-slate-900">{patient?.name || 'Patient'}</p>
                          <p className="text-xs text-slate-500">
                            {patient?.phone} • {patient?.email}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className="font-medium text-slate-800">
                            {formatDateReadable(appt.appointmentDate)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatTime12h(appt.startTime)} – {formatTime12h(appt.endTime)}
                          </p>
                        </td>
                        <td className="max-w-xs truncate px-4 py-3.5 text-slate-600">
                          {appt.reason}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={appt.status as AppointmentStatus} />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="icon"
                              title="View details"
                              onClick={() => setDetailAppt(appt)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>

                            {appt.status === 'PENDING' && (
                              <>
                                <Button
                                  size="icon"
                                  title="Confirm"
                                  disabled={busy}
                                  onClick={() => handleStatusChange(appt._id, 'CONFIRMED')}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="icon"
                                  title="Reject"
                                  disabled={busy}
                                  onClick={() => handleStatusChange(appt._id, 'REJECTED')}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            )}

                            {appt.status === 'CONFIRMED' && (
                              <>
                                <Button
                                  size="icon"
                                  title="Mark Completed"
                                  disabled={busy}
                                  onClick={() => handleStatusChange(appt._id, 'COMPLETED')}
                                >
                                  <CheckCheck className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="icon"
                                  title="Cancel"
                                  disabled={busy}
                                  onClick={() => handleStatusChange(appt._id, 'CANCELLED')}
                                >
                                  <Ban className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Details Modal */}
      <Dialog open={!!detailAppt} onOpenChange={(o) => !o && setDetailAppt(null)}>
        <DialogContent>
          {detailAppt && (
            <>
              <DialogHeader>
                <DialogTitle>Appointment Details</DialogTitle>
                <DialogDescription>
                  Booked on {new Date(detailAppt.createdAt).toLocaleDateString()}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Patient</span>
                  <span className="font-medium">
                    {typeof detailAppt.patientId === 'object' ? detailAppt.patientId.name : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Contact</span>
                  <span>
                    {typeof detailAppt.patientId === 'object' ? detailAppt.patientId.phone : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Schedule</span>
                  <span>
                    {formatDateReadable(detailAppt.appointmentDate)} •{' '}
                    {formatTime12h(detailAppt.startTime)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <StatusBadge status={detailAppt.status} />
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">Reason for Visit</p>
                  <p className="mt-1 text-slate-800">{detailAppt.reason}</p>
                  {detailAppt.notes && (
                    <>
                      <p className="mt-2 text-xs font-medium text-slate-500">Patient Notes</p>
                      <p className="mt-1 text-slate-700">{detailAppt.notes}</p>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </DoctorShell>
  );
}

