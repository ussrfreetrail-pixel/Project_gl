import {
  mockBoard,
  mockBuildings,
  mockHierarchy,
  mockNotifications,
  mockPointSnapshot,
  mockPhrases,
  mockProfile,
  mockResources,
  mockRooms,
  mockSessions,
  classLabel,
} from './mockData';
import type {
  BoardEntry,
  BoardVisibility,
  Building,
  Group,
  MockSession,
  NotificationItem,
  Phrase,
  PointSnapshot,
  ProfilePatch,
  Resource,
  ResourceDraft,
  ResourceVote,
  Room,
  ScheduleSession,
  SignUpInput,
  Specialty,
  StudentProfile,
  Td,
  Tp,
  Week,
  WeekAnchor,
  WeekState,
} from './types';
import { currentMonday, resolveCurrentWeek, toDateString } from '../utils/week';

export type AuthListener = (session: MockSession | null) => void | Promise<void>;

/**
 * The only contract screens are allowed to depend on.
 * A Backend-phase implementation can replace the mock object without touching routes.
 */
export interface CampusDataSource {
  /** Full hierarchy for one-shot UI loading; screens still filter child options by parent. */
  getClassHierarchy(): Promise<{
    specialties: Specialty[];
    groups: Group[];
    tds: Td[];
    tps: Tp[];
  }>;
  getSpecialties(): Promise<Specialty[]>;
  getGroups(specialtyId: string): Promise<Group[]>;
  getTds(groupId: string): Promise<Td[]>;
  getTps(tdId: string): Promise<Tp[]>;

  getProfile(): Promise<StudentProfile>;
  updateProfile(patch: ProfilePatch): Promise<StudentProfile>;
  getClassLabel(): Promise<string>;

  /** Saved week anchor plus the week computed from it for the current device date. */
  getWeekState(): Promise<WeekState>;
  /** Reset the anchor to the chosen week and the current Monday. */
  setWeekSelection(value: Week): Promise<WeekState>;

  getBuildings(): Promise<Building[]>;
  getRooms(buildingId: string): Promise<Room[]>;
  getSchedule(classKey: string): Promise<ScheduleSession[]>;

  getResources(): Promise<Resource[]>;
  /** Local-only UI mutations; no persistence, no server-side counting. */
  voteResource(id: string, direction: Exclude<ResourceVote, null>): Promise<Resource[]>;
  reportResource(id: string): Promise<Resource[]>;
  addResource(draft: ResourceDraft): Promise<Resource[]>;

  getPointSnapshot(): Promise<PointSnapshot>;
  getBoardSnapshot(): Promise<BoardEntry[]>;
  getBoardVisibility(): Promise<BoardVisibility>;
  setBoardVisibility(hidden: boolean): Promise<BoardVisibility>;

  getNotifications(): Promise<NotificationItem[]>;
  markNotificationRead(id: string): Promise<NotificationItem[]>;
  markAllNotificationsRead(): Promise<NotificationItem[]>;
  getPhrases(): Promise<Phrase[]>;

  /** Authentication session used by route guards and profile reads. */
  getSession(): Promise<MockSession | null>;
  signIn(email: string, password: string): Promise<MockSession>;
  signUp(input: SignUpInput): Promise<MockSession | null>;
  signOut(): Promise<void>;
  subscribeAuth(listener: AuthListener): () => void;

  /** Read-only preview: no absence is saved and no notification is sent. */
  getTeacherAbsencePreview(from: string, to: string): Promise<ScheduleSession[]>;
}

function resolveAsync<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), 40);
  });
}

function cloneProfile(profile: StudentProfile): StudentProfile {
  return {
    ...profile,
    teacherLabel: { ...profile.teacherLabel },
  };
}

function cloneResource(resource: Resource): Resource {
  return { ...resource, note: { ...resource.note } };
}

function cloneNotification(item: NotificationItem): NotificationItem {
  return { ...item, title: { ...item.title }, body: { ...item.body } };
}

let activeSession: MockSession | null = null;
let boardVisibility: BoardVisibility = { hidden: false };
let weekAnchor: WeekAnchor | null = null;

function cloneWeekState(): WeekState {
  return {
    anchor: weekAnchor ? { ...weekAnchor } : null,
    current: resolveCurrentWeek(weekAnchor),
  };
}

/**
 * In-memory mock implementation. There is deliberately no persistence,
 * no auth service, no server calculation, and no RLS logic here.
 */
