import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  SHIFT_STATUS_LABELS,
  SHIFT_TYPE_LABELS,
  type Personnel,
  type Shift,
  type ShiftStatus,
  type ShiftType,
} from '../types';
import { addDaysIso, formatShortDateUz, getTodayIso, LIMITS } from '../utils/validation';

interface ShiftsViewProps {
  shifts: Shift[];
  personnel: Personnel[];
  canOverrideCompleted: boolean;
  currentUid: string;
  modalOpen: boolean;
  onOpenModal: () => void;
  onCloseModal: () => void;
  onSaveShift: (input: {
    id?: string;
    date: string;
    shiftType: ShiftType;
    startTime: string;
    endTime: string;
    postName: string;
    officerId: string;
    officerName: string;
    officerRank: string;
    status: ShiftStatus;
    notes: string;
  }) => Promise<void>;
  onUpdateStatus: (shiftId: string, status: ShiftStatus) => Promise<void>;
  onDeleteShift: (shiftId: string) => Promise<void>;
}

type DateScope = 'today' | 'tomorrow' | 'week' | 'all';

export const ShiftsView: React.FC<ShiftsViewProps> = ({
  shifts,
  personnel,
  canOverrideCompleted,
  currentUid,
  modalOpen,
  onOpenModal,
  onCloseModal,
  onSaveShift,
  onUpdateStatus,
  onDeleteShift,
}) => {
  const today = getTodayIso();
  const tomorrow = addDaysIso(today, 1);
  const weekEnd = addDaysIso(today, 6);

  const [dateScope, setDateScope] = useState<DateScope>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ShiftType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ShiftStatus>('all');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [date, setDate] = useState(today);
  const [shiftType, setShiftType] = useState<ShiftType>('kunduzgi');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('20:00');
  const [postName, setPostName] = useState('');
  const [officerId, setOfficerId] = useState('');
  const [status, setStatus] = useState<ShiftStatus>('rejalashtirilgan');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeOfficers = useMemo(
    () => personnel.filter((p) => p.active || p.id === officerId),
    [personnel, officerId],
  );

  const filteredShifts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shifts.filter((s) => {
      if (dateScope === 'today' && s.date !== today) return false;
      if (dateScope === 'tomorrow' && s.date !== tomorrow) return false;
      if (dateScope === 'week' && (s.date < today || s.date > weekEnd)) return false;
      if (typeFilter !== 'all' && s.shiftType !== typeFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (q) {
        const hay = `${s.postName} ${s.officerName} ${s.officerRank} ${s.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [shifts, dateScope, today, tomorrow, weekEnd, typeFilter, statusFilter, search]);

  const openCreateForm = () => {
    setEditingId(undefined);
    setDate(today);
    setShiftType('kunduzgi');
    setStartTime('08:00');
    setEndTime('20:00');
    setPostName('');
    setOfficerId(personnel.find((p) => p.active)?.id ?? '');
    setStatus('rejalashtirilgan');
    setNotes('');
    setFormError(null);
    onOpenModal();
  };

  const openEditForm = (shift: Shift) => {
    setEditingId(shift.id);
    setDate(shift.date);
    setShiftType(shift.shiftType);
    setStartTime(shift.startTime);
    setEndTime(shift.endTime);
    setPostName(shift.postName);
    setOfficerId(shift.officerId);
    setStatus(shift.status);
    setNotes(shift.notes);
    setFormError(null);
    onOpenModal();
  };

  const applyPreset = (type: ShiftType) => {
    setShiftType(type);
    if (type === 'kunduzgi') {
      setStartTime('08:00');
      setEndTime('20:00');
    } else if (type === 'tungi') {
      setStartTime('20:00');
      setEndTime('08:00');
    } else {
      setStartTime('08:00');
      setEndTime('08:00');
    }
  };

  const handleClose = () => {
    setEditingId(undefined);
    setDate(today);
    setShiftType('kunduzgi');
    setStartTime('08:00');
    setEndTime('20:00');
    setPostName('');
    setOfficerId(personnel.find((p) => p.active)?.id ?? '');
    setStatus('rejalashtirilgan');
    setNotes('');
    setFormError(null);
    onCloseModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const chosen = personnel.find((p) => p.id === officerId);
    if (!chosen) {
      setFormError('Iltimos, mas’ul xodimni tanlang (avval tarkib ro‘yxatiga xodim qo‘shing).');
      return;
    }

    setSaving(true);
    try {
      await onSaveShift({
        id: editingId,
        date,
        shiftType,
        startTime,
        endTime,
        postName,
        officerId: chosen.id,
        officerName: chosen.fullName,
        officerRank: chosen.rank,
        status,
        notes,
      });
      handleClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Smenani saqlashda xatolik yuz berdi.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Sana', 'Boshlanish', 'Tugash', 'Smena turi', 'Post / Yo‘nalish', 'Unvon', 'Xodim', 'Holat', 'Izoh'];
    const rows = filteredShifts.map((s) => [
      s.date,
      s.startTime,
      s.endTime,
      SHIFT_TYPE_LABELS[s.shiftType],
      s.postName,
      s.officerRank,
      s.officerName,
      SHIFT_STATUS_LABELS[s.status],
      s.notes,
    ]);
    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smena-jadvali-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusTextClass = (s: ShiftStatus) => {
    switch (s) {
      case 'navbatda':
        return 'text-emerald-700';
      case 'rejalashtirilgan':
        return 'text-amber-700';
      case 'almashtirilgan':
        return 'text-red-700';
      case 'yakunlangan':
        return 'text-slate-500';
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
            {(
              [
                ['today', 'Bugun'],
                ['tomorrow', 'Ertaga'],
                ['week', '7 kun'],
                ['all', 'Barchasi'],
              ] as Array<[DateScope, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDateScope(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  dateScope === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Smena turi bo‘yicha filtrlash"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ShiftType)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:border-blue-700 cursor-pointer"
          >
            <option value="all">Barcha smena turlari</option>
            <option value="kunduzgi">Kunduzgi smena</option>
            <option value="tungi">Tungi smena</option>
            <option value="sutkalik">Sutkalik navbatchilik</option>
          </select>

          <select
            aria-label="Holat bo‘yicha filtrlash"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ShiftStatus)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:border-blue-700 cursor-pointer"
          >
            <option value="all">Barcha holatlar</option>
            <option value="rejalashtirilgan">Rejalashtirilgan</option>
            <option value="navbatda">Navbatda</option>
            <option value="yakunlangan">Yakunlangan</option>
            <option value="almashtirilgan">Almashtirilgan</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Post yoki xodim qidirish..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-700"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredShifts.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            CSV yuklash
          </button>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Smena qo‘shish
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredShifts.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">Tanlangan mezonlar bo‘yicha smenalar topilmadi</p>
            <p className="text-xs text-slate-500">
              Filtrlarni tozalang yoki yangi navbatchilik smenasini qo‘shing.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Smena qo‘shish
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">Sana va vaqt</th>
                  <th className="py-3 px-4 whitespace-nowrap">Smena turi</th>
                  <th className="py-3 px-4 whitespace-nowrap">Post / Yo‘nalish</th>
                  <th className="py-3 px-4 whitespace-nowrap">Mas’ul xodim</th>
                  <th className="py-3 px-4 whitespace-nowrap">Holat</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredShifts.map((shift) => {
                  const isLocked = shift.status === 'yakunlangan' && !canOverrideCompleted;
                  const canDelete = canOverrideCompleted || shift.createdBy === currentUid;
                  return (
                    <tr key={shift.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono tabular-nums text-xs font-medium text-slate-900">
                          {formatShortDateUz(shift.date)}
                        </div>
                        <div className="font-mono tabular-nums text-xs text-slate-500">
                          {shift.startTime}–{shift.endTime}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600">
                        {SHIFT_TYPE_LABELS[shift.shiftType]}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {shift.postName}
                        </div>
                        {shift.notes && (
                          <div className="text-xs text-slate-500 truncate">{shift.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-xs font-medium text-slate-900">{shift.officerName}</div>
                        <div className="text-xs text-slate-500">{shift.officerRank}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          aria-label={`${shift.postName} holatini o‘zgartirish`}
                          disabled={isLocked}
                          value={shift.status}
                          onChange={(e) => onUpdateStatus(shift.id, e.target.value as ShiftStatus)}
                          className={`text-xs font-medium bg-white border border-slate-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-blue-700 disabled:opacity-50 cursor-pointer ${statusTextClass(
                            shift.status,
                          )}`}
                        >
                          <option value="rejalashtirilgan">Rejalashtirilgan</option>
                          <option value="navbatda">Navbatda</option>
                          <option value="yakunlangan">Yakunlangan</option>
                          <option value="almashtirilgan">Almashtirilgan</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => openEditForm(shift)}
                            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md disabled:opacity-40 transition-colors cursor-pointer"
                            title="Tahrirlash"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteShift(shift.id)}
                              className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                              title="O‘chirish"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editingId ? 'Smenani tahrirlash' : 'Yangi smena qo‘shish'}
              </h3>
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                aria-label="Yopish"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">Smena turi</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['kunduzgi', 'Kunduzgi', '08:00–20:00'],
                      ['tungi', 'Tungi', '20:00–08:00'],
                      ['sutkalik', 'Sutkalik', '08:00–08:00'],
                    ] as Array<[ShiftType, string, string]>
                  ).map(([t, label, hours]) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => applyPreset(t)}
                      className={`p-2.5 text-left border rounded-lg transition-colors cursor-pointer ${
                        shiftType === t
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-semibold">{label}</div>
                      <div
                        className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                          shiftType === t ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {hours}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="shift-date" className="block text-xs font-medium text-slate-700 mb-1">
                    Sana
                  </label>
                  <input
                    id="shift-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="shift-start" className="block text-xs font-medium text-slate-700 mb-1">
                    Boshlanish
                  </label>
                  <input
                    id="shift-start"
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="shift-end" className="block text-xs font-medium text-slate-700 mb-1">
                    Tugash
                  </label>
                  <input
                    id="shift-end"
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="shift-post" className="block text-xs font-medium text-slate-700 mb-1">
                  Post yoki patrul yo‘nalishi
                </label>
                <input
                  id="shift-post"
                  type="text"
                  required
                  maxLength={LIMITS.POST_NAME_MAX}
                  value={postName}
                  onChange={(e) => setPostName(e.target.value)}
                  placeholder="Masalan: Asosiy navbatchilik qismi"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="shift-officer" className="block text-xs font-medium text-slate-700 mb-1">
                    Mas’ul xodim
                  </label>
                  <select
                    id="shift-officer"
                    required
                    value={officerId}
                    onChange={(e) => setOfficerId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    <option value="">Xodimni tanlang...</option>
                    {activeOfficers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.rank} {p.fullName} ({p.callsign})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="shift-status" className="block text-xs font-medium text-slate-700 mb-1">
                    Holati
                  </label>
                  <select
                    id="shift-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ShiftStatus)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    <option value="rejalashtirilgan">Rejalashtirilgan</option>
                    <option value="navbatda">Navbatda</option>
                    <option value="yakunlangan">Yakunlangan</option>
                    <option value="almashtirilgan">Almashtirilgan</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="shift-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Qisqa izoh (ixtiyoriy)
                </label>
                <textarea
                  id="shift-notes"
                  rows={2}
                  maxLength={LIMITS.SHIFT_NOTES_MAX}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Yo‘riqnoma vaqti yoki qo‘shimcha eslatma..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {saving ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
