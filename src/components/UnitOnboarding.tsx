import React, { useState } from 'react';
import { Building2, Sparkles, Link2, Copy, Check, LogOut } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { createDemoUnit, createUnit, fetchUnitById, setActiveUnitPreference } from '../services/firestoreService';
import type { Unit } from '../types';

interface UnitOnboardingProps {
  uid: string;
  displayName: string;
  onUnitReady: (unit: Unit) => void;
}

export const UnitOnboarding: React.FC<UnitOnboardingProps> = ({ uid, displayName, onUnitReady }) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [departmentType, setDepartmentType] = useState('Navbatchilik qismi');
  const [joinUnitId, setJoinUnitId] = useState('');
  const [busy, setBusy] = useState<'create' | 'demo' | 'join' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy('create');
    try {
      const unit = await createUnit(uid, displayName, { name, code, departmentType });
      onUnitReady(unit);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bo‘lim yaratishda xatolik yuz berdi.');
    } finally {
      setBusy(null);
    }
  };

  const handleDemo = async () => {
    setErrorMsg(null);
    setBusy('demo');
    try {
      const unit = await createDemoUnit(uid, displayName);
      onUnitReady(unit);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Namunaviy bo‘lim yaratishda xatolik yuz berdi.');
    } finally {
      setBusy(null);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy('join');
    try {
      const trimmed = joinUnitId.trim();
      const found = await fetchUnitById(trimmed);
      if (!found) {
        setErrorMsg('Bo‘lim topilmadi yoki siz ushbu bo‘lim a’zolar ro‘yxatiga qo‘shilmagansiz.');
        return;
      }
      await setActiveUnitPreference(uid, found.id);
      onUnitReady(found);
    } catch {
      setErrorMsg('Ushbu bo‘limga kirish ruxsati yo‘q. Avval bo‘lim rahbari sizning UID raqamingizni qo‘shishi kerak.');
    } finally {
      setBusy(null);
    }
  };

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Bo‘limni sozlash</h1>
            <p className="text-sm text-slate-600 mt-1">
              Xush kelibsiz, <span className="font-medium text-slate-900">{displayName}</span>. Ishni boshlash uchun bo‘lim yarating yoki mavjud bo‘limga ulaning.
            </p>
          </div>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Chiqish
          </button>
        </div>

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm" role="alert">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <form
            onSubmit={handleCreate}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-slate-900">
                <Building2 className="w-5 h-5 text-blue-700" />
                <h2 className="font-display text-lg font-semibold">Yangi bo‘lim yaratish</h2>
              </div>

              <div>
                <label htmlFor="unit-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Bo‘lim yoki qism nomi
                </label>
                <input
                  id="unit-name"
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: 4-sonli IIB Navbatchilik qismi"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="unit-code" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Qisqa kodi
                  </label>
                  <input
                    id="unit-code"
                    type="text"
                    required
                    maxLength={32}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Masalan: IIB-04"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="unit-dept" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Yo‘nalish
                  </label>
                  <select
                    id="unit-dept"
                    value={departmentType}
                    onChange={(e) => setDepartmentType(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  >
                    <option value="Navbatchilik qismi">Navbatchilik qismi</option>
                    <option value="Huquqbuzarliklar profilaktikasi">Huquqbuzarliklar profilaktikasi</option>
                    <option value="Patrul-post xizmati (PPX)">Patrul-post xizmati (PPX)</option>
                    <option value="Yo‘l harakati xavfsizligi (YPX)">Yo‘l harakati xavfsizligi (YPX)</option>
                    <option value="Tashkiliy-nazorat bo‘limi">Tashkiliy-nazorat bo‘limi</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy !== null}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {busy === 'create' ? 'Yaratilmoqda...' : 'Bo‘limni yaratish'}
            </button>
          </form>

          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-slate-900">
                <Sparkles className="w-5 h-5 text-blue-700" />
                <h2 className="font-display text-base font-semibold">Tezkor tanishish</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Tayyor smena jadvali, xodimlar ro‘yxati, kunlik topshiriqlar va e’lonlar bilan to‘ldirilgan namunaviy bo‘limni bir bosishda sinab ko‘ring.
              </p>
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleDemo}
                className="w-full px-4 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {busy === 'demo' ? 'Tayyorlanmoqda...' : 'Namunaviy bo‘lim bilan boshlash'}
              </button>
            </div>

            <form onSubmit={handleJoin} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-slate-900">
                <Link2 className="w-5 h-5 text-slate-700" />
                <h2 className="font-display text-base font-semibold">Mavjud bo‘limga ulanish</h2>
              </div>
              <p className="text-xs text-slate-500">
                Bo‘lim boshlig‘i sizning UID raqamingizni a’zo sifatida qo‘shgach, bo‘lim ID sini kiriting.
              </p>
              <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <span className="text-xs text-slate-500 shrink-0">Sizning UID:</span>
                <code className="text-xs font-mono text-slate-800 truncate">{uid}</code>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  className="text-xs text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  title="UID ni nusxalash"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinUnitId}
                  onChange={(e) => setJoinUnitId(e.target.value)}
                  placeholder="Bo‘lim ID (unit_...)"
                  className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
                <button
                  type="submit"
                  disabled={busy !== null || !joinUnitId.trim()}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                >
                  {busy === 'join' ? '...' : 'Kirish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
