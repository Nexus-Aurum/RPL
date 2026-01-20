import { useState, useCallback, useEffect } from 'react';
import { Unit, UnitWithInspections } from '../types';
import { unitRepository } from '../db/repositories';

export function useUnits(complexId: string) {
  const [units, setUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await unitRepository.getByComplexId(complexId);
      setUnits(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load units'));
    } finally {
      setIsLoading(false);
    }
  }, [complexId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = useCallback(async (data: {
    unit_label: string;
    tenant_full_name?: string;
    notes?: string;
    template_id?: string;
  }) => {
    const newUnit = await unitRepository.create({
      complex_id: complexId,
      ...data,
    });
    setUnits((prev) => [...prev, newUnit].sort((a, b) => a.unit_label.localeCompare(b.unit_label)));
    return newUnit;
  }, [complexId]);

  const createBulk = useCallback(async (
    prefix: string,
    startNumber: number,
    count: number,
    templateId?: string
  ) => {
    const newUnits = await unitRepository.createBulk(complexId, prefix, startNumber, count, templateId);
    setUnits((prev) => [...prev, ...newUnits].sort((a, b) => a.unit_label.localeCompare(b.unit_label)));
    return newUnits;
  }, [complexId]);

  const update = useCallback(async (id: string, data: {
    unit_label?: string;
    tenant_full_name?: string | null;
    notes?: string | null;
    template_id?: string | null;
  }) => {
    await unitRepository.update(id, data);
    setUnits((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...data, updated_at: Date.now() } : u))
        .sort((a, b) => a.unit_label.localeCompare(b.unit_label))
    );
  }, []);

  const remove = useCallback(async (id: string) => {
    await unitRepository.delete(id);
    setUnits((prev) => prev.filter((u) => u.id !== id));
  }, []);

  const search = useCallback(async (query: string) => {
    if (!query.trim()) {
      return refresh();
    }
    setIsLoading(true);
    try {
      const data = await unitRepository.search(complexId, query);
      setUnits(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Search failed'));
    } finally {
      setIsLoading(false);
    }
  }, [complexId, refresh]);

  const assignTemplate = useCallback(async (unitIds: string[], templateId: string) => {
    await unitRepository.assignTemplateToUnits(unitIds, templateId);
    setUnits((prev) =>
      prev.map((u) =>
        unitIds.includes(u.id) ? { ...u, template_id: templateId, updated_at: Date.now() } : u
      )
    );
  }, []);

  return {
    units,
    isLoading,
    error,
    refresh,
    create,
    createBulk,
    update,
    remove,
    search,
    assignTemplate,
  };
}

export function useUnit(id: string) {
  const [unit, setUnit] = useState<UnitWithInspections | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await unitRepository.getByIdWithInspections(id);
      setUnit(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load unit'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { unit, isLoading, error, refresh };
}
