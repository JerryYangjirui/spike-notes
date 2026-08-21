import { createTheme } from '@mui/material/styles';

/**
 * Subject accent colors keyed by CAIE syllabus code.
 * Math 0580 → purple, Physics 0625 → blue, Chemistry 0620 → red.
 */
export const subjectColors: Record<string, string> = {
  '0580': '#6D58FF',
  '0625': '#2D9CDB',
  '0620': '#EB5757',
};

/** Resolve an accent color for a syllabus code, falling back to brand purple. */
export const subjectColorOf = (syllabus: string): string =>
  subjectColors[syllabus] ?? '#6D58FF';

// Standard radius: 4px (compact, sharp-ish) for all surface-level components.
// Per-component overrides below. Avatar (50%) and explicit 0 are preserved where
// geometric intent differs from the standard (true circles / hard squares).
const R = 4;
const R_PILL = 4;

export const theme = createTheme({
  palette: {
    primary: {
      main: '#6D58FF',
      dark: '#4F3FD6',
      light: '#ECE9FF',
      contrastText: '#FFFFFF',
    },
    secondary: { main: '#F59E0B' },
    background: { default: '#FBF8F4', paper: '#FFFDF7' },
    text: { primary: '#1F1A2E' },
    error: { main: '#E23B3B' },
  },
  shape: { borderRadius: R },
  typography: {
    fontFamily: ['"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'].join(','),
    h1: { fontWeight: 800 },
    h2: { fontWeight: 800 },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    // Surfaces (cards / paper / dialogs) — square-ish, 4px
    MuiPaper:        { styleOverrides: { rounded: { borderRadius: R } } },
    MuiCard:         { styleOverrides: { root: { borderRadius: R } } },
    MuiDialog:       { styleOverrides: { paper: { borderRadius: R } } },
    MuiAlert:        { styleOverrides: { root: { borderRadius: R } } },
    MuiTooltip:      { styleOverrides: { tooltip: { borderRadius: R } } },
    MuiAccordion:    { styleOverrides: { rounded: { borderRadius: R } } },
    // Buttons — keep slightly squared
    MuiButton:       { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: R } } },
    MuiToggleButton: { styleOverrides: { root: { borderRadius: R, textTransform: 'none' } } },
    // Tabs (small labels — keep compact)
    MuiTab:          { styleOverrides: { root: { borderRadius: R, textTransform: 'none', minHeight: 40 } } },
    // Chip — matches standard 4px (no pill)
    MuiChip:         { styleOverrides: { root: { borderRadius: R_PILL } } },
    // Input fields — square
    MuiOutlinedInput:{ styleOverrides: { root: { borderRadius: R } } },
    MuiFilledInput:  { styleOverrides: { root: { borderRadius: R } } },
    MuiInputBase:    { styleOverrides: { root: { borderRadius: R } } },
    // List item buttons (rows in vocab book / blog list)
    MuiListItemButton: { styleOverrides: { root: { borderRadius: R } } },
  },
});

export default theme;