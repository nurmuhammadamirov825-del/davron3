import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  TASK_CATEGORY_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  type DailyTask,
  type Personnel,
  type TaskCategory,
  type TaskPriority,
  type TaskStatus,
} from '../types';
import { formatShortDateUz, getTodayIso, LIMITS } from '../utils/validation';

interface TasksViewProps {
  tasks: DailyTask[];
  personnel: Personnel[];
  canOverrideCompleted: boolean;
  currentUid: string;
  modalOpen: boolean;
  onOpenModal: () => void;
  onCloseModal: () => void;
  onSaveTask: (input: {
    id?: string;
    title: string;
    description: string;
    dueDate: string;
    dueTime: string;
    priority: TaskPriority;
    category: TaskCategory;
    assigneeId: string;
    assigneeName: string;
    status: TaskStatus;
  }) => Promise<void>;
  onUpdateStatus: (taskId: string, status: TaskStatus) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  personnel,
  canOverrideCompleted,
  currentUid,
  modalOpen,
  onOpenModal,
  onCloseModal,
  onSaveTask,
  onUpdateStatus,
  onDeleteTask,
}) => {
  const today = getTodayIso();
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TaskCategory>('all');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [dueTime, setDueTime] = useState('17:00');
  const [priority, setPriority] = useState<TaskPriority>('orta');
  const [category, setCategory] = useState<TaskCategory>('nazorat');
  const [assigneeId, setAssigneeId] = useState('');
  const [status, setStatus] = useState<TaskStatus>('yangi');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeOfficers = useMemo(
    () => personnel.filter((p) => p.active || p.id === assigneeId),
    [personnel, assigneeId],
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (q) {
        const hay = `${t.title} ${t.description} ${t.assigneeName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, priorityFilter, categoryFilter, search]);

  const openCreateForm = () => {
    setEditingId(undefined);
    setTitle('');
    setDescription('');
    setDueDate(today);
    setDueTime('17:00');
    setPriority('orta');
    setCategory('nazorat');
    setAssigneeId(personnel.find((p) => p.active)?.id ?? '');
    setStatus('yangi');
    setFormError(null);
    onOpenModal();
  };

  const openEditForm = (task: DailyTask) => {
    setEditingId(task.id);
    setTitle(task.title);
    setDescription(task.description);
    setDueDate(task.dueDate);
    setDueTime(task.dueTime);
    setPriority(task.priority);
    setCategory(task.category);
    setAssigneeId(task.assigneeId);
    setStatus(task.status);
    setFormError(null);
    onOpenModal();
  };

  const handleClose = () => {
    setEditingId(undefined);
    setTitle('');
    setDescription('');
    setDueDate(today);
    setDueTime('17:00');
    setPriority('orta');
    setCategory('nazorat');
    setAssigneeId(personnel.find((p) => p.active)?.id ?? '');
    setStatus('yangi');
    setFormError(null);
    onCloseModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const chosen = personnel.find((p) => p.id === assigneeId);
    if (!chosen) {
      setFormError('Mas’ul xodimni tanlang (avval tarkib ro‘yxatiga xodim qo‘shing).');
      return;
    }

    setSaving(true);
    try {
      await onSaveTask({
        id: editingId,
        title,
        description,
        dueDate,
        dueTime,
        priority,
        category,
        assigneeId: chosen.id,
        assigneeName: `${chosen.rank} ${chosen.fullName}`,
        status,
      });
      handleClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Topshiriqni saqlashda xatolik yuz berdi.');
    } finally {
      setSaving(false);
    }
  };

  const priorityClass = (p: TaskPriority) => {
    switch (p) {
      case 'yuqori':
        return 'text-red-700 font-semibold';
      case 'orta':
        return 'text-amber-700 font-medium';
      case 'oddiy':
        return 'text-slate-500';
    }
  };

  const statusClass = (s: TaskStatus) => {
    switch (s) {
      case 'bajarildi':
        return 'text-emerald-700';
      case 'jarayonda':
        return 'text-amber-700';
      case 'yangi':
        return 'text-slate-700';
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
                ['all', 'Barchasi'],
                ['yangi', 'Yangi'],
                ['jarayonda', 'Jarayonda'],
                ['bajarildi', 'Bajarildi'],
              ] as Array<['all' | TaskStatus, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Muhimlik darajasi bo‘yicha filtrlash"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:border-blue-700 cursor-pointer"
          >
            <option value="all">Barcha muhimliklar</option>
            <option value="yuqori">Yuqori</option>
            <option value="orta">O‘rta</option>
            <option value="oddiy">Oddiy</option>
          </select>

          <select
            aria-label="Yo‘nalish bo‘yicha filtrlash"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | TaskCategory)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:border-blue-700 cursor-pointer"
          >
            <option value="all">Barcha yo‘nalishlar</option>
            {Object.entries(TASK_CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Topshiriq yoki mas’ul..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-700"
            />
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Topshiriq qo‘shish
          </button>
        </div>
      </div>

      {/* Tasks List / Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">Kunlik topshiriqlar topilmadi</p>
            <p className="text-xs text-slate-500">
              Yangi topshiriq qo‘shing yoki filtrlarni qayta sozlang.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Topshiriq qo‘shish
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTasks.map((task) => {
              const isLocked = task.status === 'bajarildi' && !canOverrideCompleted;
              const canDelete = canOverrideCompleted || task.createdBy === currentUid;
              const isOverdue = task.status !== 'bajarildi' && task.dueDate < today;

              return (
                <div
                  key={task.id}
                  className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-semibold ${
                          task.status === 'bajarildi' ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {task.title}
                      </h3>
                    </div>
                    {task.description && (
                      <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                        {task.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className={priorityClass(task.priority)}>
                        {TASK_PRIORITY_LABELS[task.priority]} muhimlik
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{TASK_CATEGORY_LABELS[task.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-mono tabular-nums ${
                          isOverdue ? 'text-red-700 font-semibold' : 'text-slate-700'
                        }`}
                      >
                        {formatShortDateUz(task.dueDate)}, {task.dueTime}
                        {isOverdue ? ' (muddati o‘tgan)' : ''}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700">{task.assigneeName}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`${task.title} holati`}
                      disabled={isLocked}
                      value={task.status}
                      onChange={(e) => onUpdateStatus(task.id, e.target.value as TaskStatus)}
                      className={`text-xs font-medium bg-white border border-slate-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-blue-700 disabled:opacity-50 cursor-pointer ${statusClass(
                        task.status,
                      )}`}
                    >
                      <option value="yangi">{TASK_STATUS_LABELS.yangi}</option>
                      <option value="jarayonda">{TASK_STATUS_LABELS.jarayonda}</option>
                      <option value="bajarildi">{TASK_STATUS_LABELS.bajarildi}</option>
                    </select>

                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => openEditForm(task)}
                      className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md disabled:opacity-40 transition-colors cursor-pointer"
                      title="Tahrirlash"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        title="O‘chirish"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editingId ? 'Topshiriqni tahrirlash' : 'Yangi kunlik topshiriq'}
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
                <label htmlFor="task-title" className="block text-xs font-medium text-slate-700 mb-1">
                  Topshiriq sarlavhasi
                </label>
                <input
                  id="task-title"
                  type="text"
                  required
                  maxLength={LIMITS.TASK_TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Masalan: Kechki smena oldi tarkib ko‘rigi"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div>
                <label htmlFor="task-desc" className="block text-xs font-medium text-slate-700 mb-1">
                  Batafsil tavsif (ixtiyoriy)
                </label>
                <textarea
                  id="task-desc"
                  rows={2}
                  maxLength={LIMITS.TASK_DESC_MAX}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Vazifa bo‘yicha asosiy talablar..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="task-date" className="block text-xs font-medium text-slate-700 mb-1">
                    Muddat sanasi
                  </label>
                  <input
                    id="task-date"
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="task-time" className="block text-xs font-medium text-slate-700 mb-1">
                    Muddat vaqti
                  </label>
                  <input
                    id="task-time"
                    type="time"
                    required
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="task-priority" className="block text-xs font-medium text-slate-700 mb-1">
                    Muhimlik
                  </label>
                  <select
                    id="task-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    <option value="yuqori">Yuqori</option>
                    <option value="orta">O‘rta</option>
                    <option value="oddiy">Oddiy</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="task-category" className="block text-xs font-medium text-slate-700 mb-1">
                    Yo‘nalish
                  </label>
                  <select
                    id="task-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TaskCategory)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    {Object.entries(TASK_CATEGORY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="task-assignee" className="block text-xs font-medium text-slate-700 mb-1">
                    Mas’ul xodim
                  </label>
                  <select
                    id="task-assignee"
                    required
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    <option value="">Xodimni tanlang...</option>
                    {activeOfficers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.rank} {p.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="task-status" className="block text-xs font-medium text-slate-700 mb-1">
                    Holati
                  </label>
                  <select
                    id="task-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    <option value="yangi">Yangi</option>
                    <option value="jarayonda">Jarayonda</option>
                    <option value="bajarildi">Bajarildi</option>
                  </select>
                </div>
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
