import { useState, useCallback, useEffect } from 'react';
import {
  Inspection,
  InspectionWithRecords,
  InspectionType,
  ConditionLevel,
  InspectionRecordWithPhotos,
} from '../types';
import { inspectionRepository } from '../db/repositories';
import { savePhoto, deletePhoto as deletePhotoFile } from '../services/photoService';

export function useInspection(id: string) {
  const [inspection, setInspection] = useState<InspectionWithRecords | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await inspectionRepository.getByIdWithRecords(id);
      setInspection(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load inspection'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const updateRecord = useCallback(async (
    recordId: string,
    data: { condition_level?: ConditionLevel | null; comment?: string | null }
  ) => {
    await inspectionRepository.updateRecord(recordId, data);
    setInspection((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        records: prev.records.map((r) =>
          r.id === recordId ? { ...r, ...data, updated_at: Date.now() } : r
        ),
      };
    });
  }, []);

  const addPhoto = useCallback(async (recordId: string, tempUri: string) => {
    // Save photo to permanent storage
    const permanentUri = await savePhoto(tempUri);
    // Add to database
    const photo = await inspectionRepository.addPhoto(recordId, permanentUri);
    setInspection((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        records: prev.records.map((r) =>
          r.id === recordId ? { ...r, photos: [...r.photos, photo] } : r
        ),
      };
    });
    return photo;
  }, []);

  const deletePhoto = useCallback(async (recordId: string, photoId: string) => {
    const record = inspection?.records.find((r) => r.id === recordId);
    const photo = record?.photos.find((p) => p.id === photoId);

    if (photo) {
      await deletePhotoFile(photo.uri);
    }
    await inspectionRepository.deletePhoto(photoId);

    setInspection((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        records: prev.records.map((r) =>
          r.id === recordId
            ? { ...r, photos: r.photos.filter((p) => p.id !== photoId) }
            : r
        ),
      };
    });
  }, [inspection]);

  const complete = useCallback(async () => {
    await inspectionRepository.complete(id);
    setInspection((prev) => {
      if (!prev) return prev;
      return { ...prev, completed_at: Date.now(), updated_at: Date.now() };
    });
  }, [id]);

  const getProgress = useCallback(async () => {
    return inspectionRepository.getProgress(id);
  }, [id]);

  return {
    inspection,
    isLoading,
    error,
    refresh,
    updateRecord,
    addPhoto,
    deletePhoto,
    complete,
    getProgress,
  };
}

export function useCreateInspection() {
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const create = useCallback(async (data: {
    unit_id: string;
    template_id: string;
    inspection_type: InspectionType;
    inspector_full_name: string;
    tenant_confirmed_name: string;
  }) => {
    setIsCreating(true);
    setError(null);
    try {
      const inspection = await inspectionRepository.create(data);
      return inspection;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create inspection'));
      throw err;
    } finally {
      setIsCreating(false);
    }
  }, []);

  return { create, isCreating, error };
}

export function useInspectionProgress(id: string) {
  const [progress, setProgress] = useState<{ completed: number; total: number } | null>(null);

  const refresh = useCallback(async () => {
    const data = await inspectionRepository.getProgress(id);
    setProgress(data);
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { progress, refresh };
}
