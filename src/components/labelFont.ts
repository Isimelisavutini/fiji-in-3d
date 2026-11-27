// Font for 3D labels (drei <Text>), bundled with the app. Without it, troika-three-text
// downloads glyph data from a CDN at runtime, and the whole scene stays blank if that fails.
import labelFontUrl from '@fontsource/inter/files/inter-latin-600-normal.woff?url';

export const LABEL_FONT = labelFontUrl;
