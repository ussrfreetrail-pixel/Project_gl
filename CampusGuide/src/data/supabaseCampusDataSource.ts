import type { User } from '@supabase/supabase-js';
import { strings } from '@/i18n/strings';
import { currentMonday, resolveCurrentWeek, toDateString } from '@/utils/week';
import type { AuthListener, CampusDataSource } from './CampusDataSource';
import { mockPhrases } from './mockData';
import { supabase } from './supabaseClient';
import type {
  BoardEntry,
  Building,
  Group,
  LocalizedText,
  MockSession,
  NotificationItem,
  ProfilePatch,
  Resource,
  ResourceDraft,
  Room,
  ScheduleSession,
  SignUpInput,
  Specialty,
  StudentProfile,
  Td,
  Tp,
  Week,
  WeekState,
} from './types';

type DbRow = Record<string, unknown>;

const wholeClassLabel = 'Toute la promotion / Whole cohort';
const dayCodes: ScheduleSession['day'][] = ['mon', 'tue', 'wed', 'thu', 'fri'];
const sessionTimes: [string, string][] = [
  ['08:30', '10:00'],
  ['10:15', '11:45'],
  ['12:00', '13:30'],
  ['13:45', '15:15'],
  ['15:30', '17:00'],
  ['17:15', '18:45'],
];

function asRows(value: unknown): DbRow[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((row): row is Record<string, unknown> => typeof row === 'object' && row !== null)
    .map((row) => row as DbRow);
}

function readText(row: DbRow | null | undefined, keys: string[], fallback = ''): string {
  if (!row) {
    return fallback;
  }
  for (const key of keys) {
    const value = row[key];
    if (value === null || value === undefined) {
      continue;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed) {
        return trimmed;
      }
    } else if (value instanceof Date) {
      return value.toISOString();
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
  }
  return fallback;
}

function readNumber(row: DbRow | null | undefined, keys: string[], fallback = 0): number {
  const raw = readText(row, keys);
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readBool(row: DbRow | null | undefined, keys: string[], fallback = false): boolean {
  if (!row) {
    return fallback;
  }
  for (const key of keys) {
    const value = row[key];
    if (typeof value === 'boolean') {
      return value;
    }
    if (value === 1 || value === '1' || value === 'true') {
      return true;
    }
    if (value === 0 || value === '0' || value === 'false') {
      return false;
    }
  }
  return fallback;
}

function localized(
  row: DbRow | null | undefined,
  frKeys: string[],
  enKeys: string[],
  fallback = '',
): LocalizedText {
  const fr = readText(row, frKeys, fallback);
  const en = readText(row, enKeys, fallback);
  return { fr: fr || en || fallback, en: en || fr || fallback };
}

function toDbId(value: string | null | undefined): string | number | null {
  if (value === null || value === undefined || value.trim() === '') {
    return null;
  }
  const trimmed = value.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}

function normalizeType(value: string): string {
  return value.trim().toUpperCase();
}

function normalizeWeek(value: string): Week | null {
  const normalized = value.trim().toUpperCase();
  return normalized === 'A' || normalized === 'B' ? normalized : null;
}

function normalizeSessionType(value: string): ScheduleSession['type'] {
  const normalized = value.trim().toLowerCase();
  return normalized === 'td' || normalized === 'tp' || normalized === 'lecture'
    ? normalized
    : 'lecture';
}

function normalizeVisibility(value: string): Resource['visibility'] {
  return value === 'myGroup' || value === 'myClass' || value === 'everyone'
    ? value
    : 'everyone';
}

function profileSelection(row: DbRow | null): {
  specialtyId: string;
  groupId: string;
  tdId: string;
  tpId: string;
} {
  return {
    specialtyId: readText(row, ['specialty_id']),
    groupId: readText(row, ['group_id']),
    tdId: readText(row, ['td_group_id', 'td_id']),
    tpId: readText(row, ['tp_group_id', 'tp_id']),
  };
}

type GroupKind = 'GROUP' | 'TD' | 'TP' | '';

type Hierarchy = {
  specialties: Specialty[];
  groups: Group[];
  tds: Td[];
  tps: Tp[];
};

function groupKind(row: DbRow): GroupKind {
  const raw = normalizeType(readText(row, ['type']));
  if (raw === 'GROUP' || raw === 'G') {
    return 'GROUP';
  }
  if (raw === 'TD') {
    return 'TD';
  }
  if (raw === 'TP') {
    return 'TP';
  }
  return '';
}

async function fetchRows(
  table: string,
  filters: { column: string; value: string | number | null }[] = [],
): Promise<DbRow[]> {
  let query = supabase.from(table).select('*');
  for (const filter of filters) {
    if (filter.value === null) {
      continue;
    }
    query = query.eq(filter.column, filter.value);
  }
  const { data, error } = await query;
  if (error) {
    throw error;
  }
  return asRows(data);
}

async function currentUser(): Promise<User> {
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    throw error;
  }
  if (!data.user) {
    throw new Error('not_authenticated');
  }
  return data.user;
}

