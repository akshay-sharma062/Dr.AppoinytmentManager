'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Search,
  ShieldCheck,
  CalendarClock,
  UserCheck,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Star,
  MapPin,
  Award,
  IndianRupee,
} from 'lucide-react';
import { Doctor } from '@/types';
import { apiFetch } from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { DoctorCard } from '@/components/DoctorCard';
import { BookingWizardModal } from '@/components/BookingWizardModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

const TESTIMONIALS = [
  {
    name: 'Meera Krishnan',
    role: 'Cardiology Patient',
    quote:
      'Booking my follow-up took less than a minute. Seeing real-time slot availability saved me multiple phone calls to the clinic.',
  },
  {
    name: 'Siddharth Rao',
    role: 'Dermatology Patient',
    quote:
      'Clean, transparent, and reliable. I received instant status updates when Dr. Mehta confirmed my morning slot.',
  },
  {
    name: 'Kavita Iyer',
    role: 'Parent • Pediatrics',
    quote:
      'Having all our pediatric visits and appointment history organized in one dashboard gives our family complete peace of mind.',
  },
];

export default function HomePage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('ALL');
  const [minExperience, setMinExperience] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [availableToday, setAvailableToday] = useState(false);

  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function fetchDoctors() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (specialization !== 'ALL') params.set('specialization', specialization);
        if (minExperience) params.set('minExperience', minExperience);
        if (maxFee) params.set('maxFee', maxFee);
        if (availableToday) params.set('availableToday', 'true');

        const data = await apiFetch<{
          doctors: Doctor[];
          specializations: string[];
        }>(`/doctors?${params.toString()}`);

        if (!cancelled) {
          setDoctors(data.doctors);
          setSpecializations(data.specializations);
        }
      } catch {
        if (!cancelled) setDoctors([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const timer = setTimeout(fetchDoctors, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, specialization, minExperience, maxFee, availableToday]);

  const handleBook = (doc: Doctor) => {
    setSelectedDoctor(doc);
    setBookingOpen(true);
  };

  const handleViewProfile = (doc: Doctor) => {
    setSelectedDoctor(doc);
    setProfileOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800">
                <Sparkles className="h-3.5 w-3.5" />
                Trusted Digital Healthcare Scheduling
              </div>

              <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.12]">
                Your Health, <span className="text-teal-700">Our Priority</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Connect with verified medical specialists, inspect real-time clinic availability,
                and book appointments in seconds with zero phone queues.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button size="lg" asChild>
                  <Link href="#find-doctors">
                    <Search className="h-4 w-4" />
                    Search Doctors
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/register">Create Patient Account</Link>
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-6 border-t border-slate-100 pt-6">
                <div>
                  <p className="text-2xl font-bold text-slate-900">100%</p>
                  <p className="text-xs text-slate-500">Verified Specialists</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">Real-Time</p>
                  <p className="text-xs text-slate-500">Slot Availability</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">Zero</p>
                  <p className="text-xs text-slate-500">Double Bookings</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="relative"
            >
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-teal-50/60 shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1000&q=80"
                  alt="Doctor reviewing patient care plan"
                  className="h-[380px] w-full object-cover sm:h-[430px]"
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* SEARCH & FEATURED DOCTORS */}
        <section id="find-doctors" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Find Your Specialist
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Filter by specialization, experience, consultation fee, and live availability.
              </p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="mb-8 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search doctor name, specialty, or clinic..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <select
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              aria-label="Filter by specialization"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="ALL">All Specializations</option>
              {specializations.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>

            <select
              value={minExperience}
              onChange={(e) => setMinExperience(e.target.value)}
              aria-label="Filter by experience"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">Any Experience</option>
              <option value="5">5+ Years</option>
              <option value="10">10+ Years</option>
              <option value="12">12+ Years</option>
            </select>

            <div className="flex items-center gap-2">
              <select
                value={maxFee}
                onChange={(e) => setMaxFee(e.target.value)}
                aria-label="Filter by max consultation fee"
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">Any Fee</option>
                <option value="800">Up to ₹800</option>
                <option value="1000">Up to ₹1000</option>
                <option value="1500">Up to ₹1500</option>
              </select>
            </div>

            <div className="flex items-center justify-between sm:col-span-2 lg:col-span-5 border-t border-slate-100 pt-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={availableToday}
                  onChange={(e) => setAvailableToday(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                Available Today Only
              </label>

              {(search || specialization !== 'ALL' || minExperience || maxFee || availableToday) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSpecialization('ALL');
                    setMinExperience('');
                    setMaxFee('');
                    setAvailableToday(false);
                  }}
                  className="text-xs font-medium text-teal-700 hover:underline"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Doctors Grid */}
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-64 w-full rounded-xl" />
              ))}
            </div>
          ) : doctors.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-medium text-slate-900">No doctors match your filters</p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing your search or broadening the specialization and fee filters.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => (
                <DoctorCard
                  key={doctor.id}
                  doctor={doctor}
                  onViewProfile={handleViewProfile}
                  onBook={handleBook}
                />
              ))}
            </div>
          )}
        </section>

        {/* WHY CHOOSE US */}
        <section id="about" className="border-y border-slate-200/80 bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Why Choose MediCare
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Engineered for clinical accuracy, patient privacy, and effortless scheduling.
              </p>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: CalendarClock,
                  title: 'Easy Booking',
                  desc: '4-step booking wizard with live slot availability and instant confirmation tracking.',
                },
                {
                  icon: UserCheck,
                  title: 'Verified Doctors',
                  desc: 'Every specialist is provisioned and verified with transparent credentials and fees.',
                },
                {
                  icon: Sparkles,
                  title: 'Flexible Scheduling',
                  desc: 'Dynamic working hours, break windows, and instant slot release on cancellations.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Secure Patient Info',
                  desc: 'Strict role-based isolation and HttpOnly cookie authentication protect your records.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-6 transition-colors hover:border-teal-200 hover:bg-teal-50/30"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100 text-teal-800">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TESTIMONIALS CAROUSEL */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Patient Experiences
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Hear from patients using MediCare for their routine and specialist care.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label="Previous testimonial"
                onClick={() =>
                  setTestimonialIdx((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Next testimonial"
                onClick={() => setTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t, idx) => (
              <div
                key={t.name}
                className={`rounded-xl border p-6 transition-all ${
                  idx === testimonialIdx
                    ? 'border-teal-500 bg-white shadow-md'
                    : 'border-slate-200 bg-white/70 opacity-85'
                }`}
              >
                <div className="mb-3 flex gap-1 text-amber-500">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-slate-700">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />

      {/* Doctor Profile Modal */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="max-w-lg">
          {selectedDoctor && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedDoctor.name}</DialogTitle>
                <DialogDescription>{selectedDoctor.qualification}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{selectedDoctor.specialization}</Badge>
                  <Badge variant="outline">
                    <Award className="mr-1 h-3 w-3" />
                    {selectedDoctor.experience} years exp.
                  </Badge>
                  <Badge variant="success">
                    <IndianRupee className="mr-0.5 h-3 w-3" />
                    {selectedDoctor.consultationFee}
                  </Badge>
                </div>

                <p className="leading-relaxed text-slate-600">{selectedDoctor.description}</p>

                <div className="space-y-2 rounded-lg bg-slate-50 p-3.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-teal-700" />
                    <span>{selectedDoctor.clinicAddress}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-teal-700" />
                    <span>{selectedDoctor.availability}</span>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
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

      {/* Booking Wizard Modal */}
      <BookingWizardModal
        doctor={selectedDoctor}
        open={bookingOpen}
        onOpenChange={setBookingOpen}
      />
    </div>
  );
}

