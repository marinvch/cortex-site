import { createTheme } from '@mui/material/styles'

// Mirrors the tokens in index.css; the dark values are Cortex View's. Text colours hold 7:1 or
// better on their surface, and no component renders text under 15px — MUI's Tooltip defaults to
// 11px, hence the override below.
export function createMuiTheme(mode: 'light' | 'dark') {
  const light = mode === 'light'
  const accent = light ? '#5a3000' : '#ffb05a'
  return createTheme({
    palette: {
      mode,
      primary: {
        main: light ? '#5a3000' : '#ffb05a',
        dark: light ? '#3f2200' : '#e8963f',
        light: light ? '#7a4100' : '#ffc98a',
        contrastText: light ? '#ffffff' : '#1a0f04',
      },
      background: {
        default: light ? '#fbf8f3' : '#17110b',
        paper: light ? '#f4efe7' : '#1f1710',
      },
      text: {
        primary: light ? '#1a1512' : '#fbf3e8',
        secondary: light ? '#3d342c' : '#eadbc6',
      },
      divider: light ? '#cfc2b0' : '#4a3a2a',
    },
    typography: {
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
      fontSize: 16,
      htmlFontSize: 16,
    },
    shape: { borderRadius: 8 },
    components: {
      MuiIconButton: {
        defaultProps: { size: 'small' },
        styleOverrides: { root: { borderRadius: 6 } },
      },
      MuiTooltip: {
        defaultProps: { arrow: true, placement: 'bottom' },
        styleOverrides: {
          tooltip: {
            fontSize: '0.9375rem',
            fontWeight: 600,
            color: light ? '#ffffff' : '#17110b',
            backgroundColor: light ? '#1a1512' : '#fbf3e8',
          },
          arrow: { color: light ? '#1a1512' : '#fbf3e8' },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            margin: '1px 10px',
            padding: '6px 12px',
            '&.Mui-selected': {
              backgroundColor: light ? 'rgba(90, 48, 0, 0.10)' : 'rgba(255, 176, 90, 0.14)',
              color: accent,
              boxShadow: `inset 3px 0 0 ${light ? '#b86e00' : '#ffb05a'}`,
              '&:hover': { backgroundColor: light ? 'rgba(90, 48, 0, 0.14)' : 'rgba(255, 176, 90, 0.2)' },
              '& .MuiListItemIcon-root': { color: accent },
            },
          },
        },
      },
      MuiListItemIcon: {
        styleOverrides: { root: { minWidth: 34, color: 'inherit' } },
      },
    },
  })
}