async function profileRow(userId: string): Promise<DbRow | null> {
  const rows = await fetchRows('profiles', [{ column: 'id', value: userId }]);
  return rows[0] ?? null;
}

async function loadHierarchy(): Promise<Hierarchy> {
  const [specialtyRows, groupRows] = await Promise.all([
    fetchRows('specialties'),
    fetchRows('groups'),
  ]);

  const specialties: Specialty[] = specialtyRows.map((row) => ({
    id: readText(row, ['id']),
    name: localized(row, ['name', 'name_fr'], ['name_en'], readText(row, ['id'])),
  }));

  const items = groupRows.map((row) => ({
    row,
    id: readText(row, ['id']),
    specialtyId: readText(row, ['specialty_id']),
    name: readText(row, ['name', 'name_en']),
    kind: groupKind(row),
    parentTdId: readText(row, ['parent_td_id']),
    parentGroupId: readText(row, ['parent_group_id', 'group_id']),
  }));

  const byId = new Map(items.map((item) => [item.id, item]));

  const resolveSpecialtyId = (item: (typeof items)[number], depth = 0): string => {
    if (item.specialtyId) {
      return item.specialtyId;
    }
    const parentId = item.parentGroupId || item.parentTdId;
    if (!parentId || depth > 5) {
      return '';
    }
    const parent = byId.get(parentId);
    return parent ? resolveSpecialtyId(parent, depth + 1) : '';
  };

  return {
    specialties,
    groups: items
      .filter((item) => item.kind === 'GROUP')
      .map((item) => ({
        id: item.id,
        specialtyId: resolveSpecialtyId(item),
        name: item.name,
      })),
    tds: items
      .filter((item) => item.kind === 'TD')
      .map((item) => ({
        id: item.id,
        groupId: item.parentGroupId || item.parentTdId || item.specialtyId,
        name: item.name,
      })),
    tps: items
      .filter((item) => item.kind === 'TP')
      .map((item) => ({
        id: item.id,
        tdId: item.parentTdId || item.parentGroupId,
        name: item.name,
      })),
  };
}

function buildClassLabel(
  selection: { specialtyId: string; groupId: string; tdId: string; tpId: string },
  hierarchy: Hierarchy,
): string {
  const specialty = hierarchy.specialties.find((item) => item.id === selection.specialtyId);
  const group = hierarchy.groups.find((item) => item.id === selection.groupId);
  const td = hierarchy.tds.find((item) => item.id === selection.tdId);
  const tp = hierarchy.tps.find((item) => item.id === selection.tpId);
  const prefix = (specialty?.name.fr || selection.specialtyId || '').toUpperCase();
  return [prefix, group?.name, td?.name, tp?.name].filter(Boolean).join('-');
}

async function resolveSession(user: User | null): Promise<MockSession | null> {
  if (!user) {
    return null;
  }

  let row: DbRow | null = null;
  let hierarchy: Hierarchy = { specialties: [], groups: [], tds: [], tps: [] };
  try {
    row = await profileRow(user.id);
    hierarchy = await loadHierarchy();
  } catch {
    // Offline or a missing profile must not log a signed-in user out.
  }

  const metadata = (user.user_metadata ?? {}) as DbRow;
  const displayName =
    readText(row, ['full_name', 'name']) ||
    readText(metadata, ['full_name', 'name']) ||
    user.email?.split('@')[0] ||
    '';
  const role = readText(row, ['role'], 'student');

  return {
    id: user.id,
    role: role === 'teacher' ? 'teacher' : 'student',
    displayName,
    classKey: buildClassLabel(profileSelection(row), hierarchy),
  };
}

