import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export interface SavedFile {
  /** Where the user can find it, for display. */
  location: string;
  uri: string | null;
}

/**
 * Save a text file. On Android it goes to Documents/BurnoutCare (falls back to app storage
 * if the device refuses); in a browser it downloads.
 */
export async function saveTextFile(name: string, text: string, mime = 'application/json'): Promise<SavedFile> {
  if (!Capacitor.isNativePlatform()) {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return { location: 'your Downloads folder', uri: null };
  }
  const path = `BurnoutCare/${name}`;
  try {
    const r = await Filesystem.writeFile({ path, data: text, directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true });
    return { location: `Documents/${path}`, uri: r.uri };
  } catch {
    const r = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8, recursive: true });
    return { location: 'app storage (use Share to keep a copy)', uri: r.uri };
  }
}

/** Open the Android share sheet for a saved file. The user decides where it goes. */
export async function shareFile(uri: string, title: string): Promise<boolean> {
  try {
    await Share.share({ title, files: [uri], dialogTitle: title });
    return true;
  } catch {
    return false;
  }
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result ?? ''));
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}