export const mockCampusDataSource: CampusDataSource = {
  getClassHierarchy: () =>
    resolveAsync({
      specialties: mockHierarchy.specialties.map((item) => ({ ...item })),
      groups: mockHierarchy.groups.map((item) => ({ ...item })),
      tds: mockHierarchy.tds.map((item) => ({ ...item })),
      tps: mockHierarchy.tps.map((item) => ({ ...item })),
    }),

  getSpecialties: () => resolveAsync(mockHierarchy.specialties.map((item) => ({ ...item }))),

  getGroups: (specialtyId) =>
    resolveAsync(
      mockHierarchy.groups
        .filter((item) => item.specialtyId === specialtyId)
        .map((item) => ({ ...item })),
    ),

  getTds: (groupId) =>
    resolveAsync(
      mockHierarchy.tds.filter((item) => item.groupId === groupId).map((item) => ({ ...item })),
    ),

  getTps: (tdId) =>
    resolveAsync(
      mockHierarchy.tps.filter((item) => item.tdId === tdId).map((item) => ({ ...item })),
    ),

  getProfile: () => resolveAsync(cloneProfile(mockProfile)),

  updateProfile: (patch) => {
    Object.assign(mockProfile, patch);
    return resolveAsync(cloneProfile(mockProfile));
  },

  getClassLabel: () => resolveAsync(classLabel(mockProfile)),

  getWeekState: () => resolveAsync(cloneWeekState()),

  setWeekSelection: (value) => {
    weekAnchor = {
      value,
      anchorDate: toDateString(currentMonday()),
    };
    return resolveAsync(cloneWeekState());
  },

  getBuildings: () => resolveAsync(mockBuildings.map((item) => ({ ...item }))),

  getRooms: (buildingId) =>
    resolveAsync(
      mockRooms.filter((item) => item.buildingId === buildingId).map((item) => ({ ...item })),
    ),

  getSchedule: (classKey) => {
    const normalized = classKey.trim().toUpperCase();
    return resolveAsync(
      mockSessions.filter(
        (item) =>
          item.classLabel.startsWith('Toute la promotion') ||
          normalized.startsWith(item.classLabel.toUpperCase()),
      ),
    );
  },

  getResources: () => resolveAsync(mockResources.map(cloneResource)),

  voteResource: (id, direction) => {
    const resource = mockResources.find((item) => item.id === id);
    if (resource) {
      const previous = resource.myVote;
      const step = direction === 'up' ? 1 : -1;
      if (previous === direction) {
        resource.score -= step;
        resource.myVote = null;
      } else {
        if (previous === 'up') {
          resource.score -= 1;
        } else if (previous === 'down') {
          resource.score += 1;
        }
        resource.score += step;
        resource.myVote = direction;
      }
    }
    return resolveAsync(mockResources.map(cloneResource));
  },

  reportResource: (id) => {
    const resource = mockResources.find((item) => item.id === id);
    if (resource) {
      resource.reportedByMe = !resource.reportedByMe;
      resource.reports += resource.reportedByMe ? 1 : -1;
    }
    return resolveAsync(mockResources.map(cloneResource));
  },

  addResource: (draft) => {
    mockResources.unshift({
      id: `res-${mockResources.length + 1}-${Date.now()}`,
      title: draft.title.trim(),
      code: draft.code.trim(),
      note: { fr: draft.note.trim(), en: draft.note.trim() },
      visibility: draft.visibility,
      score: 0,
      reports: 0,
      reportedByMe: false,
      myVote: null,
      createdAt: new Date().toISOString().slice(0, 10),
      addedByMe: true,
    });
    return resolveAsync(mockResources.map(cloneResource));
  },

  getPointSnapshot: () =>
    resolveAsync({
      balance: mockPointSnapshot.balance,
      events: mockPointSnapshot.events.map((item) => ({ ...item, label: { ...item.label } })),
    }),

  getBoardSnapshot: () => resolveAsync(mockBoard.map((item) => ({ ...item }))),

  getBoardVisibility: () => resolveAsync({ ...boardVisibility }),

  setBoardVisibility: (hidden) => {
    boardVisibility = { hidden };
    return resolveAsync({ ...boardVisibility });
  },

  getNotifications: () => resolveAsync(mockNotifications.map(cloneNotification)),

  markNotificationRead: (id) => {
    const item = mockNotifications.find((entry) => entry.id === id);
    if (item) {
      item.read = true;
    }
    return resolveAsync(mockNotifications.map(cloneNotification));
  },

  markAllNotificationsRead: () => {
    mockNotifications.forEach((item) => {
      item.read = true;
    });
    return resolveAsync(mockNotifications.map(cloneNotification));
  },

  getPhrases: () => resolveAsync(mockPhrases.map((item) => ({ ...item }))),

  getSession: () => resolveAsync(activeSession ? { ...activeSession } : null),

  signIn: (email, _password) => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return Promise.reject(new Error('invalid_email'));
    }
    activeSession = {
      id: 'mock-session-1',
      role: 'student',
      displayName: mockProfile.name,
      classKey: classLabel(mockProfile),
    };
    return resolveAsync({ ...activeSession });
  },

  signUp: (input) => {
    activeSession = {
      id: 'mock-session-1',
      role: 'student',
      displayName: input.email.split('@')[0],
      classKey: classLabel({
        specialtyId: input.specialtyId,
        groupId: input.groupId,
        tdId: input.tdId,
        tpId: input.tpId,
      }),
    };
    return resolveAsync({ ...activeSession });
  },

  signOut: () => {
    activeSession = null;
    return resolveAsync(undefined);
  },

  subscribeAuth: () => () => undefined,

  getTeacherAbsencePreview: (from, to) =>
    resolveAsync(
      mockSessions.filter((item) => item.date >= from && item.date <= to),
    ),
};
