import Link from 'next/link';
import { Stethoscope, Phone, Mail, MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer id="contact" className="border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
                <Stethoscope className="h-4 w-4" />
              </div>
              <span className="text-lg font-bold text-slate-900">
                Medi<span className="text-teal-700">Care</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-500">
              Trusted clinical appointment scheduling for patients and specialists. Built with
              privacy-first healthcare workflows.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-slate-900">Quick Navigation</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="hover:text-teal-700">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#find-doctors" className="hover:text-teal-700">
                  Find Doctors
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-teal-700">
                  Why Choose Us
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-teal-700">
                  Patient Login
                </Link>
              </li>
              <li>
                <Link href="/doctor/login" className="hover:text-teal-700">
                  Doctor Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-slate-900">Contact</h4>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-teal-700" />
                <span>+91 80 4123 9000</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-teal-700" />
                <span>care@medicare-clinic.demo</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <span>MediCare Plaza, Indiranagar, Bengaluru 560038</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-slate-900">Legal & Compliance</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/#about" className="hover:text-teal-700">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-teal-700">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-teal-700">
                  Patient Data Security
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} MediCare Health Systems. All rights reserved.</p>
          <p>Configured Clinic Timezone: Asia/Kolkata (IST)</p>
        </div>
      </div>
    </footer>
  );
}

