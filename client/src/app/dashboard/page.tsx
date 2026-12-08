'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, Clock, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { PatientShell } from '@/components/PatientShell';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { Appointment } from '@/types';
import { formatDateReadable, formatTime12h, getTodayDateString } from '@/lib/utils';
import { StatusBadge } from '@/components/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function PatientDashboardPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ appointments: Appointment[] }>('/appointments/my?limit=50')
      .then((data) => setAppointments(data.appointments))
      .catch(() => setAppointments([]))
      .finally(() => setLoading(false));
  }, []);

  const today = getTodayDateString();
  const upcoming = appointments.filter(
    (a) => a.appointmentDate >= today && (a.status === 'PENDING' || a.status === 'CONFIRMED')
  );
  const pending = appointments.filter((a) => a.status === 'PENDING');
  const completed = appointments.filter((a) => a.status === 'COMPLETED');
  const cancelled = appointments.filter(
    (a) => a.status === 'CANCELLED' || a.status === 'REJECTED'
  );

  return (
    <PatientShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-teal-200/70 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome back, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Phone: {user?.phone} • Email: {user?.email}
            </p>
          </div>
          <Button asChild>
            <Link href="/dashboard/find-doctors">
              Book New Appointment
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Upcoming',
              value: upcoming.length,
              icon: CalendarCheck,
              color: 'text-teal-700 bg-teal-50',
            },
            {
              label: 'Pending Approval',
              value: pending.length,
              icon: Clock,
              color: 'text-amber-700 bg-amber-50',
            },
            {
              label: 'Completed Visits',
              value: completed.length,
              icon: CheckCircle2,
              color: 'text-emerald-700 bg-emerald-50',
            },
            {
              label: 'Cancelled / Rejected',
              value: cancelled.length,
              icon: XCircle,
              color: 'text-red-700 bg-red-50',
            },
          ].map((stat) => (
            <Card key={stat.label}>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{stat.value}</p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${stat.color}`}>
                  <stat.icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Upcoming Appointments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Upcoming Appointments</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/appointments">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : upcoming.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center">
                <p className="text-sm font-medium text-slate-800">No upcoming appointments</p>
                <p className="mt-1 text-xs text-slate-500">
                  Browse specialists and book your next consultation.
                </p>
                <Button size="sm" className="mt-4" asChild>
                  <Link href="/dashboard/find-doctors">Find a Doctor</Link>
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcoming.slice(0, 5).map((appt) => {
                  const doc = typeof appt.doctorId === 'object' ? appt.doctorId : null;
                  return (
                    <div
                      key={appt._id}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {doc?.userId?.name || 'Specialist'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {doc?.specialization} • {appt.reason}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right text-xs">
                          <p className="font-medium text-slate-800">
                            {formatDateReadable(appt.appointmentDate)}
                          </p>
                          <p className="text-slate-500">
                            {formatTime12h(appt.startTime)} – {formatTime12h(appt.endTime)}
                          </p>
                        </div>
                        <StatusBadge status={appt.status} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PatientShell>
  );
}

