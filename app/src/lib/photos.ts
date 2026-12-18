// Exercise photos: picked from the camera or gallery, cropped square by the phone, shrunk to at
// most 1600 × 1600 and kept as JPEG in the app's own storage (so deleting it from the gallery
// doesn't remove it from GymRecord). Design: features/exercise-library/02_design.md, Notes for build.
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type PhotoSource = 'camera' | 'library';

export type PickResult =
  | { status: 'picked'; uri: string }
  | { status: 'cancelled' }
  | { status: 'denied' };

const MAX_SIDE = 1600;
const PHOTO_DIR = 'photos';

export async function pickPhoto(source: PhotoSource): Promise<PickResult> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  };
  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    // Asked only when Take photo is tapped, never at app start.
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { status: 'denied' };
    result = await ImagePicker.launchCameraAsync(options);
  } else {
    // The system photo picker (Android 13+, iOS 14+) needs no permission, so the gallery is never
    // "denied"; only the camera can be.
    result = await ImagePicker.launchImageLibraryAsync(options);
  }
  if (result.canceled || !result.assets?.[0]) return { status: 'cancelled' };
  const asset = result.assets[0];
  return { status: 'picked', uri: await shrink(asset.uri, asset.width, asset.height) };
}

async function shrink(uri: string, width: number, height: number): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_SIDE) {
    context.resize(width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  return saved.uri;
}

/** Copies a picked photo into the app's storage; returns its path relative to the documents folder. */
export async function storePhoto(tempUri: string, exerciseId: number): Promise<string> {
  const dir = new Directory(Paths.document, PHOTO_DIR);
  if (!dir.exists) dir.create({ intermediates: true });
  const relative = `${PHOTO_DIR}/ex-${exerciseId}-${Date.now()}.jpg`;
  await new File(tempUri).copy(new File(Paths.document, relative));
  return relative;
}

/** The full file URI for a stored photo, for <Image>. */
export function photoUri(relative: string): string {
  return new File(Paths.document, relative).uri;
}

/** Deletes a stored photo; a file that's already gone is fine. */
export function deletePhoto(relative: string | null) {
  if (!relative) return;
  try {
    const file = new File(Paths.document, relative);
    if (file.exists) file.delete();
  } catch {
    // Leaving an unused file behind is harmless; the exercise no longer points to it.
  }
}