function mondayForWeek(week: Week, currentWeek: Week): Date {
  const monday = currentMonday();
  if (week === currentWeek) {
    return monday;
  }
  return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
}

function normalizeClassKey(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toUpperCase();
}

function matchesClassKey(label: string, classKey: string): boolean {
  if (label === wholeClassLabel) {
    return true;
  }
  const normalizedClassKey = normalizeClassKey(classKey);
  if (!normalizedClassKey) {
    return false;
  }
  const normalizedLabel = normalizeClassKey(label);
  return (
    normalizedLabel.startsWith(normalizedClassKey) ||
    normalizedClassKey.startsWith(normalizedLabel)
  );
}

function specialtyPrefix(
  specialtyRows: DbRow[],
  specialtyId: string,
): string {
  const row = specialtyRows.find((item) => readText(item, ['id']) === specialtyId);
  return (readText(row, ['name', 'name_en'], specialtyId) || specialtyId).toUpperCase();
}

function sessionClassLabel(row: DbRow, specialtyRows: DbRow[], groupRows: DbRow[]): string {
  const direct = readText(row, ['class_label', 'classLabel']);
  if (direct) {
    return direct;
  }

  const groupId = readText(row, ['group_id', 'scope_id']);
  const group = groupRows.find((item) => readText(item, ['id']) === groupId);
  if (!group) {
    const specialtyId = readText(row, ['specialty_id']);
    if (!specialtyId) {
      return wholeClassLabel;
    }
    return specialtyPrefix(specialtyRows, specialtyId);
  }

  const byId = (id: string): DbRow | undefined =>
    groupRows.find((item) => readText(item, ['id']) === id);

  const parentId = (item: DbRow): string =>
    readText(item, ['parent_td_id', 'parent_group_id', 'group_id', 'specialty_id']);

  const specialtyId = (item: DbRow, depth = 0): string => {
    const directId = readText(item, ['specialty_id']);
    if (directId || depth > 5) {
      return directId;
    }
    const parent = byId(parentId(item));
    return parent ? specialtyId(parent, depth + 1) : '';
  };

  const kind = groupKind(group);
  const name = readText(group, ['name', 'name_en']);
  const prefix = specialtyPrefix(specialtyRows, specialtyId(group));

  if (kind === 'GROUP') {
    return [prefix, name].filter(Boolean).join('-');
  }
  if (kind === 'TD') {
    const parent = byId(readText(group, ['parent_group_id', 'group_id', 'parent_td_id']));
    return [prefix, readText(parent, ['name', 'name_en']), name].filter(Boolean).join('-');
  }
  if (kind === 'TP') {
    const td = byId(readText(group, ['parent_td_id', 'parent_group_id']));
    const cohort = byId(readText(td, ['parent_group_id', 'group_id', 'parent_td_id']));
    return [
      prefix,
      readText(cohort, ['name', 'name_en']),
      readText(td, ['name', 'name_en']),
      name,
    ]
      .filter(Boolean)
      .join('-');
  }
  return [prefix, name].filter(Boolean).join('-');
}

