export interface ParsedDriveImage {
  ok: true;
  fileId: string;
  displayUrl: string;
  fallbackUrl: string;
}

export interface ParsedDriveError {
  ok: false;
  error: string;
}

export type GoogleDriveParseResult = ParsedDriveImage | ParsedDriveError;

const FILE_ID_PATTERN = /^[a-zA-Z0-9_-]{10,120}$/;

/**
 * Extracts a Google Drive file ID from common sharing and direct URL formats.
 */
export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname;

  // Reject Google Drive folder links explicitly
  if (host.includes('drive.google.com') && pathname.includes('/folders/')) {
    return null;
  }

  // Format 1: https://drive.google.com/file/d/<FILE_ID>/view?usp=sharing
  if (host.includes('drive.google.com')) {
    const fileMatch = pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch && FILE_ID_PATTERN.test(fileMatch[1])) {
      return fileMatch[1];
    }

    // Format 2: https://drive.google.com/open?id=<FILE_ID>
    // Format 3: https://drive.google.com/uc?id=<FILE_ID>&export=view
    // Format 4: https://drive.google.com/thumbnail?id=<FILE_ID>&sz=w1600
    const idParam = parsed.searchParams.get('id');
    if (idParam && FILE_ID_PATTERN.test(idParam)) {
      return idParam;
    }
  }

  // Format 5: https://lh3.googleusercontent.com/d/<FILE_ID>
  if (host === 'lh3.googleusercontent.com') {
    const lhMatch = pathname.match(/^\/d\/([a-zA-Z0-9_-]+)/);
    if (lhMatch && FILE_ID_PATTERN.test(lhMatch[1])) {
      return lhMatch[1];
    }
  }

  return null;
}

export function toGoogleDriveDisplayUrl(fileId: string): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;
}

export function toGoogleDriveFallbackUrl(fileId: string): string {
  return `https://lh3.googleusercontent.com/d/${fileId}=w1600`;
}

export function parseGoogleDriveImageUrl(rawUrl: string): GoogleDriveParseResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please paste a Google Drive sharing link.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: 'Please enter a valid URL starting with https://drive.google.com/...',
    };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Google Drive link must use https://.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host.includes('drive.google.com') && host !== 'lh3.googleusercontent.com') {
    return {
      ok: false,
      error: 'This does not look like a Google Drive link. Paste a link from drive.google.com.',
    };
  }

  if (parsed.pathname.includes('/folders/')) {
    return {
      ok: false,
      error: 'Folder links cannot be displayed as images. Share an individual image file instead.',
    };
  }

  const fileId = extractGoogleDriveFileId(trimmed);
  if (!fileId) {
    return {
      ok: false,
      error:
        'Could not find a Google Drive file ID in this link. Use a link like https://drive.google.com/file/d/FILE_ID/view?usp=sharing.',
    };
  }

  return {
    ok: true,
    fileId,
    displayUrl: toGoogleDriveDisplayUrl(fileId),
    fallbackUrl: toGoogleDriveFallbackUrl(fileId),
  };
}

export function getImageSourceLabel(url: string): string {
  if (url.startsWith('/src/assets/images/')) return 'Studio Gallery';
  if (url.includes('firebasestorage.googleapis.com')) return 'Uploaded File';
  if (url.includes('drive.google.com') || url.includes('lh3.googleusercontent.com')) {
    return 'Google Drive';
  }
  return 'Image URL';
}
