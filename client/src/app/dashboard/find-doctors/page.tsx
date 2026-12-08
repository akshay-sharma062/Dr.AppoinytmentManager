'use client';

import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { PatientShell } from '@/components/PatientShell';
import { Doctor } from '@/types';
import { apiFetch } from '@/lib/api';
import { DoctorCard } from '@/components/DoctorCard';
import { BookingWizardModal } from '@/components/BookingWizardModal';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function PatientFindDoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('ALL');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (specialization !== 'ALL') params.set('specialization', specialization);
        const data = await apiFetch<{ doctors: Doctor[]; specializations: string[] }>(
          `/doctors?${params.toString()}`
        );
        if (!cancelled) {
          setDoctors(data.doctors);
          setSpecializations(data.specializations);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    const t = setTimeout(load, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [search, specialization]);

  return (
    <PatientShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Find Doctors</h1>
          <p className="text-sm text-slate-500">
            Search verified specialists and book your consultation slot.
          </p>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by doctor name or specialization..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <select
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="ALL">All Specializations</option>
            {specializations.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-64 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {doctors.map((doc) => (
              <DoctorCard
                key={doc.id}
                doctor={doc}
                onViewProfile={(d) => {
                  setSelectedDoctor(d);
                  setProfileOpen(true);
                }}
                onBook={(d) => {
                  setSelectedDoctor(d);
                  setBookingOpen(true);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent>
          {selectedDoctor && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedDoctor.name}</DialogTitle>
                <DialogDescription>
                  {selectedDoctor.specialization} • {selectedDoctor.qualification}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm text-slate-600">
                <p>{selectedDoctor.description}</p>
                <p>
                  <strong>Clinic:</strong> {selectedDoctor.clinicAddress}
                </p>
                <p>
                  <strong>Fee:</strong> ₹{selectedDoctor.consultationFee}
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={() => setProfileOpen(false)}>
                    Close
                  </Button>
                  <Button
                    onClick={() => {
                      setProfileOpen(false);
                      setBookingOpen(true);
                    }}
                  >
                    Book Appointment
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <BookingWizardModal
        doctor={selectedDoctor}
        open={bookingOpen}
        onOpenChange={setBookingOpen}
      />
    </PatientShell>
  );
}

