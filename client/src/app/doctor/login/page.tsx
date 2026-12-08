'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ShieldCheck, Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const schema = z.object({
  email: z.string().email('Enter a valid doctor email'),
  password: z.string().min(1, 'Password is required'),
});

type DoctorLoginForm = z.infer<typeof schema>;

export default function DoctorLoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DoctorLoginForm>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: DoctorLoginForm) => {
    setSubmitting(true);
    try {
      const user = await login(values.email, values.password, 'DOCTOR');
      toast.success(`Welcome, ${user.name}`);
      router.push('/doctor/dashboard');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Doctor authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-900 px-4 py-12">
      <div className="mb-8 flex items-center gap-2.5 text-white">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <span className="text-xl font-bold tracking-tight">MediCare</span>
          <span className="ml-2 rounded bg-teal-900/80 px-2 py-0.5 text-xs font-medium text-teal-200">
            Doctor Portal
          </span>
        </div>
      </div>

      <Card className="w-full max-w-md border-slate-800 bg-white shadow-2xl">
        <CardHeader>
          <CardTitle>Doctor & Admin Sign In</CardTitle>
          <CardDescription>
            Restricted clinical portal. Authorized doctor credentials required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Clinical Email
              </label>
              <Input type="email" placeholder="doctor@medicare.demo" {...register('email')} />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
              <Input type="password" placeholder="••••••••" {...register('password')} />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  Access Doctor Dashboard
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Looking for patient booking?{' '}
            <Link href="/login" className="font-semibold text-teal-700 hover:underline">
              Patient Sign In
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

