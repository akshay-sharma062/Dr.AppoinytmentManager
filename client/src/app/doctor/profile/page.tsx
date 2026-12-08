'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';
import { DoctorShell } from '@/components/DoctorShell';
import { apiFetch, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface DoctorProfileResponse {
  doctor: {
    specialization: string;
    qualification: string;
    experience: number;
    consultationFee: number;
    description: string;
    clinicAddress: string;
    availability: string;
    userId: {
      name: string;
      email: string;
      phone: string;
    };
  };
}

export default function DoctorProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [qualification, setQualification] = useState('');
  const [experience, setExperience] = useState(0);
  const [consultationFee, setConsultationFee] = useState(0);
  const [clinicAddress, setClinicAddress] = useState('');
  const [availability, setAvailability] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    apiFetch<DoctorProfileResponse>('/doctor/profile')
      .then(({ doctor }) => {
        setName(doctor.userId.name);
        setEmail(doctor.userId.email);
        setPhone(doctor.userId.phone);
        setSpecialization(doctor.specialization);
        setQualification(doctor.qualification);
        setExperience(doctor.experience);
        setConsultationFee(doctor.consultationFee);
        setClinicAddress(doctor.clinicAddress);
        setAvailability(doctor.availability);
        setDescription(doctor.description);
      })
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/doctor/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          phone,
          specialization,
          qualification,
          experience: Number(experience),
          consultationFee: Number(consultationFee),
          clinicAddress,
          availability,
          description,
        }),
      });
      toast.success('Doctor profile updated');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DoctorShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Doctor Profile</h1>
          <p className="text-sm text-slate-500">
            Update your public clinical details visible to patients.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Professional Information</CardTitle>
            <CardDescription>Keep your consultation fees and clinic address accurate.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72 w-full" />
            ) : (
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Name</label>
                    <Input value={name} onChange={(e) => setName(e.target.value)} required />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
                    <Input value={email} disabled className="bg-slate-50" />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Phone</label>
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} required />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Specialization
                    </label>
                    <Input
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Qualification
                    </label>
                    <Input
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Experience (yrs)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={experience}
                      onChange={(e) => setExperience(Number(e.target.value))}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Fee (₹)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(Number(e.target.value))}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Clinic Address
                  </label>
                  <Input
                    value={clinicAddress}
                    onChange={(e) => setClinicAddress(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Availability Summary
                  </label>
                  <Input
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Bio / Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Profile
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

