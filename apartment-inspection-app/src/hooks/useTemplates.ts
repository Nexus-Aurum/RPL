import { useState, useCallback, useEffect } from 'react';
import { Template, TemplateWithAreas, TemplateArea, TemplateAreaWithItems, TemplateItem } from '../types';
import { templateRepository } from '../db/repositories';

export function useTemplates(complexId: string) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await templateRepository.getByComplexId(complexId);
      setTemplates(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load templates'));
    } finally {
      setIsLoading(false);
    }
  }, [complexId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = useCallback(async (name: string) => {
    const newTemplate = await templateRepository.create(complexId, name);
    setTemplates((prev) => [...prev, newTemplate].sort((a, b) => a.name.localeCompare(b.name)));
    return newTemplate;
  }, [complexId]);

  const update = useCallback(async (id: string, name: string) => {
    await templateRepository.update(id, name);
    setTemplates((prev) =>
      prev.map((t) => (t.id === id ? { ...t, name, updated_at: Date.now() } : t))
        .sort((a, b) => a.name.localeCompare(b.name))
    );
  }, []);

  const remove = useCallback(async (id: string) => {
    await templateRepository.delete(id);
    setTemplates((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const duplicate = useCallback(async (id: string, newName: string) => {
    const newTemplate = await templateRepository.duplicate(id, newName);
    if (newTemplate) {
      setTemplates((prev) => [...prev, newTemplate].sort((a, b) => a.name.localeCompare(b.name)));
    }
    return newTemplate;
  }, []);

  return {
    templates,
    isLoading,
    error,
    refresh,
    create,
    update,
    remove,
    duplicate,
  };
}

export function useTemplate(id: string) {
  const [template, setTemplate] = useState<TemplateWithAreas | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await templateRepository.getByIdWithAreas(id);
      setTemplate(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load template'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Area operations
  const createArea = useCallback(async (areaName: string) => {
    const newArea = await templateRepository.createArea(id, areaName);
    setTemplate((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        areas: [...prev.areas, { ...newArea, items: [] }],
      };
    });
    return newArea;
  }, [id]);

  const updateArea = useCallback(async (areaId: string, areaName: string) => {
    await templateRepository.updateArea(areaId, areaName);
    setTemplate((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        areas: prev.areas.map((a) =>
          a.id === areaId ? { ...a, area_name: areaName } : a
        ),
      };
    });
  }, []);

  const deleteArea = useCallback(async (areaId: string) => {
    await templateRepository.deleteArea(areaId);
    setTemplate((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        areas: prev.areas.filter((a) => a.id !== areaId),
      };
    });
  }, []);

  return {
    template,
    isLoading,
    error,
    refresh,
    createArea,
    updateArea,
    deleteArea,
  };
}

export function useArea(id: string) {
  const [area, setArea] = useState<TemplateAreaWithItems | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await templateRepository.getAreaWithItems(id);
      setArea(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load area'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createItem = useCallback(async (itemName: string, allowMultiplePhotos: boolean = true) => {
    const newItem = await templateRepository.createItem(id, itemName, allowMultiplePhotos);
    setArea((prev) => {
      if (!prev) return prev;
      return { ...prev, items: [...prev.items, newItem] };
    });
    return newItem;
  }, [id]);

  const updateItem = useCallback(async (itemId: string, data: { item_name?: string; allow_multiple_photos?: boolean }) => {
    await templateRepository.updateItem(itemId, data);
    setArea((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((i) =>
          i.id === itemId ? { ...i, ...data } : i
        ),
      };
    });
  }, []);

  const deleteItem = useCallback(async (itemId: string) => {
    await templateRepository.deleteItem(itemId);
    setArea((prev) => {
      if (!prev) return prev;
      return { ...prev, items: prev.items.filter((i) => i.id !== itemId) };
    });
  }, []);

  return {
    area,
    isLoading,
    error,
    refresh,
    createItem,
    updateItem,
    deleteItem,
  };
}
