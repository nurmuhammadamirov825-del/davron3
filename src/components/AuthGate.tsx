import React, { useState } from 'react';
import { ShieldCheck, CalendarClock, ClipboardList, Megaphone, ArrowRight } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

interface AuthGateProps {
  loading: boolean;
}

export const AuthGate: React.FC<AuthGateProps> = ({ loading }) => {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kirishda xatolik yuz berdi.';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Kirish oynasi yopildi. Davom etish uchun qaytadan urinib ko‘ring.');
      } else {
        setErrorMsg('Tizimga kirishda muammo yuz berdi. Qayta urinib ko‘ring.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between px-4 py-8 sm:px-8">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between py-2">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
          Xizmat Rejasi
        </span>
        <span className="text-xs text-slate-500 whitespace-nowrap">
          Ichki tashkiliy rejalashtirish
        </span>
      </div>

      <main className="max-w-5xl w-full mx-auto my-auto py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden items-stretch">
          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="text-xs font-medium text-blue-700 tracking-wide">
                Navbatchilik va kunlik reja boshqaruvi
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight [text-wrap:balance]">
                Bo‘lim smena jadvali va kundalik topshiriqlarni yagona tartibda boshqaring
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                Bo‘lim ichidagi navbatchilik grafiklarini tuzish, kundalik topshiriqlar ijrosini kuzatish va xodimlar uchun tezkor tashkiliy eslatmalarni yuritish paneli.
              </p>
            </div>

            <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
              <div className="py-3.5 flex items-start gap-3">
                <CalendarClock className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Smena va postlar taqsimoti</p>
                  <p className="text-xs text-slate-500 mt-0.5">Kunduzgi, tungi va sutkalik navbatchilik jadvallari hamda jadval eksporti.</p>
                </div>
              </div>
              <div className="py-3.5 flex items-start gap-3">
                <ClipboardList className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Kunlik vazifalar nazorati</p>
                  <p className="text-xs text-slate-500 mt-0.5">Muhimlik darajasi, muddat va mas’ul xodim kesimida bajarilish holati.</p>
                </div>
              </div>
              <div className="py-3.5 flex items-start gap-3">
                <Megaphone className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Ichki yo‘riqnoma va eslatmalar</p>
                  <p className="text-xs text-slate-500 mt-0.5">Smena almashinuvi va texnik profilaktika bo‘yicha tezkor xabarnomalar.</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={loading || signingIn}
                onClick={handleGoogleLogin}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{loading ? 'Tekshirilmoqda...' : signingIn ? 'Kirilmoqda...' : 'Google orqali kirish'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {errorMsg && (
                <p className="text-xs text-red-700 font-medium" role="alert">
                  {errorMsg}
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-900 text-slate-100 p-8 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-medium tracking-wide">Ma’lumotlar xavfsizligi</span>
              </div>
              <h2 className="font-display text-lg font-semibold text-white">
                Faqat tashkiliy va jadval ma’lumotlari uchun
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Platforma bo‘limning ichki ish tartibini rejalashtirishga mo‘ljallangan. Fuqarolarning shaxsiy ma’lumotlari (pasport, JSHSHIR, manzil) yoki tezkor-qidiruv sirlari ushbu tizimga kiritilmaydi.
              </p>
            </div>

            <div className="border-t border-slate-800 pt-6 space-y-4">
              <p className="text-xs font-medium text-slate-400">Namunaviy bo‘lim tuzilmasi</p>
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-300">Sutkalik navbatchilik</span>
                  <span className="font-mono tabular-nums text-slate-400">08:00 – 08:00</span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-300">Kunduzgi smena</span>
                  <span className="font-mono tabular-nums text-slate-400">08:00 – 20:00</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Tungi smena</span>
                  <span className="font-mono tabular-nums text-slate-400">20:00 – 08:00</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto py-2 text-xs text-slate-400 flex items-center justify-between">
        <span>Xizmat Rejasi · Ichki tashkiliy vosita</span>
        <span>Faqat xizmat jadvali uchun</span>
      </footer>
    </div>
  );
};
