import {
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
  moveAsync,
  deleteAsync,
  readDirectoryAsync,
} from 'expo-file-system/legacy';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { v4 as uuidv4 } from 'uuid';

const PHOTOS_DIR = `${documentDirectory}photos/`;

// Ensure photos directory exists
export async function ensurePhotosDir(): Promise<void> {
  const dirInfo = await getInfoAsync(PHOTOS_DIR);
  if (!dirInfo.exists) {
    await makeDirectoryAsync(PHOTOS_DIR, { intermediates: true });
  }
}

// Save a photo from camera to permanent storage
export async function savePhoto(tempUri: string): Promise<string> {
  await ensurePhotosDir();

  // Compress and resize the image to reduce storage
  const manipulated = await manipulateAsync(
    tempUri,
    [{ resize: { width: 1200 } }], // Resize to max 1200px width
    { compress: 0.8, format: SaveFormat.JPEG }
  );

  const filename = `${uuidv4()}.jpg`;
  const newUri = `${PHOTOS_DIR}${filename}`;

  await moveAsync({
    from: manipulated.uri,
    to: newUri,
  });

  return newUri;
}

// Delete a photo from storage
export async function deletePhoto(uri: string): Promise<void> {
  try {
    const info = await getInfoAsync(uri);
    if (info.exists) {
      await deleteAsync(uri);
    }
  } catch (error) {
    console.error('Failed to delete photo:', error);
  }
}

// Get file size for a photo
export async function getPhotoSize(uri: string): Promise<number> {
  try {
    const info = await getInfoAsync(uri);
    return info.exists ? ((info as any).size || 0) : 0;
  } catch {
    return 0;
  }
}

// Clean up orphaned photos (photos not in database)
export async function cleanupOrphanedPhotos(validUris: Set<string>): Promise<void> {
  await ensurePhotosDir();

  try {
    const files = await readDirectoryAsync(PHOTOS_DIR);
    for (const file of files) {
      const uri = `${PHOTOS_DIR}${file}`;
      if (!validUris.has(uri)) {
        await deletePhoto(uri);
      }
    }
  } catch (error) {
    console.error('Failed to cleanup photos:', error);
  }
}