async function loadScheduleRows(classKey: string): Promise<ScheduleSession[]> {
  const weekState = await getWeekState().catch(
    (): WeekState => ({ anchor: null, current: 'A' }),
  );
  const [sessionRows, teacherRows, roomRows, absenceRows, specialtyRows, groupRows] =
    await Promise.all([
      fetchRows('sessions'),
      fetchRows('teachers'),
      fetchRows('rooms'),
      fetchRows('session_absences'),
      fetchRows('specialties'),
      fetchRows('groups'),
    ]);

  const teachers = new Map(
    teacherRows.map((row) => [readText(row, ['id']), readText(row, ['name', 'full_name'])]),
  );
  const rooms = new Map(
    roomRows.map((row) => [readText(row, ['id']), readText(row, ['building_id'])]),
  );
  const absences = new Set(
    absenceRows
      .filter((row) => !readBool(row, ['cancelled']))
      .map(
        (row) =>
          `${readText(row, ['session_id'])}|${readText(row, ['absence_date']).slice(0, 10)}`,
      ),
  );

  const sessions = sessionRows.map((row, index): ScheduleSession => {
    const id = readText(row, ['id', 'import_key'], `session-${index + 1}`);
    const storedWeek = normalizeWeek(readText(row, ['week']));
    // NULL week means the session happens in both A and B.
    const week = storedWeek ?? weekState.current;
    const dayIndex = Math.min(
      4,
      Math.max(0, readNumber(row, ['day'], 1) - 1),
    ) as 0 | 1 | 2 | 3 | 4;
    const seanceIndex = Math.min(5, Math.max(0, readNumber(row, ['seance', 'slot'], 1) - 1));
    const monday = mondayForWeek(week, weekState.current);
    const dateValue = readText(row, ['date']);
    const date = dateValue ? dateValue.slice(0, 10) : toDateString(monday);
    const sessionDate = date || toDateString(monday);
    const resolvedDate = dateValue
      ? new Date(`${sessionDate}T00:00:00`)
      : new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + dayIndex);
    if (!dateValue) {
      resolvedDate.setDate(monday.getDate() + dayIndex);
    }
    const finalDate = dateValue ? sessionDate : toDateString(resolvedDate);
    const teacherId = readText(row, ['teacher_id']);
    const roomId = readText(row, ['room_id']);
    const buildingId = readText(row, ['building_id']) || rooms.get(roomId) || '';
    const classLabel = sessionClassLabel(row, specialtyRows, groupRows);

    return {
      id,
      date: finalDate,
      day: dayCodes[dayIndex],
      week,
      start: sessionTimes[seanceIndex][0],
      end: sessionTimes[seanceIndex][1],
      subject: localized(row, ['subject'], ['subject_en'], readText(row, ['id'])),
      type: normalizeSessionType(readText(row, ['type'], 'lecture')),
      teacherName: readText(row, ['teacher_name'], teachers.get(teacherId) ?? ''),
      buildingId,
      roomId,
      classLabel,
      teacherAbsent: absences.has(`${id}|${finalDate}`),
      source: 'FSM EduPage',
      importedAt: readText(row, ['imported_at', 'created_at', 'source_date']).slice(0, 10),
    };
  });

  return sessions
    .filter((session) => matchesClassKey(session.classLabel, classKey))
    .sort((a, b) => {
      const dayDiff = dayCodes.indexOf(a.day) - dayCodes.indexOf(b.day);
      return dayDiff !== 0 ? dayDiff : a.start.localeCompare(b.start);
    });
}

async function getWeekState(): Promise<WeekState> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user ?? null;
  if (!user) {
    return { anchor: null, current: 'A' };
  }
  const row = await profileRow(user.id);
  const value = normalizeWeek(readText(row, ['week_anchor_value']));
  const anchorDate = readText(row, ['week_anchor_date']);
  const anchor = value && anchorDate ? { value, anchorDate } : null;
  return { anchor, current: resolveCurrentWeek(anchor) };
}

async function mapProfile(user: User): Promise<StudentProfile> {
  const row = await profileRow(user.id);
  const selection = profileSelection(row);
  return {
    id: user.id,
    name: readText(row, ['full_name', 'name']) || user.email?.split('@')[0] || '',
    email: user.email ?? '',
    phone: readText(row, ['phone']),
    ...selection,
    teacherLabel: { fr: '', en: '' },
  };
}

/**
 * Supabase-backed implementation. Only this file and supabaseClient.ts know
 * that a backend exists; routes still use `campusDataSource` from `src/data`.
 */
