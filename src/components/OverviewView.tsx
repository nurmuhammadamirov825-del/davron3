import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Pin, AlertCircle } from 'lucide-react';
import {
  SHIFT_STATUS_LABELS,
  SHIFT_TYPE_LABELS,
  TASK_CATEGORY_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  NOTICE_CATEGORY_LABELS,
  type ActiveTab,
  type DailyTask,
  type Notice,
  type Personnel,
  type Shift,
  type ShiftStatus,
  type TaskStatus,
} from '../types';
import { formatDateUz, formatShortDateUz, getTodayIso } from '../utils/validation';

interface OverviewViewProps {
  shifts: Shift[];
  tasks: DailyTask[];
  notices: Notice[];
  personnel: Personnel[];
  canOverrideCompleted: boolean;
  onShiftStatusChange: (shiftId: string, status: ShiftStatus) => Promise<void>;
  onTaskStatusChange: (taskId: string, status: TaskStatus) => Promise<void>;
  onNavigate: (tab: ActiveTab) => void;
  onOpenNewShift: () => void;
  onOpenNewTask: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  shifts,
  tasks,
  notices,
  personnel,
  canOverrideCompleted,
  onShiftStatusChange,
  onTaskStatusChange,
  onNavigate,
  onOpenNewShift,
  onOpenNewTask,
}) => {
  const today = getTodayIso();
  const todayShifts = shifts.filter((s) => s.date === today);
  const activeShiftsCount = shifts.filter((s) => s.status === 'navbatda').length;
  const openTasks = tasks.filter((t) => t.status !== 'bajarildi');
  const highPriorityTasks = openTasks.filter((t) => t.priority === 'yuqori').length;
  const activePersonnelCount = personnel.filter((p) => p.active).length;

  const priorityTasks = [...openTasks]
    .sort((a, b) => {
      const rank = { yuqori: 0, orta: 1, oddiy: 2 };
      if (rank[a.priority] !== rank[b.priority]) return rank[a.priority] - rank[b.priority];
      return a.dueDate.localeCompare(b.dueDate) || a.dueTime.localeCompare(b.dueTime);
    })
    .slice(0, 5);

  const visibleNotices = notices.slice(0, 4);

  const shiftStatusColor = (status: ShiftStatus) => {
    switch (status) {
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

  const priorityColor = (priority: DailyTask['priority']) => {
    switch (priority) {
      case 'yuqori':
        return 'text-red-700 font-semibold';
      case 'orta':
        return 'text-amber-700 font-medium';
      case 'oddiy':
        return 'text-slate-500';
    }
  };

  return (
    <div className="space-y-6">
      {/* 4-column summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5 space-y-1">
          <p className="text-xs text-slate-500">Bugungi smenalar</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {todayShifts.length}
          </p>
          <p className="text-xs text-slate-500">{formatShortDateUz(today)}</p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs text-slate-500">Hozir navbatda</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-emerald-700">
            {activeShiftsCount}
          </p>
          <p className="text-xs text-slate-500">Faol tarkib: {activePersonnelCount} xodim</p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs text-slate-500">Ochiq topshiriqlar</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {openTasks.length}
          </p>
          <p className="text-xs text-slate-500">
            Yuqori muhimlik: <span className="font-mono tabular-nums text-red-700 font-medium">{highPriorityTasks}</span>
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs text-slate-500">Ichki e’lonlar</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {notices.length}
          </p>
          <p className="text-xs text-slate-500">
            Muhim biriktirilgan: <span className="font-mono tabular-nums">{notices.filter((n) => n.pinned).length}</span>
          </p>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 columns: Today's Duty Roster */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Bugungi navbatchilik smenalari
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{formatDateUz(today)}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('shifts')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                Barcha smenalar
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {todayShifts.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm font-medium text-slate-700">Bugun uchun smenalar kiritilmagan</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Bugungi postlar va navbatchi xodimlarni qo‘shib, smena nazoratini boshlang.
              </p>
              <button
                type="button"
                onClick={onOpenNewShift}
                className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Bugungi smenani qo‘shish
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {todayShifts.map((shift) => {
                const locked = shift.status === 'yakunlangan' && !canOverrideCompleted;
                return (
                  <div
                    key={shift.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                        <span className="truncate">{shift.postName}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-mono tabular-nums text-slate-700">
                          {shift.startTime}–{shift.endTime}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{SHIFT_TYPE_LABELS[shift.shiftType]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-700 font-medium">
                          {shift.officerRank} {shift.officerName}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`text-xs font-medium ${shiftStatusColor(shift.status)} whitespace-nowrap`}>
                        {SHIFT_STATUS_LABELS[shift.status]}
                      </span>
                      <select
                        aria-label={`${shift.postName} holati`}
                        disabled={locked}
                        value={shift.status}
                        onChange={(e) => onShiftStatusChange(shift.id, e.target.value as ShiftStatus)}
                        className="text-xs bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-blue-700 disabled:opacity-50 cursor-pointer"
                      >
                        <option value="rejalashtirilgan">Rejalashtirilgan</option>
                        <option value="navbatda">Navbatda</option>
                        <option value="yakunlangan">Yakunlangan</option>
                        <option value="almashtirilgan">Almashtirilgan</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 5 columns: Priority Daily Tasks & Pinned Notices */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Dolzarb topshiriqlar
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                Hammasi
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {priorityTasks.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-sm text-slate-600">Barcha kunlik topshiriqlar bajarilgan.</p>
                <button
                  type="button"
                  onClick={onOpenNewTask}
                  className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Yangi topshiriq qo‘shish
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {priorityTasks.map((task) => {
                  const nextStatus: TaskStatus =
                    task.status === 'yangi' ? 'jarayonda' : 'bajarildi';
                  return (
                    <div key={task.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-medium text-slate-900 leading-snug">
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                          <span className={priorityColor(task.priority)}>
                            {TASK_PRIORITY_LABELS[task.priority]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{TASK_CATEGORY_LABELS[task.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatShortDateUz(task.dueDate)}, {task.dueTime}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 truncate">Mas’ul: {task.assigneeName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTaskStatusChange(task.id, nextStatus)}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        title={
                          task.status === 'yangi'
                            ? 'Jarayonga o‘tkazish'
                            : 'Bajarildi deb belgilash'
                        }
                      >
                        {task.status === 'yangi' ? (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            Boshlash
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Bajarildi
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Tashkiliy eslatmalar
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('notices')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                E’lonlar va tarkib
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {visibleNotices.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-xs text-slate-500">Hozircha ichki e’lonlar joylanmagan.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {visibleNotices.map((notice) => (
                  <div key={notice.id} className="px-5 py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900 flex items-center gap-1.5 min-w-0">
                        {notice.pinned && <Pin className="w-3.5 h-3.5 text-blue-700 shrink-0" />}
                        <span className="truncate">{notice.title}</span>
                      </p>
                      <span className="text-xs text-slate-400 shrink-0">
                        {NOTICE_CATEGORY_LABELS[notice.category]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {notice.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Subtle task status indicator footnote */}
      {openTasks.some((t) => t.dueDate < today) && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
            <span>Muddati o‘tgan bajarilmagan topshiriqlar mavjud. Iltimos, holatini yangilang.</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="font-semibold underline hover:no-underline cursor-pointer shrink-0"
          >
            Ko‘rish
          </button>
        </div>
      )}
    </div>
  );
};
