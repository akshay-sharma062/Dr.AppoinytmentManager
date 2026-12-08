'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Stethoscope, Loader2, MailCheck } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export default function ForgotPasswordPage() {
  const [submitting, setSubmitting] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string }>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: { email: string }) => {
    setSubmitting(true);
    try {
      const res = await apiFetch<{ devResetToken?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      toast.success('If that email exists, a reset token has been generated.');
      if (res?.devResetToken) {
        setDevToken(res.devResetToken);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
          <Stethoscope className="h-5 w-5" />
        </div>
        <span className="text-xl font-bold text-slate-900">
          Medi<span className="text-teal-700">Care</span>
        </span>
      </Link>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Forgot Password</CardTitle>
          <CardDescription>
            Enter your account email to request a password reset token.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
              <Input type="email" placeholder="you@example.com" {...register('email')} />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <MailCheck className="h-4 w-4" />
                  Request Reset Token
                </>
              )}
            </Button>
          </form>

          {devToken && (
            <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
              <p className="font-semibold">Development Reset Token:</p>
              <code className="mt-1 block break-all rounded bg-white p-1.5 font-mono text-[11px]">
                {devToken}
              </code>
              <Link
                href={`/reset-password?token=${devToken}`}
                className="mt-2 inline-block font-semibold text-teal-700 underline"
              >
                Continue to Reset Password →
              </Link>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-slate-500">
            <Link href="/login" className="font-semibold text-teal-700 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

