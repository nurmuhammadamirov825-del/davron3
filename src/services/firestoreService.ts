import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  DailyTask,
  MemberRole,
  Notice,
  NoticeCategory,
  Personnel,
  Shift,
  ShiftStatus,
  ShiftType,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  Unit,
  UnitMember,
  UserProfile,
} from '../types';
import { addDaysIso, getTodayIso, isValidDateStr, isValidId, isValidTimeStr, LIMITS, sanitizeText } from '../utils/validation';

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureUserProfile(uid: string, rawDisplayName: string): Promise<UserProfile> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const displayName = sanitizeText(rawDisplayName || 'Xodim', LIMITS.DISPLAY_NAME_MAX) || 'Xodim';
    const payload = {
      uid,
      displayName,
      activeUnitId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return { uid, displayName, activeUnitId: '' };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function setActiveUnitPreference(uid: string, unitId: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeUnitId: unitId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchOwnedUnits(uid: string): Promise<Unit[]> {
  const path = 'units';
  try {
    const q = query(collection(db, 'units'), where('ownerId', '==', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Unit, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUnitById(unitId: string): Promise<Unit | null> {
  if (!isValidId(unitId)) return null;
  const path = `units/${unitId}`;
  try {
    const snap = await getDoc(doc(db, 'units', unitId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Unit, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUnit(
  uid: string,
  displayName: string,
  input: { name: string; code: string; departmentType: string },
): Promise<Unit> {
  const unitId = generateDocId('unit');
  const name = sanitizeText(input.name, LIMITS.UNIT_NAME_MAX);
  const code = sanitizeText(input.code, LIMITS.UNIT_CODE_MAX);
  const departmentType = sanitizeText(input.departmentType, LIMITS.UNIT_DEPT_MAX);

  if (name.length < 2 || code.length < 2 || departmentType.length < 2) {
    throw new Error('Bo‘lim nomi, kodi va yo‘nalishini to‘liq kiriting.');
  }

  const unitPath = `units/${unitId}`;
  try {
    await setDoc(doc(db, 'units', unitId), {
      name,
      code,
      departmentType,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'units', unitId, 'members', uid), {
      uid,
      unitId,
      role: 'commander' as MemberRole,
      displayName: sanitizeText(displayName || 'Bo‘lim boshlig‘i', LIMITS.DISPLAY_NAME_MAX) || 'Bo‘lim boshlig‘i',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setActiveUnitPreference(uid, unitId);

    return {
      id: unitId,
      name,
      code,
      departmentType,
      ownerId: uid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, unitPath);
  }
}

export async function createDemoUnit(uid: string, displayName: string): Promise<Unit> {
  const unit = await createUnit(uid, displayName, {
    name: '4-sonli IIB Navbatchilik qismi',
    code: 'IIB-04',
    departmentType: 'Huquqbuzarliklar profilaktikasi va navbatchilik',
  });

  const today = getTodayIso();
  const tomorrow = addDaysIso(today, 1);

  const officers = [
    { id: generateDocId('pers'), fullName: 'Azizbek Karimov', rank: 'Mayor', position: 'Katta tezkor navbatchi', callsign: 'N-101' },
    { id: generateDocId('pers'), fullName: 'Sardorbek Tursunov', rank: 'Kapitan', position: 'Profilaktika inspektori', callsign: 'P-204' },
    { id: generateDocId('pers'), fullName: 'Javohir Rakhimov', rank: 'Katta leytenant', position: 'Navbatchi yordamchisi', callsign: 'N-102' },
    { id: generateDocId('pers'), fullName: 'Dilshodbek Alimov', rank: 'Leytenant', position: 'PPX guruhi katta xodimi', callsign: 'X-308' },
    { id: generateDocId('pers'), fullName: 'Boburmirzo Qodirov', rank: 'Katta serjant', position: 'Nazorat punkti xodimi', callsign: 'K-012' },
  ];

  const batch = writeBatch(db);

  for (const off of officers) {
    const ref = doc(db, 'units', unit.id, 'personnel', off.id);
    batch.set(ref, {
      unitId: unit.id,
      fullName: off.fullName,
      rank: off.rank,
      position: off.position,
      callsign: off.callsign,
      active: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const sampleShifts: Array<{
    date: string;
    shiftType: ShiftType;
    startTime: string;
    endTime: string;
    postName: string;
    officer: (typeof officers)[number];
    status: ShiftStatus;
    notes: string;
  }> = [
    {
      date: today,
      shiftType: 'sutkalik',
      startTime: '08:00',
      endTime: '08:00',
      postName: 'Asosiy navbatchilik qismi',
      officer: officers[0],
      status: 'navbatda',
      notes: 'Aloqa vositalari va navbatchilik jurnali qabul qilingan.',
    },
    {
      date: today,
      shiftType: 'kunduzgi',
      startTime: '08:00',
      endTime: '20:00',
      postName: 'Nazorat-o‘tkazish punkti №1',
      officer: officers[4],
      status: 'navbatda',
      notes: 'Kirish-chiqish tartibi nazorati.',
    },
    {
      date: today,
      shiftType: 'kunduzgi',
      startTime: '09:00',
      endTime: '18:00',
      postName: '1-sektordagi profilaktik aylanish',
      officer: officers[1],
      status: 'navbatda',
      notes: 'Mahalla tayanch punktida fuqarolar qabuli 14:00 da.',
    },
    {
      date: today,
      shiftType: 'tungi',
      startTime: '20:00',
      endTime: '08:00',
      postName: 'Markaziy ko‘cha patrul yo‘nalishi',
      officer: officers[3],
      status: 'rejalashtirilgan',
      notes: 'Yo‘riqnoma 19:30 da bo‘lib o‘tadi.',
    },
    {
      date: tomorrow,
      shiftType: 'sutkalik',
      startTime: '08:00',
      endTime: '08:00',
      postName: 'Asosiy navbatchilik qismi',
      officer: officers[2],
      status: 'rejalashtirilgan',
      notes: 'Navbat almashinuvi 07:45 da.',
    },
  ];

  for (const s of sampleShifts) {
    const ref = doc(db, 'units', unit.id, 'shifts', generateDocId('shf'));
    batch.set(ref, {
      unitId: unit.id,
      date: s.date,
      shiftType: s.shiftType,
      startTime: s.startTime,
      endTime: s.endTime,
      postName: s.postName,
      officerId: s.officer.id,
      officerName: s.officer.fullName,
      officerRank: s.officer.rank,
      status: s.status,
      notes: s.notes,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const sampleTasks: Array<{
    title: string;
    description: string;
    dueDate: string;
    dueTime: string;
    priority: TaskPriority;
    category: TaskCategory;
    assignee: (typeof officers)[number];
    status: TaskStatus;
  }> = [
    {
      title: 'Kechki smena oldi yo‘riqnomasi va tarkib ko‘rigi',
      description: 'Tungi navbatchilikka chiqadigan guruhlarning xizmat kiyimi va aloqa vositalarini tekshirish.',
      dueDate: today,
      dueTime: '19:30',
      priority: 'yuqori',
      category: 'yigilish',
      assignee: officers[0],
      status: 'jarayonda',
    },
    {
      title: 'Aloqa radiostansiyalari zaxira batareyalarini tekshirish',
      description: 'Barcha portativ radiostansiyalarni to‘liq quvvatlash va ro‘yxat bo‘yicha topshirish.',
      dueDate: today,
      dueTime: '16:00',
      priority: 'orta',
      category: 'texnik',
      assignee: officers[2],
      status: 'yangi',
    },
    {
      title: 'Haftalik navbatchilik grafigi loyihasini kelishish',
      description: 'Kelgusi hafta uchun ta’til va o‘quv mashg‘ulotlarini inobatga olib jadvalni yangilash.',
      dueDate: tomorrow,
      dueTime: '11:00',
      priority: 'orta',
      category: 'hujjat',
      assignee: officers[0],
      status: 'yangi',
    },
    {
      title: '1-sektor hududidagi savdo obyektlari tungi yoritilishini o‘rganish',
      description: 'Kameralar va tashqi yoritish holati bo‘yicha profilaktik xulosa tayyorlash.',
      dueDate: today,
      dueTime: '17:30',
      priority: 'oddiy',
      category: 'profilaktika',
      assignee: officers[1],
      status: 'bajarildi',
    },
  ];

  for (const t of sampleTasks) {
    const ref = doc(db, 'units', unit.id, 'tasks', generateDocId('tsk'));
    batch.set(ref, {
      unitId: unit.id,
      title: t.title,
      description: t.description,
      dueDate: t.dueDate,
      dueTime: t.dueTime,
      priority: t.priority,
      category: t.category,
      assigneeId: t.assignee.id,
      assigneeName: `${t.assignee.rank} ${t.assignee.fullName}`,
      status: t.status,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const sampleNotices: Array<{
    title: string;
    content: string;
    category: NoticeCategory;
    pinned: boolean;
  }> = [
    {
      title: 'Smena almashinuvi tartibi bo‘yicha eslatma',
      content: 'Navbatchilikni topshirish va qabul qilish belgilangan vaqtdan 15 daqiqa oldin bo‘lim navbatchilik xonasida amalga oshiriladi. Xizmat vositalari ro‘yxat asosida tekshiriladi.',
      category: 'yoriqnoma',
      pinned: true,
    },
    {
      title: 'Radiostansiya kanallari profilaktikasi',
      content: 'Bugun soat 15:00 dan 15:30 gacha asosiy aloqa tayanch stansiyasida texnik ko‘rik o‘tkaziladi. Shu vaqt oralig‘ida zaxira 2-kanaldan foydalaniladi.',
      category: 'texnik',
      pinned: false,
    },
    {
      title: 'Shanba kungi jismoniy tayyorgarlik mashg‘uloti',
      content: 'Shaxsiy tarkib uchun jismoniy tayyorgarlik mashg‘uloti soat 07:30 da sport maydonchasida boshlanadi. Smenada bo‘lgan xodimlar bundan mustasno.',
      category: 'jadval',
      pinned: false,
    },
  ];

  for (const n of sampleNotices) {
    const ref = doc(db, 'units', unit.id, 'notices', generateDocId('ntc'));
    batch.set(ref, {
      unitId: unit.id,
      title: n.title,
      content: n.content,
      category: n.category,
      pinned: n.pinned,
      authorId: uid,
      authorName: sanitizeText(displayName || 'Bo‘lim boshlig‘i', LIMITS.DISPLAY_NAME_MAX) || 'Bo‘lim boshlig‘i',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `units/${unit.id}`);
  }

  return unit;
}

export function subscribeUnitPersonnel(
  unitId: string,
  onData: (items: Personnel[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = `units/${unitId}/personnel`;
  const q = query(
    collection(db, 'units', unitId, 'personnel'),
    where('unitId', '==', unitId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Personnel, 'id'>) }));
      list.sort((a, b) => a.fullName.localeCompare(b.fullName, 'uz'));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeUnitShifts(
  unitId: string,
  onData: (items: Shift[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = `units/${unitId}/shifts`;
  const q = query(
    collection(db, 'units', unitId, 'shifts'),
    where('unitId', '==', unitId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Shift, 'id'>) }));
      list.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeUnitTasks(
  unitId: string,
  onData: (items: DailyTask[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = `units/${unitId}/tasks`;
  const q = query(
    collection(db, 'units', unitId, 'tasks'),
    where('unitId', '==', unitId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DailyTask, 'id'>) }));
      list.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.dueTime.localeCompare(b.dueTime));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeUnitNotices(
  unitId: string,
  onData: (items: Notice[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = `units/${unitId}/notices`;
  const q = query(
    collection(db, 'units', unitId, 'notices'),
    where('unitId', '==', unitId),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Notice, 'id'>) }));
      list.sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        const aSec = a.createdAt?.seconds ?? 0;
        const bSec = b.createdAt?.seconds ?? 0;
        return bSec - aSec;
      });
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeUnitMembers(
  unitId: string,
  onData: (items: UnitMember[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = `units/${unitId}/members`;
  const q = query(
    collection(db, 'units', unitId, 'members'),
    where('unitId', '==', unitId),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UnitMember, 'id'>) }));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function addPersonnel(
  unitId: string,
  uid: string,
  input: { fullName: string; rank: string; position: string; callsign: string },
): Promise<void> {
  const personId = generateDocId('pers');
  const path = `units/${unitId}/personnel/${personId}`;
  const fullName = sanitizeText(input.fullName, LIMITS.FULL_NAME_MAX);
  const rank = sanitizeText(input.rank, LIMITS.RANK_MAX);
  const position = sanitizeText(input.position, LIMITS.POSITION_MAX);
  const callsign = sanitizeText(input.callsign, LIMITS.CALLSIGN_MAX);

  if (fullName.length < 2 || rank.length < 2 || position.length < 2 || callsign.length < 1) {
    throw new Error('Xodim ma’lumotlari to‘liq emas.');
  }

  try {
    await setDoc(doc(db, 'units', unitId, 'personnel', personId), {
      unitId,
      fullName,
      rank,
      position,
      callsign,
      active: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function togglePersonnelActive(unitId: string, personId: string, active: boolean): Promise<void> {
  const path = `units/${unitId}/personnel/${personId}`;
  try {
    await updateDoc(doc(db, 'units', unitId, 'personnel', personId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePersonnel(unitId: string, personId: string): Promise<void> {
  const path = `units/${unitId}/personnel/${personId}`;
  try {
    await deleteDoc(doc(db, 'units', unitId, 'personnel', personId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addUnitMember(
  unitId: string,
  input: { uid: string; displayName: string; role: MemberRole },
): Promise<void> {
  const targetUid = sanitizeText(input.uid, 128);
  const displayName = sanitizeText(input.displayName, LIMITS.DISPLAY_NAME_MAX);
  if (!isValidId(targetUid) || displayName.length < 1) {
    throw new Error('Foydalanuvchi UID va ismi to‘g‘ri kiritilishi shart.');
  }
  const path = `units/${unitId}/members/${targetUid}`;
  try {
    await setDoc(doc(db, 'units', unitId, 'members', targetUid), {
      uid: targetUid,
      unitId,
      role: input.role,
      displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeUnitMember(unitId: string, memberUid: string): Promise<void> {
  const path = `units/${unitId}/members/${memberUid}`;
  try {
    await deleteDoc(doc(db, 'units', unitId, 'members', memberUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveShift(
  unitId: string,
  uid: string,
  input: {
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
  },
): Promise<void> {
  const postName = sanitizeText(input.postName, LIMITS.POST_NAME_MAX);
  const officerName = sanitizeText(input.officerName, LIMITS.FULL_NAME_MAX);
  const officerRank = sanitizeText(input.officerRank, LIMITS.RANK_MAX);
  const notes = sanitizeText(input.notes, LIMITS.SHIFT_NOTES_MAX);

  if (
    !isValidDateStr(input.date) ||
    !isValidTimeStr(input.startTime) ||
    !isValidTimeStr(input.endTime) ||
    postName.length < 2 ||
    !isValidId(input.officerId) ||
    officerName.length < 2 ||
    officerRank.length < 2
  ) {
    throw new Error('Smena maydonlarini to‘g‘ri to‘ldiring.');
  }

  if (input.id) {
    const path = `units/${unitId}/shifts/${input.id}`;
    try {
      await updateDoc(doc(db, 'units', unitId, 'shifts', input.id), {
        date: input.date,
        shiftType: input.shiftType,
        startTime: input.startTime,
        endTime: input.endTime,
        postName,
        officerId: input.officerId,
        officerName,
        officerRank,
        status: input.status,
        notes,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  const shiftId = generateDocId('shf');
  const path = `units/${unitId}/shifts/${shiftId}`;
  try {
    await setDoc(doc(db, 'units', unitId, 'shifts', shiftId), {
      unitId,
      date: input.date,
      shiftType: input.shiftType,
      startTime: input.startTime,
      endTime: input.endTime,
      postName,
      officerId: input.officerId,
      officerName,
      officerRank,
      status: input.status,
      notes,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateShiftStatus(
  unitId: string,
  shiftId: string,
  status: ShiftStatus,
): Promise<void> {
  const path = `units/${unitId}/shifts/${shiftId}`;
  try {
    await updateDoc(doc(db, 'units', unitId, 'shifts', shiftId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteShift(unitId: string, shiftId: string): Promise<void> {
  const path = `units/${unitId}/shifts/${shiftId}`;
  try {
    await deleteDoc(doc(db, 'units', unitId, 'shifts', shiftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTask(
  unitId: string,
  uid: string,
  input: {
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
  },
): Promise<void> {
  const title = sanitizeText(input.title, LIMITS.TASK_TITLE_MAX);
  const description = sanitizeText(input.description, LIMITS.TASK_DESC_MAX);
  const assigneeName = sanitizeText(input.assigneeName, LIMITS.FULL_NAME_MAX);

  if (
    title.length < 2 ||
    !isValidDateStr(input.dueDate) ||
    !isValidTimeStr(input.dueTime) ||
    !isValidId(input.assigneeId) ||
    assigneeName.length < 2
  ) {
    throw new Error('Topshiriq maydonlarini to‘liq kiriting.');
  }

  if (input.id) {
    const path = `units/${unitId}/tasks/${input.id}`;
    try {
      await updateDoc(doc(db, 'units', unitId, 'tasks', input.id), {
        title,
        description,
        dueDate: input.dueDate,
        dueTime: input.dueTime,
        priority: input.priority,
        category: input.category,
        assigneeId: input.assigneeId,
        assigneeName,
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  const taskId = generateDocId('tsk');
  const path = `units/${unitId}/tasks/${taskId}`;
  try {
    await setDoc(doc(db, 'units', unitId, 'tasks', taskId), {
      unitId,
      title,
      description,
      dueDate: input.dueDate,
      dueTime: input.dueTime,
      priority: input.priority,
      category: input.category,
      assigneeId: input.assigneeId,
      assigneeName,
      status: input.status,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskStatus(
  unitId: string,
  taskId: string,
  status: TaskStatus,
): Promise<void> {
  const path = `units/${unitId}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'units', unitId, 'tasks', taskId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(unitId: string, taskId: string): Promise<void> {
  const path = `units/${unitId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'units', unitId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveNotice(
  unitId: string,
  uid: string,
  authorName: string,
  input: {
    id?: string;
    title: string;
    content: string;
    category: NoticeCategory;
    pinned: boolean;
  },
): Promise<void> {
  const title = sanitizeText(input.title, LIMITS.NOTICE_TITLE_MAX);
  const content = sanitizeText(input.content, LIMITS.NOTICE_CONTENT_MAX);
  const cleanAuthor = sanitizeText(authorName || 'Bo‘lim xodimi', LIMITS.DISPLAY_NAME_MAX) || 'Bo‘lim xodimi';

  if (title.length < 2 || content.length < 2) {
    throw new Error('E’lon sarlavhasi va matnini kiriting.');
  }

  if (input.id) {
    const path = `units/${unitId}/notices/${input.id}`;
    try {
      await updateDoc(doc(db, 'units', unitId, 'notices', input.id), {
        title,
        content,
        category: input.category,
        pinned: input.pinned,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  const noticeId = generateDocId('ntc');
  const path = `units/${unitId}/notices/${noticeId}`;
  try {
    await setDoc(doc(db, 'units', unitId, 'notices', noticeId), {
      unitId,
      title,
      content,
      category: input.category,
      pinned: input.pinned,
      authorId: uid,
      authorName: cleanAuthor,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleNoticePinned(
  unitId: string,
  noticeId: string,
  pinned: boolean,
): Promise<void> {
  const path = `units/${unitId}/notices/${noticeId}`;
  try {
    await updateDoc(doc(db, 'units', unitId, 'notices', noticeId), {
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNotice(unitId: string, noticeId: string): Promise<void> {
  const path = `units/${unitId}/notices/${noticeId}`;
  try {
    await deleteDoc(doc(db, 'units', unitId, 'notices', noticeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
