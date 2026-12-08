'use client';

import React from 'react';
import { Clock, MapPin, Award, IndianRupee, CalendarPlus, UserCheck } from 'lucide-react';
import { Doctor } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

interface DoctorCardProps {
  doctor: Doctor;
  onViewProfile: (doctor: Doctor) => void;
  onBook: (doctor: Doctor) => void;
}

export function DoctorCard({ doctor, onViewProfile, onBook }: DoctorCardProps) {
  return (
    <Card className="group flex flex-col justify-between overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md">
      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-teal-50 ring-1 ring-slate-200">
            {doctor.profileImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={doctor.profileImage}
                alt={doctor.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-lg font-bold text-teal-700">
                {doctor.name
                  .split(' ')
                  .slice(0, 2)
                  .map((n) => n[0])
                  .join('')}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="truncate text-base font-semibold text-slate-900">{doctor.name}</h3>
            </div>
            <Badge className="mt-1">{doctor.specialization}</Badge>
            <p className="mt-1.5 truncate text-xs text-slate-500">{doctor.qualification}</p>
          </div>
        </div>

        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-teal-700" />
              {doctor.experience} yrs experience
            </span>
            <span className="flex items-center gap-0.5 font-semibold text-slate-900">
              <IndianRupee className="h-3.5 w-3.5 text-teal-700" />
              {doctor.consultationFee}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-500">
            <Clock className="h-3.5 w-3.5 shrink-0 text-teal-700" />
            <span className="truncate">{doctor.availability}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-teal-700" />
            <span className="truncate">{doctor.clinicAddress}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => onViewProfile(doctor)}
        >
          <UserCheck className="h-3.5 w-3.5" />
          View Profile
        </Button>
        <Button size="sm" className="flex-1" onClick={() => onBook(doctor)}>
          <CalendarPlus className="h-3.5 w-3.5" />
          Book
        </Button>
      </div>
    </Card>
  );
}

