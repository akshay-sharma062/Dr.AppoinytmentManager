'use client';

import React, { useEffect, useState } from 'react';
import { Search, Phone, Mail, Calendar } from 'lucide-react';
import { DoctorShell } from '@/components/DoctorShell';
import { apiFetch } from '@/lib/api';
import { AppointmentStatus } from '@/types';
import { formatDateReadable, formatTime12h } from '@/lib/utils';
import { StatusBadge } from '@/components/StatusBadge';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface PatientSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalAppointments: number;
  lastVisitDate: string;
  appointments: Array<{
    id: string;
    appointmentDate: string;
    startTime: string;
    endTime: string;
    reason: string;
    status: AppointmentStatus;
  }>;
}

export default function DoctorPatientsPage() {
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<PatientSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
        const data = await apiFetch<{ patients: PatientSummary[] }>(`/doctor/patients${qs}`);
        if (!cancelled) setPatients(data.patients);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    const t = setTimeout(load, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [search]);

  return (
    <DoctorShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Patients</h1>
          <p className="text-sm text-slate-500">
            Patients with appointments assigned to your practice.
          </p>
        </div>

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search patient name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-44 w-full rounded-xl" />
            ))}
          </div>
        ) : patients.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-base font-medium text-slate-900">No patients found</p>
              <p className="mt-1 text-sm text-slate-500">
                Patients who book appointments with you will appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {patients.map((p) => (
              <Card key={p.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-900">{p.name}</h3>
                      <p className="text-xs text-slate-500">
                        {p.totalAppointments} appointment{p.totalAppointments === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-teal-700" />
                      <span>{p.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-teal-700" />
                      <span className="truncate">{p.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-teal-700" />
                      <span>Latest: {formatDateReadable(p.lastVisitDate)}</span>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setSelected(p)}
                  >
                    View Appointment History
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.name}</DialogTitle>
                <DialogDescription>
                  {selected.phone} • {selected.email}
                </DialogDescription>
              </DialogHeader>
              <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                {selected.appointments.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {formatDateReadable(a.appointmentDate)} • {formatTime12h(a.startTime)}
                      </p>
                      <p className="mt-0.5 text-slate-600">{a.reason}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </DoctorShell>
  );
}

