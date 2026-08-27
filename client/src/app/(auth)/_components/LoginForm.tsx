"use client";

import React, { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { loginUser } from "../_services/login-user.service";
import InputFieldError from "@/components/common/InputFieldError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  User,
  Sparkles,
} from "lucide-react";

interface LoginFormProps {
  redirectPath?: string;
}

export const LoginForm: React.FC<LoginFormProps> = ({ redirectPath }) => {
  const [state, formAction, isPending] = useActionState(loginUser, null);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("admin@system.com");
  const [password, setPassword] = useState("admin1234");

  useEffect(() => {
    if (state && !state.success && state.message) {
      toast.error(state.message);
    }
  }, [state]);

  const handleQuickLogin = (demoEmail: string, demoPass: string, roleName: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    toast.info(`Filled credentials for ${roleName}`);
  };

  return (
    <div className="space-y-6">
      {/* Quick Recruiter Testing Buttons */}
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/80 to-indigo-50/80 p-4 shadow-xs">
        <div className="flex items-center gap-1.5 mb-2.5">
          <Sparkles className="h-4 w-4 text-blue-600" />
          <span className="text-xs font-bold uppercase tracking-wider text-blue-900">
            Quick 1-Click Login (Recruiter Testing)
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleQuickLogin("admin@system.com", "admin1234", "Admin")}
            className="h-9 bg-white border-blue-200 text-blue-950 font-bold hover:bg-blue-600 hover:text-white transition-colors"
          >
            <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
            Admin
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleQuickLogin("staff@system.com", "staff1234", "Staff")}
            className="h-9 bg-white border-emerald-200 text-emerald-950 font-bold hover:bg-emerald-600 hover:text-white transition-colors"
          >
            <UserCheck className="mr-1.5 h-3.5 w-3.5" />
            Staff
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleQuickLogin("customer@system.com", "customer1234", "Customer")}
            className="h-9 bg-white border-indigo-200 text-indigo-950 font-bold hover:bg-indigo-600 hover:text-white transition-colors"
          >
            <User className="mr-1.5 h-3.5 w-3.5" />
            Customer
          </Button>
        </div>
      </div>

      <form action={formAction} className="space-y-4">
        {redirectPath && <input type="hidden" name="redirect" value={redirectPath} />}

        {/* Email */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="pl-10 h-11"
              required
            />
          </div>
          <InputFieldError field="email" state={state} />
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Password
            </label>
          </div>
          <div className="relative">
            <LockKeyhole className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="px-10 h-11"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <InputFieldError field="password" state={state} />
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md shadow-blue-500/20"
        >
          {isPending ? "Authenticating..." : "Sign In to Portal"}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </form>

      <div className="text-center pt-2 text-sm text-slate-500">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-bold text-blue-600 hover:underline">
          Create an account
        </Link>
      </div>
    </div>
  );
};
