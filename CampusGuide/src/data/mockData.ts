import type {
  BoardEntry,
  Building,
  Group,
  LocalizedText,
  NotificationItem,
  Phrase,
  PointEvent,
  Resource,
  Room,
  ScheduleSession,
  Specialty,
  StudentProfile,
  Td,
  Tp,
} from './types';

/**
 * Every value in this file is illustrative mock data for the Frontend phase.
 * It is not an official source and must never be treated as DB content.
 */

type Hierarchy = {
  specialties: Specialty[];
  groups: Group[];
  tds: Td[];
  tps: Tp[];
};

function buildHierarchy(): Hierarchy {
  const definitions: {
    specialty: Specialty;
    groups: string[];
    tdsPerGroup: number;
  }[] = [
    {
      specialty: { id: 'info', name: { fr: 'Informatique', en: 'Computer Science' } },
      groups: ['A', 'B'],
      tdsPerGroup: 2,
    },
    {
      specialty: { id: 'gestion', name: { fr: 'Gestion', en: 'Business Management' } },
      groups: ['A', 'B'],
      tdsPerGroup: 2,
    },
  ];

  const groups: Group[] = [];
  const tds: Td[] = [];
  const tps: Tp[] = [];

  for (const { specialty, groups: groupNames, tdsPerGroup } of definitions) {
    for (const groupName of groupNames) {
      const groupId = `${specialty.id}-${groupName.toLowerCase()}`;
      groups.push({ id: groupId, specialtyId: specialty.id, name: groupName });

      for (let tdIndex = 1; tdIndex <= tdsPerGroup; tdIndex += 1) {
        const tdId = `${groupId}-td${tdIndex}`;
        tds.push({ id: tdId, groupId, name: `TD${tdIndex}` });
        tps.push({
          id: `${tdId}-tp1`,
          tdId,
          name: 'TP1',
        });
        tps.push({
          id: `${tdId}-tp2`,
          tdId,
          name: 'TP2',
        });
      }
    }
  }

  return {
    specialties: definitions.map((item) => item.specialty),
    groups,
    tds,
    tps,
  };
}

export const mockHierarchy = buildHierarchy();

export const mockProfile: StudentProfile = {
  id: 'mock-student-1',
  name: 'Étudiant Démo',
  email: 'student.demo@example.invalid',
  phone: '12345678',
  specialtyId: 'info',
  groupId: 'info-a',
  tdId: 'info-a-td1',
  tpId: 'info-a-td1-tp1',
  teacherLabel: { fr: 'M. Exemple', en: 'Mr. Example' },
};

export const mockBuildings: Building[] = [
  { id: 'b-a', name: { fr: 'Bloc A', en: 'Block A' }, pinX: 28, pinY: 34 },
  { id: 'b-b', name: { fr: 'Bloc B', en: 'Block B' }, pinX: 64, pinY: 28 },
  { id: 'b-amphi', name: { fr: 'Amphithéâtre', en: 'Lecture Hall' }, pinX: 48, pinY: 68 },
];

export const mockRooms: Room[] = [
  { id: 'a101', buildingId: 'b-a', name: 'A101' },
  { id: 'a102', buildingId: 'b-a', name: 'A102' },
  { id: 'b201', buildingId: 'b-b', name: 'B201' },
  { id: 'b202', buildingId: 'b-b', name: 'B202' },
  { id: 'amp1', buildingId: 'b-amphi', name: 'AMP1' },
];

function session(
  id: string,
  classLabel: string,
  day: ScheduleSession['day'],
  week: ScheduleSession['week'],
  start: string,
  end: string,
  subject: LocalizedText,
  type: ScheduleSession['type'],
  buildingId: string,
  roomId: string,
  teacherName: string,
  teacherAbsent = false,
): ScheduleSession {
  return {
    id,
    date: `2026-12-${day === 'mon' ? '01' : day === 'tue' ? '02' : day === 'wed' ? '03' : day === 'thu' ? '04' : '05'}`,
    day,
    week,
    start,
    end,
    subject,
    type,
    teacherName,
    buildingId,
    roomId,
    classLabel,
    teacherAbsent,
    source: 'FSM EduPage',
    importedAt: '2026-11-28',
  };
}

const wholeClassLabel = 'Toute la promotion / Whole cohort';

const sharedSessions: ScheduleSession[] = [
  session(
    'shared-1',
    wholeClassLabel,
    'mon',
    'A',
    '08:00',
    '10:00',
    { fr: 'Mathématiques appliquées', en: 'Applied Mathematics' },
    'lecture',
    'b-amphi',
    'amp1',
    'M. Ben Salem',
  ),
  session(
    'shared-2',
    wholeClassLabel,
    'wed',
    'B',
    '10:00',
    '12:00',
    { fr: 'Droit et éthique', en: 'Law and Ethics' },
    'lecture',
    'b-amphi',
    'amp1',
    'Mme. Trabelsi',
  ),
];

