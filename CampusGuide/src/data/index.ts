import { type CampusDataSource } from './CampusDataSource';
import { supabaseCampusDataSource } from './supabaseCampusDataSource';

/**
 * Single replacement point for the DB-link phase.
 * Screens import `campusDataSource` only; this is the line that selects Supabase.
 */
export const campusDataSource: CampusDataSource = supabaseCampusDataSource;

export type { AuthListener, CampusDataSource } from './CampusDataSource';
export type * from './types';
