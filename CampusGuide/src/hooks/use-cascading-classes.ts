import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  campusDataSource,
  type ClassSelection,
  type Group,
  type Specialty,
  type Td,
  type Tp,
} from '@/data';

const emptySelection: ClassSelection = {
  specialtyId: '',
  groupId: '',
  tdId: '',
  tpId: '',
};

export function useCascadingClasses(initial?: Partial<ClassSelection>) {
  const [selection, setSelection] = useState<ClassSelection>({
    ...emptySelection,
    ...initial,
  });
  const [hierarchy, setHierarchy] = useState<{
    specialties: Specialty[];
    groups: Group[];
    tds: Td[];
    tps: Tp[];
  }>({ specialties: [], groups: [], tds: [], tps: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    campusDataSource.getClassHierarchy().then((items) => {
      if (active) {
        setHierarchy(items);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Child options are derived from the immediately preceding selection.
  const groups = useMemo(
    () => hierarchy.groups.filter((item) => item.specialtyId === selection.specialtyId),
    [hierarchy.groups, selection.specialtyId],
  );
  const tds = useMemo(
    () => hierarchy.tds.filter((item) => item.groupId === selection.groupId),
    [hierarchy.tds, selection.groupId],
  );
  const tps = useMemo(
    () => hierarchy.tps.filter((item) => item.tdId === selection.tdId),
    [hierarchy.tps, selection.tdId],
  );

  const setSpecialty = useCallback((specialtyId: string) => {
    setSelection({ specialtyId, groupId: '', tdId: '', tpId: '' });
  }, []);

  const setGroup = useCallback((groupId: string) => {
    setSelection((current) => ({ ...current, groupId, tdId: '', tpId: '' }));
  }, []);

  const setTd = useCallback((tdId: string) => {
    setSelection((current) => ({ ...current, tdId, tpId: '' }));
  }, []);

  const setTp = useCallback((tpId: string) => {
    setSelection((current) => ({ ...current, tpId }));
  }, []);

  const setAll = useCallback((next: ClassSelection) => {
    setSelection(next);
  }, []);

  return {
    selection,
    specialties: hierarchy.specialties,
    groups,
    tds,
    tps,
    loading,
    setSpecialty,
    setGroup,
    setTd,
    setTp,
    setAll,
  };
}
