// Shared design tokens — clean, clinical, premium.
export const colors = {
  primary: '#2E90FA', // light blue
  primaryDark: '#1B6FD6',
  primarySoft: '#E7F1FE',
  accent: '#5AB8FF',

  bg: '#F1F6FC',
  surface: '#FFFFFF',
  card: '#FFFFFF',

  text: '#0F2740',
  textMuted: '#5B7488',
  textFaint: '#93A6BA',

  danger: '#E5484D',
  dangerSoft: '#FDECEC',
  warning: '#B8770B',
  warningSoft: '#FFF6E5',
  success: '#2E9E5B',
  successSoft: '#E7F5EC',

  border: '#E3EBF4',
  borderStrong: '#CFDBE8',
};

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };
export const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32, xxl: 44 };

// Cross-platform elevation (iOS shadow + Android elevation).
export const shadow = {
  card: {
    shadowColor: '#0B1F2A',
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#0B1F2A',
    shadowOpacity: 0.12,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
};
