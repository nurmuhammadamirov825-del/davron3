/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Plus,
  X,
} from 'lucide-react';
import { auth, testConnection } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { UnitOnboarding } from './components/UnitOnboarding';
import { OverviewView } from './components/OverviewView';
import { ShiftsView } from './components/ShiftsView';
import { TasksView } from './components/TasksView';
import { NoticesAndRosterView } from './components/NoticesAndRosterView';
import {
  addPersonnel,
  addUnitMember,
  deleteNotice,
  deletePersonnel,
  deleteShift,
  deleteTask,
  ensureUserProfile,
  fetchOwnedUnits,
  fetchUnitById,
  removeUnitMember,
  saveNotice,
  saveShift,
  saveTask,
  setActiveUnitPreference,
  subscribeUnitMembers,
  subscribeUnitNotices,
  subscribeUnitPersonnel,
  subscribeUnitShifts,
  subscribeUnitTasks,
  toggleNoticePinned,
  togglePersonnelActive,
  updateShiftStatus,
  updateTaskStatus,
} from './services/firestoreService';
import type {
  ActiveTab,
  DailyTask,
  Notice,
  Personnel,
  Shift,
  Unit,
  UnitMember,
} from './types';

function DashboardApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [loadingUnit, setLoadingUnit] = useState(false);
  const [ownedUnits, setOwnedUnits] = useState<Unit[]>([]);
  const [activeUnit, setActiveUnit] = useState<Unit | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [members, setMembers] = useState<UnitMember[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setOwnedUnits([]);
      setActiveUnit(null);
      setShowOnboarding(false);
      return;
    }

    let cancelled = false;
    async function loadWorkspace() {
      if (!user) return;
      setLoadingUnit(true);
      try {
        const [profile, units] = await Promise.all([
          ensureUserProfile(user.uid, user.displayName || 'Xodim'),
          fetchOwnedUnits(user.uid),
        ]);
        if (cancelled) return;
        setOwnedUnits(units);

        let selected: Unit | null = null;
        if (profile.activeUnitId) {
          selected =
            units.find((u) => u.id === profile.activeUnitId) ??
            (await fetchUnitById(profile.activeUnitId).catch(() => null));
        }
        if (!selected && units.length > 0) {
          selected = units[0];
          await setActiveUnitPreference(user.uid, selected.id);
        }

        if (!cancelled) {
          setActiveUnit(selected);
          setShowOnboarding(!selected);
        }
      } catch (err) {
        if (!cancelled) {
          setActionError(err instanceof Error ? err.message : 'Bo‘lim ma’lumotlarini yuklashda xatolik.');
        }
      } finally {
        if (!cancelled) setLoadingUnit(false);
      }
    }

    void loadWorkspace();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !user || !activeUnit) {
      setPersonnel([]);
      setShifts([]);
      setTasks([]);
      setNotices([]);
      setMembers([]);
      return;
    }

    const uId = activeUnit.id;
    const unsubPersonnel = subscribeUnitPersonnel(uId, setPersonnel);
    const unsubShifts = subscribeUnitShifts(uId, setShifts);
    const unsubTasks = subscribeUnitTasks(uId, setTasks);
    const unsubNotices = subscribeUnitNotices(uId, setNotices);
    const unsubMembers = subscribeUnitMembers(uId, setMembers);

    return () => {
      unsubPersonnel();
      unsubShifts();
      unsubTasks();
      unsubNotices();
      unsubMembers();
    };
  }, [authReady, user, activeUnit]);

  const currentMember = useMemo(
    () => members.find((m) => m.uid === user?.uid),
    [members, user?.uid],
  );

  const isUnitOwnerOrCommander = useMemo(() => {
    if (!user || !activeUnit) return false;
    if (activeUnit.ownerId === user.uid) return true;
    if (user.email === 'bahromibragimov09@gmail.com') return true;
    return currentMember?.role === 'commander';
  }, [user, activeUnit, currentMember]);

  const handleSelectUnit = async (unitId: string) => {
    if (!user) return;
    if (unitId === '__new__') {
      setShowOnboarding(true);
      return;
    }
    const found = ownedUnits.find((u) => u.id === unitId) ?? (await fetchUnitById(unitId));
    if (found) {
      setActiveUnit(found);
      setShowOnboarding(false);
      await setActiveUnitPreference(user.uid, found.id);
    }
  };

  const handleUnitCreated = (unit: Unit) => {
    setOwnedUnits((prev) => (prev.some((u) => u.id === unit.id) ? prev : [unit, ...prev]));
    setActiveUnit(unit);
    setShowOnboarding(false);
  };

  const runAction = async (fn: () => Promise<void>) => {
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      let msg = 'Amalni bajarishda xatolik yuz berdi.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          if (parsed.error?.toLowerCase().includes('permission')) {
            msg = 'Ushbu amalni bajarish uchun ruxsat yetarli emas (yoki yakunlangan yozuv qulflangan).';
          } else if (parsed.error) {
            msg = parsed.error;
          }
        } catch {
          msg = err.message;
        }
      }
      setActionError(msg);
    }
  };

  if (!authReady || !user) {
    return <AuthGate loading={!authReady} />;
  }

  if (loadingUnit) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="h-5 w-44 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-3/4 bg-slate-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (showOnboarding || !activeUnit) {
    return (
      <UnitOnboarding
        uid={user.uid}
        displayName={user.displayName || 'Xodim'}
        onUnitReady={handleUnitCreated}
      />
    );
  }

  const navItems: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Umumiy ko‘rinish', icon: LayoutDashboard },
    { id: 'shifts', label: 'Smena jadvali', icon: CalendarClock },
    { id: 'tasks', label: 'Kunlik topshiriqlar', icon: ClipboardList },
    { id: 'notices', label: 'E’lonlar va tarkib', icon: Megaphone },
  ];

  const activeTabTitle = navItems.find((n) => n.id === activeTab)?.label ?? '';

  const handlePrimaryHeaderAction = () => {
    if (activeTab === 'tasks') {
      setTaskModalOpen(true);
    } else {
      setActiveTab('shifts');
      setShiftModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Xizmat Rejasi
          </span>
        </div>

        <div className="p-4 border-b border-slate-200 space-y-2">
          <label htmlFor="unit-switcher" className="block text-[11px] font-medium text-slate-500">
            Faol bo‘lim
          </label>
          <select
            id="unit-switcher"
            value={activeUnit.id}
            onChange={(e) => void handleSelectUnit(e.target.value)}
            className="w-full px-2.5 py-2 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 cursor-pointer"
          >
            {ownedUnits.some((u) => u.id === activeUnit.id) ? null : (
              <option value={activeUnit.id}>
                {activeUnit.code} — {activeUnit.name}
              </option>
            )}
            {ownedUnits.map((u) => (
              <option key={u.id} value={u.id}>
                {u.code} — {u.name}
              </option>
            ))}
            <option value="__new__">+ Yangi bo‘lim qo‘shish</option>
          </select>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Asosiy bo‘limlar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {user.displayName || 'Xodim'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {isUnitOwnerOrCommander ? 'Bo‘lim boshlig‘i' : 'Bo‘lim a’zosi'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Tizimdan chiqish
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-display text-base font-bold text-slate-900">Xizmat Rejasi</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
                aria-label="Menyuni yopish"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 border-b border-slate-200">
              <select
                aria-label="Bo‘lim tanlash"
                value={activeUnit.id}
                onChange={(e) => {
                  void handleSelectUnit(e.target.value);
                  setMobileMenuOpen(false);
                }}
                className="w-full px-2.5 py-2 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
              >
                {ownedUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} — {u.name}
                  </option>
                ))}
                <option value="__new__">+ Yangi bo‘lim qo‘shish</option>
              </select>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-3 text-sm font-medium rounded-lg ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Tizimdan chiqish
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 lg:h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Menyu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="font-mono font-medium text-slate-500 hidden sm:inline whitespace-nowrap">
                {activeUnit.code}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="text-slate-500 truncate max-w-[180px] hidden md:inline">
                {activeUnit.name}
              </span>
              <span className="text-slate-300 hidden md:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {activeTabTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryHeaderAction}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{activeTab === 'tasks' ? 'Yangi topshiriq' : 'Yangi smena'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto space-y-5">
          {actionError && (
            <div
              className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-xs flex items-center justify-between gap-3"
              role="alert"
            >
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-red-700 hover:text-red-900 cursor-pointer"
                aria-label="Xabarni yopish"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewView
              shifts={shifts}
              tasks={tasks}
              notices={notices}
              personnel={personnel}
              canOverrideCompleted={isUnitOwnerOrCommander}
              onShiftStatusChange={(shiftId, status) =>
                runAction(() => updateShiftStatus(activeUnit.id, shiftId, status))
              }
              onTaskStatusChange={(taskId, status) =>
                runAction(() => updateTaskStatus(activeUnit.id, taskId, status))
              }
              onNavigate={setActiveTab}
              onOpenNewShift={() => {
                setActiveTab('shifts');
                setShiftModalOpen(true);
              }}
              onOpenNewTask={() => {
                setActiveTab('tasks');
                setTaskModalOpen(true);
              }}
            />
          )}

          {activeTab === 'shifts' && (
            <ShiftsView
              shifts={shifts}
              personnel={personnel}
              canOverrideCompleted={isUnitOwnerOrCommander}
              currentUid={user.uid}
              modalOpen={shiftModalOpen}
              onOpenModal={() => setShiftModalOpen(true)}
              onCloseModal={() => setShiftModalOpen(false)}
              onSaveShift={(input) =>
                runAction(() => saveShift(activeUnit.id, user.uid, input))
              }
              onUpdateStatus={(shiftId, status) =>
                runAction(() => updateShiftStatus(activeUnit.id, shiftId, status))
              }
              onDeleteShift={(shiftId) =>
                runAction(() => deleteShift(activeUnit.id, shiftId))
              }
            />
          )}

          {activeTab === 'tasks' && (
            <TasksView
              tasks={tasks}
              personnel={personnel}
              canOverrideCompleted={isUnitOwnerOrCommander}
              currentUid={user.uid}
              modalOpen={taskModalOpen}
              onOpenModal={() => setTaskModalOpen(true)}
              onCloseModal={() => setTaskModalOpen(false)}
              onSaveTask={(input) =>
                runAction(() => saveTask(activeUnit.id, user.uid, input))
              }
              onUpdateStatus={(taskId, status) =>
                runAction(() => updateTaskStatus(activeUnit.id, taskId, status))
              }
              onDeleteTask={(taskId) =>
                runAction(() => deleteTask(activeUnit.id, taskId))
              }
            />
          )}

          {activeTab === 'notices' && (
            <NoticesAndRosterView
              unit={activeUnit}
              notices={notices}
              personnel={personnel}
              members={members}
              isUnitOwnerOrCommander={isUnitOwnerOrCommander}
              currentUid={user.uid}
              onSaveNotice={(input) =>
                runAction(() =>
                  saveNotice(activeUnit.id, user.uid, user.displayName || 'Xodim', input),
                )
              }
              onTogglePin={(noticeId, pinned) =>
                runAction(() => toggleNoticePinned(activeUnit.id, noticeId, pinned))
              }
              onDeleteNotice={(noticeId) =>
                runAction(() => deleteNotice(activeUnit.id, noticeId))
              }
              onAddPersonnel={(input) =>
                runAction(() => addPersonnel(activeUnit.id, user.uid, input))
              }
              onTogglePersonnelActive={(personId, active) =>
                runAction(() => togglePersonnelActive(activeUnit.id, personId, active))
              }
              onDeletePersonnel={(personId) =>
                runAction(() => deletePersonnel(activeUnit.id, personId))
              }
              onAddMember={(input) =>
                runAction(() => addUnitMember(activeUnit.id, input))
              }
              onRemoveMember={(memberUid) =>
                runAction(() => removeUnitMember(activeUnit.id, memberUid))
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DashboardApp />
    </ErrorBoundary>
  );
}