export const supabaseCampusDataSource: CampusDataSource = {
  getClassHierarchy: async () => loadHierarchy(),

  getSpecialties: async () => (await loadHierarchy()).specialties,

  getGroups: async (specialtyId) =>
    (await loadHierarchy()).groups.filter((item) => item.specialtyId === specialtyId),

  getTds: async (groupId) =>
    (await loadHierarchy()).tds.filter((item) => item.groupId === groupId),

  getTps: async (tdId) =>
    (await loadHierarchy()).tps.filter((item) => item.tdId === tdId),

  getProfile: async () => mapProfile(await currentUser()),

  updateProfile: async (patch: ProfilePatch) => {
    const user = await currentUser();
    const row: DbRow = {};
    if (patch.name !== undefined) {
      row.full_name = patch.name;
    }
    if (patch.phone !== undefined) {
      row.phone = patch.phone;
    }
    if (patch.specialtyId !== undefined) {
      row.specialty_id = toDbId(patch.specialtyId);
    }
    if (patch.groupId !== undefined) {
      row.group_id = toDbId(patch.groupId);
    }
    if (patch.tdId !== undefined) {
      row.td_group_id = toDbId(patch.tdId);
    }
    if (patch.tpId !== undefined) {
      row.tp_group_id = toDbId(patch.tpId);
    }

    if (Object.keys(row).length > 0) {
      const { error } = await supabase.from('profiles').update(row).eq('id', user.id);
      if (error) {
        throw error;
      }
    }
    return mapProfile(user);
  },

  getClassLabel: async () => {
    const [profile, hierarchy] = await Promise.all([mapProfile(await currentUser()), loadHierarchy()]);
    return buildClassLabel(profile, hierarchy);
  },

  getWeekState,

  setWeekSelection: async (value) => {
    const user = await currentUser();
    const anchorDate = toDateString(currentMonday());
    const { error } = await supabase
      .from('profiles')
      .update({ week_anchor_value: value, week_anchor_date: anchorDate })
      .eq('id', user.id);
    if (error) {
      throw error;
    }
    return { anchor: { value, anchorDate }, current: resolveCurrentWeek({ value, anchorDate }) };
  },

  getBuildings: async () => {
    const rows = await fetchRows('buildings');
    return rows.map(
      (row, index): Building => ({
        id: readText(row, ['id'], `building-${index + 1}`),
        name: localized(row, ['name', 'name_fr'], ['name_en']),
        pinX: readNumber(row, ['pin_x', 'map_x', 'x', 'pos_x'], 50),
        pinY: readNumber(row, ['pin_y', 'map_y', 'y', 'pos_y'], 50),
      }),
    );
  },

  getRooms: async (buildingId) => {
    const rows = await fetchRows('rooms', [{ column: 'building_id', value: toDbId(buildingId) }]);
    return rows.map(
      (row, index): Room => ({
        id: readText(row, ['id'], `room-${index + 1}`),
        buildingId: readText(row, ['building_id'], buildingId),
        name: readText(row, ['name', 'code'], readText(row, ['id'], '')),
      }),
    );
  },

  getSchedule: async (classKey) => loadScheduleRows(classKey),

  getResources: async () => {
    const { data, error } = await supabase.rpc('get_resources');
    if (error) {
      throw error;
    }
    return asRows(data).map(
      (row, index): Resource => {
        const vote = readNumber(row, ['my_vote'], 0);
        return {
          id: readText(row, ['id'], `resource-${index + 1}`),
          title: readText(row, ['title']),
          code: readText(row, ['code', 'code_or_link']),
          note: localized(row, ['note'], ['note_en']),
          visibility: normalizeVisibility(readText(row, ['visibility'], 'everyone')),
          score: readNumber(row, ['score']),
          reports: readNumber(row, ['reports']),
          reportedByMe: readBool(row, ['reported_by_me']),
          myVote: vote === 1 ? 'up' : vote === -1 ? 'down' : null,
          createdAt: readText(row, ['created_at']).slice(0, 10),
          addedByMe: readBool(row, ['added_by_me']),
        };
      },
    );
  },

  voteResource: async (id, direction) => {
    const { error } = await supabase.rpc('vote_resource', {
      p_resource_id: toDbId(id),
      p_value: direction === 'up' ? 1 : -1,
    });
    if (error) {
      throw error;
    }
    return supabaseCampusDataSource.getResources();
  },

  reportResource: async (id) => {
    const { error } = await supabase.rpc('report_resource', { p_resource_id: toDbId(id) });
    if (error) {
      throw error;
    }
    return supabaseCampusDataSource.getResources();
  },

  addResource: async (draft: ResourceDraft) => {
    const user = await currentUser();
    const profile = await mapProfile(user);
    const scope =
      draft.visibility === 'myGroup'
        ? profile.groupId
        : draft.visibility === 'myClass'
          ? profile.tpId || profile.tdId || profile.groupId
          : '';
    const note = draft.note.trim();
    const { error } = await supabase.from('resources').insert({
      title: draft.title.trim(),
      code_or_link: draft.code.trim(),
      note,
      note_en: note,
      visibility: draft.visibility,
      scope_id: toDbId(scope),
      author_id: user.id,
      hidden: false,
      created_at: new Date().toISOString(),
    });
    if (error) {
      throw error;
    }
    return supabaseCampusDataSource.getResources();
  },

  getPointSnapshot: async () => {
    const user = await currentUser();
    const rows = await fetchRows('point_events', [{ column: 'user_id', value: user.id }]);
    const events = rows.map((row, index) => {
      const type = readText(row, ['type'], 'event');
      const label = readText(row, ['reference', 'label'], type);
      return {
        id: readText(row, ['id'], `point-${index + 1}`),
        date: readText(row, ['created_at', 'date']).slice(0, 10),
        label: { fr: label, en: label },
        points: readNumber(row, ['points']),
      };
    });
    events.sort((a, b) => b.date.localeCompare(a.date));
    return { balance: events.reduce((sum, item) => sum + item.points, 0), events };
  },

  getBoardSnapshot: async () => {
    const { data, error } = await supabase.rpc('get_board');
    if (error) {
      throw error;
    }
    return asRows(data).map(
      (row, index): BoardEntry => ({
        rank: index + 1,
        displayName: readText(row, ['display_name']),
        points: readNumber(row, ['points']),
        isCurrentUser: readBool(row, ['is_current_user']),
      }),
    );
  },

  getBoardVisibility: async () => {
    const user = await currentUser();
    const row = await profileRow(user.id);
    return { hidden: readBool(row, ['hide_from_board']) };
  },

  setBoardVisibility: async (hidden) => {
    const user = await currentUser();
    const { error } = await supabase
      .from('profiles')
      .update({ hide_from_board: hidden })
      .eq('id', user.id);
    if (error) {
      throw error;
    }
    return { hidden };
  },

  getNotifications: async () => {
    const user = await currentUser();
    const rows = await fetchRows('notifications', [{ column: 'user_id', value: user.id }]);
    const items = rows.map(
      (row, index): NotificationItem => {
        const type = readText(row, ['type']);
        const isTimetable = type === 'timetableChanged';
        return {
          id: readText(row, ['id'], `notification-${index + 1}`),
          type: isTimetable ? 'timetableChanged' : 'teacherAbsent',
          title: isTimetable
            ? { fr: strings.fr.schedule, en: strings.en.schedule }
            : { fr: strings.fr.teacherAbsent, en: strings.en.teacherAbsent },
          body: localized(row, ['message'], ['message_en']),
          date: readText(row, ['created_at']).slice(0, 10),
          read: readBool(row, ['is_read']),
        };
      },
    );
    items.sort((a, b) => b.date.localeCompare(a.date));
    return items;
  },

  markNotificationRead: async (id) => {
    const user = await currentUser();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', toDbId(id))
      .eq('user_id', user.id);
    if (error) {
      throw error;
    }
    return supabaseCampusDataSource.getNotifications();
  },

  markAllNotificationsRead: async () => {
    const user = await currentUser();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    if (error) {
      throw error;
    }
    return supabaseCampusDataSource.getNotifications();
  },

  getPhrases: async () => mockPhrases.map((item) => ({ ...item })),

  getSession: async () => {
    const { data } = await supabase.auth.getSession();
    return resolveSession(data.session?.user ?? null);
  },

  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw error;
    }
    const session = await resolveSession(data.user ?? null);
    if (!session) {
      throw new Error('sign_in_failed');
    }
    return session;
  },

  signUp: async (input: SignUpInput) => {
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.email.split('@')[0],
          phone: input.phone,
          language: input.language,
          specialty_id: toDbId(input.specialtyId),
          group_id: toDbId(input.groupId),
          td_group_id: toDbId(input.tdId),
          tp_group_id: toDbId(input.tpId),
        },
      },
    });
    if (error) {
      throw error;
    }
    return resolveSession(data.session?.user ?? null);
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw error;
    }
  },

  subscribeAuth: (listener: AuthListener) => {
    const { data } = supabase.auth.onAuthStateChange((_event, authSession) => {
      void resolveSession(authSession?.user ?? null)
        .then(listener)
        .catch(() => listener(null));
    });
    return () => data.subscription.unsubscribe();
  },

  getTeacherAbsencePreview: async (from, to) => {
    const classKey = await supabaseCampusDataSource.getClassLabel();
    const sessions = await loadScheduleRows(classKey);
    return sessions.filter((item) => item.date >= from && item.date <= to);
  },
};
