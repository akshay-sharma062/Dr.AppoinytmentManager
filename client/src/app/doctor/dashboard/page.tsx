'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { DoctorShell } from '@/components/DoctorShell';
import { apiFetch } from '@/lib/api';
import { DoctorAnalytics } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function DoctorDashboardPage() {
  const [analytics, setAnalytics] = useState<DoctorAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<DoctorAnalytics>('/doctor/analytics')
      .then(setAnalytics)
      .catch(() => setAnalytics(null))
      .finally(() => setLoading(false));
  }, []);

  const summary = analytics?.summary || {
    total: 0,
    today: 0,
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    rejected: 0,
  };

  const kpis = [
    { label: 'Total Appointments', value: summary.total, icon: Activity, color: 'text-slate-700 bg-slate-100' },
    { label: "Today's Appointments", value: summary.today, icon: Calendar, color: 'text-teal-700 bg-teal-50' },
    { label: 'Pending', value: summary.pending, icon: Clock, color: 'text-amber-700 bg-amber-50' },
    { label: 'Confirmed', value: summary.confirmed, icon: CalendarCheck, color: 'text-teal-700 bg-teal-50' },
    { label: 'Completed', value: summary.completed, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Cancelled', value: summary.cancelled, icon: XCircle, color: 'text-red-700 bg-red-50' },
  ];

  const nonZeroDistribution = (analytics?.statusDistribution || []).filter((d) => d.value > 0);

  return (
    <DoctorShell>
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clinical Dashboard</h1>
          <p className="text-sm text-slate-500">
            Real-time overview of your assigned appointments and consultation trends.
          </p>
        </div>

        {/* KPI Grid */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {kpis.map((item) => (
              <Card key={item.label}>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">{item.value}</p>
                  </div>
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.color}`}>
                    <item.icon className="h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Charts */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Weekly Appointment Trends</CardTitle>
              <CardDescription>Total vs. completed appointments over the last 7 days</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              {loading ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.weeklyTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="total" name="Total" fill="#0f766e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#16a34a" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Monthly Appointment Volume</CardTitle>
              <CardDescription>6-month appointment growth and completion trajectory</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              {loading ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics?.monthlyTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Total"
                      stroke="#0f766e"
                      strokeWidth={2.5}
                    />
                    <Line
                      type="monotone"
                      dataKey="completed"
                      name="Completed"
                      stroke="#16a34a"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Appointment Status Distribution</CardTitle>
              <CardDescription>Breakdown of all assigned appointments by status</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="h-64 w-full sm:w-1/2">
                {loading ? (
                  <Skeleton className="h-full w-full" />
                ) : nonZeroDistribution.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    No appointment data yet
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={nonZeroDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {nonZeroDistribution.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="grid w-full grid-cols-2 gap-3 sm:w-1/2">
                {(analytics?.statusDistribution || []).map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-slate-700">{item.name}</span>
                    </div>
                    <span className="font-semibold text-slate-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DoctorShell>
  );
}

