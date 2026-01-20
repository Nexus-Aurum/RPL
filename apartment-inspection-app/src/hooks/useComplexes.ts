import { useState, useCallback, useEffect } from 'react';
import { Complex } from '../types';
import { complexRepository } from '../db/repositories';

export function useComplexes() {
  const [complexes, setComplexes] = useState<Complex[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await complexRepository.getAll();
      setComplexes(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load complexes'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = useCallback(async (name: string) => {
    const newComplex = await complexRepository.create(name);
    setComplexes((prev) => [...prev, newComplex].sort((a, b) => a.name.localeCompare(b.name)));
    return newComplex;
  }, []);

  const update = useCallback(async (id: string, name: string) => {
    await complexRepository.update(id, name);
    setComplexes((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name, updated_at: Date.now() } : c))
        .sort((a, b) => a.name.localeCompare(b.name))
    );
  }, []);

  const remove = useCallback(async (id: string) => {
    await complexRepository.delete(id);
    setComplexes((prev) => prev.filter((c) => c.id !== id));
  }, []);

  return {
    complexes,
    isLoading,
    error,
    refresh,
    create,
    update,
    remove,
  };
}

export function useComplex(id: string) {
  const [complex, setComplex] = useState<Complex | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await complexRepository.getById(id);
      setComplex(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load complex'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { complex, isLoading, error, refresh };
}