const classSessions: ScheduleSession[] = [
  session(
    'info-a-td1-1',
    'INFO-A-TD1',
    'mon',
    'A',
    '10:00',
    '12:00',
    { fr: 'Bases de données', en: 'Databases' },
    'td',
    'b-a',
    'a101',
    'Mme. Slimi',
    true,
  ),
  session(
    'info-a-td1-2',
    'INFO-A-TD1',
    'tue',
    'A',
    '08:00',
    '10:00',
    { fr: 'Réseaux', en: 'Networks' },
    'tp',
    'b-b',
    'b201',
    'M. Karray',
  ),
  session(
    'info-a-td1-3',
    'INFO-A-TD1',
    'thu',
    'A',
    '14:00',
    '16:00',
    { fr: 'Programmation web', en: 'Web Programming' },
    'tp',
    'b-b',
    'b202',
    'Mme. Slimi',
  ),
  session(
    'info-a-td1-4',
    'INFO-A-TD1',
    'fri',
    'A',
    '09:00',
    '11:00',
    { fr: 'Systèmes d’exploitation', en: 'Operating Systems' },
    'td',
    'b-a',
    'a102',
    'M. Karray',
  ),
];

export const mockSessions: ScheduleSession[] = [...sharedSessions, ...classSessions];

export const mockResources: Resource[] = [
  {
    id: 'res-1',
    title: 'Fiche révision — Bases de données',
    code: 'DB-CHEATSHEET',
    note: { fr: 'Résumé illustratif, non officiel.', en: 'Illustrative summary, not official.' },
    visibility: 'myClass',
    score: 12,
    reports: 0,
    reportedByMe: false,
    myVote: null,
    createdAt: '2026-11-27',
    addedByMe: false,
  },
  {
    id: 'res-2',
    title: 'Lien de démonstration — Réseaux',
    code: 'NET-DEMO',
    note: { fr: 'Exemple de ressource partagée.', en: 'Example shared resource.' },
    visibility: 'everyone',
    score: 7,
    reports: 0,
    reportedByMe: false,
    myVote: null,
    createdAt: '2026-11-26',
    addedByMe: false,
  },
];

const pointEvents: PointEvent[] = [
  {
    id: 'pe-1',
    date: '2026-11-28',
    label: { fr: 'Première connexion du jour', en: 'First login of the day' },
    points: 1,
  },
  {
    id: 'pe-2',
    date: '2026-11-27',
    label: { fr: 'Ajout d’une ressource', en: 'Added a resource' },
    points: 5,
  },
];

export const mockPointSnapshot = {
  balance: 6,
  events: pointEvents,
};

export const mockBoard: BoardEntry[] = [
  { rank: 1, displayName: 'Étudiant A', points: 42, isCurrentUser: false },
  { rank: 2, displayName: 'Étudiant B', points: 37, isCurrentUser: false },
  { rank: 3, displayName: 'Étudiant Démo', points: 6, isCurrentUser: true },
];

export const mockNotifications: NotificationItem[] = [
  {
    id: 'notif-1',
    type: 'timetableChanged',
    title: { fr: 'Emploi du temps modifié', en: 'Timetable changed' },
    body: {
      fr: 'Une séance de votre classe a changé (exemple).',
      en: 'A session for your class changed (example).',
    },
    date: '2026-11-28',
    read: false,
  },
  {
    id: 'notif-2',
    type: 'teacherAbsent',
    title: { fr: 'Professeur absent', en: 'Teacher absent' },
    body: {
      fr: 'Bases de données — Mme. Slimi (exemple).',
      en: 'Databases — Ms. Slimi (example).',
    },
    date: '2026-11-27',
    read: false,
  },
  {
    id: 'notif-3',
    type: 'timetableChanged',
    title: { fr: 'Emploi du temps modifié', en: 'Timetable changed' },
    body: {
      fr: 'Import de démonstration terminé.',
      en: 'Demo import completed.',
    },
    date: '2026-11-20',
    read: true,
  },
];

export const mockPhrases: Phrase[] = [
  { fr: 'Bonjour', en: 'Hello' },
  { fr: 'Où est la salle ?', en: 'Where is the room?' },
  { fr: 'Merci', en: 'Thank you' },
];

export function classLabel(selection: {
  specialtyId: string;
  groupId: string;
  tdId: string;
  tpId: string;
}): string {
  const specialty = mockHierarchy.specialties.find((item) => item.id === selection.specialtyId);
  const group = mockHierarchy.groups.find((item) => item.id === selection.groupId);
  const td = mockHierarchy.tds.find((item) => item.id === selection.tdId);
  const tp = mockHierarchy.tps.find((item) => item.id === selection.tpId);

  return [specialty?.id.toUpperCase(), group?.name, td?.name, tp?.name]
    .filter(Boolean)
    .join('-');
}
