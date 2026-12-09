'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  User as UserIcon,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { formatDateReadable, formatTime12h } from '@/lib/utils';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING';

interface PaymentSummary {
  appointmentId: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  reason: string;
  status: string;
  paymentStatus: 'UNPAID' | 'PAID';
  paymentAmount: number;
  paymentMethod: PaymentMethod | null;
  paymentId: string | null;
  paidAt: string | null;
  patientName: string;
  patientEmail: string;
  doctorName: string;
  doctorSpecialization: string;
  doctorImage: string;
  clinicAddress: string;
}

export default function PaymentPage() {
  const params = useParams<{ id: string }>();
  const appointmentId = params?.id;

  const [payment, setPayment] = useState<PaymentSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('');
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!appointmentId) return;
    let cancelled = false;

    async function loadPayment() {
      setLoading(true);
      setError('');
      try {
        const res = await apiFetch<{ payment: PaymentSummary }>(
          `/appointments/payment/${appointmentId}`
        );
        if (!cancelled) {
          setPayment(res.payment);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load payment details');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPayment();
    return () => {
      cancelled = true;
    };
  }, [appointmentId]);

  const handlePayNow = async () => {
    if (!appointmentId || !payment) return;

    setPaying(true);
    try {
      const res = await apiFetch<{
        paymentStatus: 'PAID';
        paymentMethod: PaymentMethod;
        paymentId: string;
        paymentAmount: number;
        paidAt: string;
      }>(`/appointments/payment/${appointmentId}/pay`, {
        method: 'POST',
        body: JSON.stringify({ paymentMethod: method }),
      });

      setPayment((prev) =>
        prev
          ? {
              ...prev,
              paymentStatus: res.paymentStatus,
              paymentMethod: res.paymentMethod,
              paymentId: res.paymentId,
              paidAt: res.paidAt,
            }
          : prev
      );
      toast.success('Payment successful! Your appointment is confirmed.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Payment failed. Please try again.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 shadow-sm">
            <Loader2 className="h-8 w-8 animate-spin text-teal-700" />
            <p className="mt-3 text-sm text-slate-600">Loading checkout details...</p>
          </div>
        ) : error || !payment ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-slate-900">Appointment Not Found</h1>
            <p className="mt-2 text-sm text-slate-600">
              {error || 'We could not find this appointment for payment.'}
            </p>
            <div className="mt-6">
              <Link href="/">
                <Button>Back to Home</Button>
              </Link>
            </div>
          </div>
        ) : payment.paymentStatus === 'PAID' ? (
          <div className="rounded-2xl border border-teal-200 bg-white p-8 shadow-sm">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <Badge variant="success" className="mt-4">
                Payment Successful
              </Badge>
              <h1 className="mt-3 text-2xl font-bold text-slate-900">
                Appointment Reserved &amp; Paid
              </h1>
              <p className="mt-1.5 max-w-md text-sm text-slate-600">
                Thank you, {payment.patientName}. Your consultation fee of ₹{payment.paymentAmount}{' '}
                has been received.
              </p>
            </div>

            <div className="mt-8 grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-slate-500">Transaction ID</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                  {payment.paymentId}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Payment Method</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {payment.paymentMethod}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Doctor</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {payment.doctorName} ({payment.doctorSpecialization})
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Date &amp; Time</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {formatDateReadable(payment.appointmentDate)} •{' '}
                  {formatTime12h(payment.startTime)}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-slate-500">Clinic Address</p>
                <p className="mt-0.5 text-sm text-slate-700">{payment.clinicAddress}</p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/">
                <Button variant="outline">Back to Home</Button>
              </Link>
              <Link href="/#doctors">
                <Button>Book Another Appointment</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Payment Options */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">Complete Payment</h1>
                  <p className="text-xs text-slate-500">
                    Pay securely to confirm your consultation slot
                  </p>
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
                  <Lock className="h-3.5 w-3.5" />
                  Secure Checkout
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <p className="text-sm font-semibold text-slate-800">Select Payment Method</p>

                <button
                  type="button"
                  onClick={() => setMethod('UPI')}
                  className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition ${
                    method === 'UPI'
                      ? 'border-teal-700 bg-teal-50/50 ring-1 ring-teal-700'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Smartphone className="h-5 w-5 text-teal-700" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">UPI / QR Code</p>
                      <p className="text-xs text-slate-500">Google Pay, PhonePe, Paytm, BHIM</p>
                    </div>
                  </div>
                  <Badge variant={method === 'UPI' ? 'default' : 'outline'}>Instant</Badge>
                </button>

                {method === 'UPI' && (
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      UPI ID (Optional for demo)
                    </label>
                    <Input
                      placeholder="name@okicici"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setMethod('CARD')}
                  className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition ${
                    method === 'CARD'
                      ? 'border-teal-700 bg-teal-50/50 ring-1 ring-teal-700'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CreditCard className="h-5 w-5 text-teal-700" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Credit / Debit Card
                      </p>
                      <p className="text-xs text-slate-500">Visa, Mastercard, RuPay</p>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMethod('NETBANKING')}
                  className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition ${
                    method === 'NETBANKING'
                      ? 'border-teal-700 bg-teal-50/50 ring-1 ring-teal-700'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Landmark className="h-5 w-5 text-teal-700" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Net Banking</p>
                      <p className="text-xs text-slate-500">HDFC, ICICI, SBI, Axis &amp; more</p>
                    </div>
                  </div>
                </button>
              </div>

              <div className="mt-6">
                <Button
                  size="lg"
                  className="w-full"
                  onClick={handlePayNow}
                  disabled={paying}
                >
                  {paying ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing Payment...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Pay ₹{payment.paymentAmount} Now
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Appointment Summary */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <h2 className="text-base font-bold text-slate-900">Appointment Summary</h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  <div>
                    <p className="font-semibold text-slate-900">{payment.doctorName}</p>
                    <p className="text-xs text-slate-500">{payment.doctorSpecialization}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <UserIcon className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  <div>
                    <p className="font-medium text-slate-900">{payment.patientName}</p>
                    {payment.patientEmail && (
                      <p className="text-xs text-slate-500">{payment.patientEmail}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 shrink-0 text-teal-700" />
                  <span className="text-slate-700">
                    {formatDateReadable(payment.appointmentDate)}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-teal-700" />
                  <span className="text-slate-700">
                    {formatTime12h(payment.startTime)} – {formatTime12h(payment.endTime)}
                  </span>
                </div>

                <div className="flex items-start gap-2.5">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  <span className="text-xs text-slate-600">{payment.clinicAddress}</span>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Consultation Fee</span>
                  <span>₹{payment.paymentAmount}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-base font-bold text-slate-900">
                  <span>Total Payable</span>
                  <span className="text-teal-700">₹{payment.paymentAmount}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

