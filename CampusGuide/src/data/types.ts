export type Locale = 'fr' | 'en';

export type Week = 'A' | 'B';

export type WeekAnchor = {
  value: Week;
  anchorDate: string;
};

export type WeekState = {
  anchor: WeekAnchor | null;
  current: Week;
};

export type LocalizedText = {
  fr: string;
  en: string;
};

export type Specialty = {
  id: string;
  name: LocalizedText;
};

export type Group = {
  id: string;
  specialtyId: string;
  name: string;
};

export type Td = {
  id: string;
  groupId: string;
  name: string;
};

export type Tp = {
  id: string;
  tdId: string;
  name: string;
};

export type StudentProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialtyId: string;
  groupId: string;
  tdId: string;
  tpId: string;
  teacherLabel: LocalizedText;
};

export type ProfilePatch = Partial<
  Pick<StudentProfile, 'name' | 'phone' | 'specialtyId' | 'groupId' | 'tdId' | 'tpId'>
>;

export type Building = {
  id: string;
  name: LocalizedText;
  pinX: number;
  pinY: number;
};

export type Room = {
  id: string;
  buildingId: string;
  name: string;
};

export type SessionType = 'lecture' | 'td' | 'tp';

export type ScheduleSession = {
  id: string;
  date: string;
  start: string;
  end: string;
  day: 'mon' | 'tue' | 'wed' | 'thu' | 'fri';
  week: 'A' | 'B';
  type: SessionType;
  subject: LocalizedText;
  teacherName: string;
  buildingId: string;
  roomId: string;
  classLabel: string;
  teacherAbsent: boolean;
  source: 'FSM EduPage';
  importedAt: string;
};

export type ResourceVisibility = 'myGroup' | 'myClass' | 'everyone';

export type ResourceVote = 'up' | 'down' | null;

export type Resource = {
  id: string;
  title: string;
  code: string;
  note: LocalizedText;
  visibility: ResourceVisibility;
  score: number;
  reports: number;
  reportedByMe: boolean;
  myVote: ResourceVote;
  createdAt: string;
  addedByMe: boolean;
};

export type ResourceDraft = {
  title: string;
  code: string;
  note: string;
  visibility: ResourceVisibility;
};

export type UserRole = 'student' | 'teacher';

export type MockSession = {
  id: string;
  role: UserRole;
  displayName: string;
  classKey: string;
};

export type SignUpInput = {
  email: string;
  password: string;
  phone: string;
  specialtyId: string;
  groupId: string;
  tdId: string;
  tpId: string;
  language: Locale;
};

export type BoardVisibility = {
  hidden: boolean;
};

export type PointEvent = {
  id: string;
  date: string;
  label: LocalizedText;
  points: number;
};

export type BoardEntry = {
  rank: number;
  displayName: string;
  points: number;
  isCurrentUser: boolean;
};

export type PointSnapshot = {
  balance: number;
  events: PointEvent[];
};

export type NotificationItem = {
  id: string;
  type: 'timetableChanged' | 'teacherAbsent';
  title: LocalizedText;
  body: LocalizedText;
  date: string;
  read: boolean;
};

export type Phrase = {
  fr: string;
  en: string;
};

export type ClassSelection = {
  specialtyId: string;
  groupId: string;
  tdId: string;
  tpId: string;
};
