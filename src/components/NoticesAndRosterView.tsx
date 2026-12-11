import React, { useState } from 'react';
import { Check, Copy, Pin, PinOff, Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import {
  NOTICE_CATEGORY_LABELS,
  type MemberRole,
  type Notice,
  type NoticeCategory,
  type Personnel,
  type Unit,
  type UnitMember,
} from '../types';
import { LIMITS } from '../utils/validation';

interface NoticesAndRosterViewProps {
  unit: Unit;
  notices: Notice[];
  personnel: Personnel[];
  members: UnitMember[];
  isUnitOwnerOrCommander: boolean;
  currentUid: string;
  onSaveNotice: (input: {
    id?: string;
    title: string;
    content: string;
    category: NoticeCategory;
    pinned: boolean;
  }) => Promise<void>;
  onTogglePin: (noticeId: string, pinned: boolean) => Promise<void>;
  onDeleteNotice: (noticeId: string) => Promise<void>;
  onAddPersonnel: (input: {
    fullName: string;
    rank: string;
    position: string;
    callsign: string;
  }) => Promise<void>;
  onTogglePersonnelActive: (personId: string, active: boolean) => Promise<void>;
  onDeletePersonnel: (personId: string) => Promise<void>;
  onAddMember: (input: { uid: string; displayName: string; role: MemberRole }) => Promise<void>;
  onRemoveMember: (memberUid: string) => Promise<void>;
}

export const NoticesAndRosterView: React.FC<NoticesAndRosterViewProps> = ({
  unit,
  notices,
  personnel,
  members,
  isUnitOwnerOrCommander,
  currentUid,
  onSaveNotice,
  onTogglePin,
  onDeleteNotice,
  onAddPersonnel,
  onTogglePersonnelActive,
  onDeletePersonnel,
  onAddMember,
  onRemoveMember,
}) => {
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [nTitle, setNTitle] = useState('');
  const [nContent, setNContent] = useState('');
  const [nCategory, setNCategory] = useState<NoticeCategory>('yoriqnoma');
  const [nPinned, setNPinned] = useState(false);
  const [nSaving, setNSaving] = useState(false);
  const [nError, setNError] = useState<string | null>(null);

  const [pModalOpen, setPModalOpen] = useState(false);
  const [pFullName, setPFullName] = useState('');
  const [pRank, setPRank] = useState('Leytenant');
  const [pPosition, setPPosition] = useState('');
  const [pCallsign, setPCallsign] = useState('');
  const [pSaving, setPSaving] = useState(false);
  const [pError, setPError] = useState<string | null>(null);

  const [mUid, setMUid] = useState('');
  const [mName, setMName] = useState('');
  const [mRole, setMRole] = useState<MemberRole>('duty_officer');
  const [mSaving, setMSaving] = useState(false);
  const [mError, setMError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const handleNoticeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNError(null);
    setNSaving(true);
    try {
      await onSaveNotice({
        title: nTitle,
        content: nContent,
        category: nCategory,
        pinned: nPinned,
      });
      setNTitle('');
      setNContent('');
      setNPinned(false);
      setNoticeModalOpen(false);
    } catch (err) {
      setNError(err instanceof Error ? err.message : 'E’lonni saqlashda xatolik.');
    } finally {
      setNSaving(false);
    }
  };

  const handlePersonnelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPError(null);
    setPSaving(true);
    try {
      await onAddPersonnel({
        fullName: pFullName,
        rank: pRank,
        position: pPosition,
        callsign: pCallsign,
      });
      setPFullName('');
      setPPosition('');
      setPCallsign('');
      setPModalOpen(false);
    } catch (err) {
      setPError(err instanceof Error ? err.message : 'Xodimni qo‘shishda xatolik.');
    } finally {
      setPSaving(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMError(null);
    setMSaving(true);
    try {
      await onAddMember({ uid: mUid, displayName: mName, role: mRole });
      setMUid('');
      setMName('');
    } catch (err) {
      setMError(err instanceof Error ? err.message : 'A’zoni qo‘shishda xatolik.');
    } finally {
      setMSaving(false);
    }
  };

  const copyUnitId = async () => {
    try {
      await navigator.clipboard.writeText(unit.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // ignore
    }
  };

  const roleLabel = (role: MemberRole) => {
    if (role === 'commander') return 'Bo‘lim boshlig‘i';
    if (role === 'duty_officer') return 'Navbatchi';
    return 'Xodim';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Notices Section */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Tashkiliy e’lonlar
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Yo‘riqnomalar va smena eslatmalari</p>
            </div>
            <button
              type="button"
              onClick={() => setNoticeModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              E’lon
            </button>
          </div>

          {notices.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">E’lonlar mavjud emas</p>
              <p className="text-xs text-slate-500">
                Bo‘lim uchun muhim eslatma yoki yo‘riqnomani joylang.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notices.map((notice) => {
                const canModify = isUnitOwnerOrCommander || notice.authorId === currentUid;
                return (
                  <article key={notice.id} className="p-5 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                          {notice.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{NOTICE_CATEGORY_LABELS[notice.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{notice.authorName}</span>
                          {notice.pinned && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-blue-700 font-medium">Biriktirilgan</span>
                            </>
                          )}
                        </div>
                      </div>

                      {canModify && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onTogglePin(notice.id, !notice.pinned)}
                            className="p-1.5 text-slate-400 hover:text-blue-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            title={notice.pinned ? 'Biriktirishni olish' : 'Yuqoriga biriktirish'}
                          >
                            {notice.pinned ? (
                              <PinOff className="w-3.5 h-3.5" />
                            ) : (
                              <Pin className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteNotice(notice.id)}
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            title="O‘chirish"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                      {notice.content}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Personnel Roster Section */}
        <section className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Shaxsiy tarkib ro‘yxati
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Smena va topshiriqlarga biriktiriladigan bo‘lim xodimlari
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Xodim qo‘shish
              </button>
            </div>

            {personnel.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700">Shaxsiy tarkib bo‘sh</p>
                <p className="text-xs text-slate-500">
                  Smena jadvali tuzish uchun kamida bitta xodim qo‘shing.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">Kod</th>
                      <th className="py-3 px-4">F.I.Sh. va unvon</th>
                      <th className="py-3 px-4">Lavozim</th>
                      <th className="py-3 px-4">Holati</th>
                      <th className="py-3 px-4 text-right">Amal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {personnel.map((person) => (
                      <tr key={person.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono tabular-nums text-xs font-medium text-slate-700 whitespace-nowrap">
                          {person.callsign}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-sm font-medium text-slate-900">{person.fullName}</div>
                          <div className="text-xs text-slate-500">{person.rank}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{person.position}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onTogglePersonnelActive(person.id, !person.active)}
                            className={`text-xs font-medium px-2.5 py-1 border rounded-md transition-colors cursor-pointer ${
                              person.active
                                ? 'text-emerald-700 border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50'
                                : 'text-slate-500 border-slate-200 bg-slate-50 hover:bg-slate-100'
                            }`}
                          >
                            {person.active ? 'Xizmatda' : 'Ta’til / Dam olish'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isUnitOwnerOrCommander && (
                            <button
                              type="button"
                              onClick={() => onDeletePersonnel(person.id)}
                              className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                              title="Ro‘yxatdan o‘chirish"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Collaborative Access Panel */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-700" />
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Bo‘limga kirish huquqlari
                </h3>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                <span className="text-xs text-slate-500">Bo‘lim ID:</span>
                <code className="text-xs font-mono text-slate-800">{unit.id}</code>
                <button
                  type="button"
                  onClick={copyUnitId}
                  className="text-blue-700 hover:text-blue-800 cursor-pointer"
                  title="Bo‘lim ID ni nusxalash"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {members.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-medium text-slate-900">{m.displayName}</span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="text-slate-600">{roleLabel(m.role)}</span>
                    <div className="font-mono text-[11px] text-slate-400 truncate">{m.uid}</div>
                  </div>
                  {unit.ownerId === currentUid && m.uid !== unit.ownerId && (
                    <button
                      type="button"
                      onClick={() => onRemoveMember(m.uid)}
                      className="text-xs text-red-700 hover:underline cursor-pointer shrink-0"
                    >
                      Olib tashlash
                    </button>
                  )}
                </div>
              ))}
            </div>

            {unit.ownerId === currentUid && (
              <form onSubmit={handleAddMember} className="pt-2 border-t border-slate-100 space-y-2.5">
                <p className="text-xs font-medium text-slate-700">
                  Hamkasbni UID raqami orqali bo‘limga biriktirish
                </p>
                {mError && <p className="text-xs text-red-700">{mError}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    required
                    value={mUid}
                    onChange={(e) => setMUid(e.target.value)}
                    placeholder="Hamkasb UID"
                    className="sm:col-span-5 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                  <input
                    type="text"
                    required
                    value={mName}
                    onChange={(e) => setMName(e.target.value)}
                    placeholder="Ism va familiyasi"
                    className="sm:col-span-4 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                  <select
                    value={mRole}
                    onChange={(e) => setMRole(e.target.value as MemberRole)}
                    className="sm:col-span-3 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    <option value="duty_officer">Navbatchi</option>
                    <option value="officer">Xodim</option>
                    <option value="commander">Boshliq</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={mSaving}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {mSaving ? 'Qo‘shilmoqda...' : 'A’zoni qo‘shish'}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>

      {/* Add Notice Modal */}
      {noticeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Yangi ichki e’lon
              </h3>
              <button
                type="button"
                onClick={() => setNoticeModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleNoticeSubmit} className="p-6 space-y-4">
              {nError && <p className="text-xs text-red-700">{nError}</p>}
              <div>
                <label htmlFor="notice-title" className="block text-xs font-medium text-slate-700 mb-1">
                  Sarlavha
                </label>
                <input
                  id="notice-title"
                  type="text"
                  required
                  maxLength={LIMITS.NOTICE_TITLE_MAX}
                  value={nTitle}
                  onChange={(e) => setNTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
              <div>
                <label htmlFor="notice-cat" className="block text-xs font-medium text-slate-700 mb-1">
                  Kategoriya
                </label>
                <select
                  id="notice-cat"
                  value={nCategory}
                  onChange={(e) => setNCategory(e.target.value as NoticeCategory)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                >
                  {Object.entries(NOTICE_CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="notice-content" className="block text-xs font-medium text-slate-700 mb-1">
                  Matn
                </label>
                <textarea
                  id="notice-content"
                  rows={4}
                  required
                  maxLength={LIMITS.NOTICE_CONTENT_MAX}
                  value={nContent}
                  onChange={(e) => setNContent(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 resize-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nPinned}
                  onChange={(e) => setNPinned(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Yuqoriga biriktirish (muhim eslatma)
              </label>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNoticeModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={nSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {nSaving ? 'Saqlanmoqda...' : 'Joylashtirish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Personnel Modal */}
      {pModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Xodimni tarkibga qo‘shish
              </h3>
              <button
                type="button"
                onClick={() => setPModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePersonnelSubmit} className="p-6 space-y-4">
              {pError && <p className="text-xs text-red-700">{pError}</p>}
              <div>
                <label htmlFor="pers-name" className="block text-xs font-medium text-slate-700 mb-1">
                  F.I.Sh.
                </label>
                <input
                  id="pers-name"
                  type="text"
                  required
                  maxLength={LIMITS.FULL_NAME_MAX}
                  value={pFullName}
                  onChange={(e) => setPFullName(e.target.value)}
                  placeholder="Masalan: Jasur Alimov"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pers-rank" className="block text-xs font-medium text-slate-700 mb-1">
                    Unvon
                  </label>
                  <select
                    id="pers-rank"
                    value={pRank}
                    onChange={(e) => setPRank(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    <option value="Serjant">Serjant</option>
                    <option value="Katta serjant">Katta serjant</option>
                    <option value="Leytenant">Leytenant</option>
                    <option value="Katta leytenant">Katta leytenant</option>
                    <option value="Kapitan">Kapitan</option>
                    <option value="Mayor">Mayor</option>
                    <option value="Podpolkovnik">Podpolkovnik</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pers-callsign" className="block text-xs font-medium text-slate-700 mb-1">
                    Chaqiruv / Tab kodi
                  </label>
                  <input
                    id="pers-callsign"
                    type="text"
                    required
                    maxLength={LIMITS.CALLSIGN_MAX}
                    value={pCallsign}
                    onChange={(e) => setPCallsign(e.target.value)}
                    placeholder="N-105"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="pers-pos" className="block text-xs font-medium text-slate-700 mb-1">
                  Lavozim
                </label>
                <input
                  id="pers-pos"
                  type="text"
                  required
                  maxLength={LIMITS.POSITION_MAX}
                  value={pPosition}
                  onChange={(e) => setPPosition(e.target.value)}
                  placeholder="Masalan: Navbatchi inspektor"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={pSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {pSaving ? 'Qo‘shilmoqda...' : 'Qo‘shish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
