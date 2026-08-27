import React from "react";
import Link from "next/link";
import { Sparkles, Shield, Clock, Award } from "lucide-react";

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200/80 bg-white text-slate-600">
      {/* Top Value Badges */}
      {/* <div className="border-b border-slate-100 py-8 bg-slate-50/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600 font-bold shrink-0">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-900">100% Guaranteed Quality</h5>
                <p className="text-xs text-slate-500">Verified technicians & top satisfaction</p>
              </div>
            </div>
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 font-bold shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-900">Real-Time Slot Booking</h5>
                <p className="text-xs text-slate-500">Zero overbooking with concurrency locking</p>
              </div>
            </div>
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 font-bold shrink-0">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-900">Flexible Subscriptions</h5>
                <p className="text-xs text-slate-500">Service credits with instant atomic refund</p>
              </div>
            </div>
          </div>
        </div>
      </div> */}

      {/* Main Footer */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4 md:col-span-2">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white font-bold">
                <Sparkles className="h-5 w-5" />
              </div>
              <span className="text-xl font-black text-slate-900">
                Servi<span className="text-blue-600">Sync</span>
              </span>
            </Link>
            <p className="text-sm text-slate-500 max-w-sm leading-relaxed">
              An enterprise-grade subscription and service booking management platform with real-time slot scheduling, concurrency defense, and mock payments.
            </p>
          </div>

          <div className="space-y-3">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900">Platform</h5>
            <ul className="space-y-2 text-sm text-slate-500">
              <li><Link href="/" className="hover:text-blue-600 transition-colors">Home</Link></li>
              <li><Link href="/services" className="hover:text-blue-600 transition-colors">Services Catalog</Link></li>
              <li><Link href="/plans" className="hover:text-blue-600 transition-colors">Subscription Plans</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900">Account Access</h5>
            <ul className="space-y-2 text-sm text-slate-500">
              <li><Link href="/login" className="hover:text-blue-600 transition-colors">Customer Login</Link></li>
              <li><Link href="/register" className="hover:text-blue-600 transition-colors">Create Account</Link></li>
              <li><Link href="/login" className="hover:text-blue-600 transition-colors">Admin & Staff Portal</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} ServiSync Management System. All rights reserved.</p>
          <p>Built with Next.js 16, TypeScript, Tailwind CSS v4, Prisma 7 & PostgreSQL.</p>
        </div>
      </div>
    </footer>
  );
};
