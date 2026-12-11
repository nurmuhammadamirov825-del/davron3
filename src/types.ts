import type { Timestamp } from 'firebase/firestore';

export type ShiftType = 'kunduzgi' | 'tungi' | 'sutkalik';
export type ShiftStatus = 'rejalashtirilgan' | 'navbatda' | 'yakunlangan' | 'almashtirilgan';

export type TaskPriority = 'yuqori' | 'orta' | 'oddiy';
export type TaskCategory = 'profilaktika' | 'nazorat' | 'hujjat' | 'texnik' | 'yigilish';
export type TaskStatus = 'yangi' | 'jarayonda' | 'bajarildi';

export type NoticeCategory = 'yoriqnoma' | 'jadval' | 'texnik' | 'umumiy';
export type MemberRole = 'commander' | 'duty_officer' | 'officer';

export type ActiveTab = 'overview' | 'shifts' | 'tasks' | 'notices';

export interface UserProfile {
  uid: string;
  displayName: string;
  activeUnitId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Unit {
  id: string;
  name: string;
  code: string;
  departmentType: string;
  ownerId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UnitMember {
  id: string;
  uid: string;
  unitId: string;
  role: MemberRole;
  displayName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Personnel {
  id: string;
  unitId: string;
  fullName: string;
  rank: string;
  position: string;
  callsign: string;
  active: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Shift {
  id: string;
  unitId: string;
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
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DailyTask {
  id: string;
  unitId: string;
  title: string;
  description: string;
  dueDate: string;
  dueTime: string;
  priority: TaskPriority;
  category: TaskCategory;
  assigneeId: string;
  assigneeName: string;
  status: TaskStatus;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Notice {
  id: string;
  unitId: string;
  title: string;
  content: string;
  category: NoticeCategory;
  pinned: boolean;
  authorId: string;
  authorName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const SHIFT_TYPE_LABELS: Record<ShiftType, string> = {
  kunduzgi: 'Kunduzgi smena',
  tungi: 'Tungi smena',
  sutkalik: 'Sutkalik navbatchilik',
};

export const SHIFT_STATUS_LABELS: Record<ShiftStatus, string> = {
  rejalashtirilgan: 'Rejalashtirilgan',
  navbatda: 'Navbatda',
  yakunlangan: 'Yakunlangan',
  almashtirilgan: 'Almashtirilgan',
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  yuqori: 'Yuqori',
  orta: 'O‘rta',
  oddiy: 'Oddiy',
};

export const TASK_CATEGORY_LABELS: Record<TaskCategory, string> = {
  profilaktika: 'Profilaktika',
  nazorat: 'Nazorat',
  hujjat: 'Hujjat ishi',
  texnik: 'Texnik ta’minot',
  yigilish: 'Yig‘ilish / Yo‘riqnoma',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  yangi: 'Yangi',
  jarayonda: 'Jarayonda',
  bajarildi: 'Bajarildi',
};

export const NOTICE_CATEGORY_LABELS: Record<NoticeCategory, string> = {
  yoriqnoma: 'Yo‘riqnoma',
  jadval: 'Jadval o‘zgarishi',
  texnik: 'Texnik eslatma',
  umumiy: 'Umumiy e’lon',
};
