'use client';

import { useState } from 'react';
import Link from 'next/link';
import { loginStaffAction } from '@/app/actions';

export default function LoginStaffPage() {
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const res = await loginStaffAction(new FormData(e.currentTarget));
    if (res?.error) setError(res.error);
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-sm w-full bg-white p-6 rounded-2xl shadow-md border border-slate-200 space-y-5">
        <div className="text-center">
          <img
            src="/logo-asmaul-husna.png"
            alt="Logo"
            className="w-20 h-20 rounded-full object-cover mx-auto border-2 border-amber-500"
          />
          <h1 className="font-bold text-lg text-slate-900 mt-3">Login Internal SIM</h1>
          <p className="text-xs text-slate-500">Wali Kelas, Admin & Developer Madrasah</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
            <input name="username" required className="w-full border rounded-xl px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input name="password" type="password" required className="w-full border rounded-xl px-3 py-2.5 text-sm" />
          </div>
          <button
            type="submit"
            className="w-full bg-[#0f4c5c] hover:opacity-95 text-white font-semibold py-2.5 rounded-xl text-sm"
          >
            Masuk Panel Internal
          </button>
        </form>

        <div className="text-center">
          <Link href="/" className="text-xs text-slate-500 hover:underline">
            &larr; Kembali ke Portal Umum
          </Link>
        </div>
      </div>
    </div>
  );
}
