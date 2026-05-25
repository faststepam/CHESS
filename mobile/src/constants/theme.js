export const colors = {
  midnight: '#020617',
  void: '#060b13',
  panelTop: 'rgba(14, 19, 29, 0.94)',
  panelBottom: 'rgba(7, 11, 18, 0.9)',
  panelSoftTop: 'rgba(18, 25, 37, 0.88)',
  panelSoftBottom: 'rgba(10, 15, 24, 0.82)',
  line: 'rgba(255,255,255,0.1)',
  text: '#f8fafc',
  textSoft: '#cbd5e1',
  textMuted: '#94a3b8',
  gold: '#f2d398',
  brass: '#d4a373',
  ember: '#f97316',
  emberSoft: '#c96b2c',
  emerald: '#39c38a',
  sky: '#82a4d6',
  rose: '#ff7a7a',
  boardOuterTop: '#522213',
  boardOuterBottom: '#34120b',
  boardInnerTop: '#6b351f',
  boardInnerBottom: '#512414',
  boardOuterBorder: 'rgba(74,35,20,0.8)',
  boardInnerBorder: 'rgba(132,82,48,0.7)',
  boardGridBorder: 'rgba(123,72,43,0.7)',
  boardLight: '#d8b07a',
  boardDark: '#a56738',
  boardWhitePiece: '#f3ead8',
  boardBlackPiece: '#2a2320',
  overlay: 'rgba(2, 6, 23, 0.72)',
};

export const spacing = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 32,
};

export const radii = {
  sm: 14,
  md: 20,
  lg: 28,
  pill: 999,
};

export const shadows = {
  glow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.38,
    shadowRadius: 30,
    elevation: 18,
  },
  soft: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
};

export const highlightTones = {
  focus: {
    background: 'rgba(245, 158, 11, 0.2)',
    border: 'rgba(245, 158, 11, 0.9)',
  },
  hint: {
    background: 'rgba(242, 211, 152, 0.18)',
    border: 'rgba(242, 211, 152, 0.9)',
  },
  success: {
    background: 'rgba(57, 195, 138, 0.18)',
    border: 'rgba(57, 195, 138, 0.88)',
  },
  danger: {
    background: 'rgba(255, 122, 122, 0.18)',
    border: 'rgba(255, 122, 122, 0.88)',
  },
  info: {
    background: 'rgba(130, 164, 214, 0.2)',
    border: 'rgba(130, 164, 214, 0.88)',
  },
};

export const arrowColors = {
  gold: '#f2d398',
  ember: '#c96b2c',
  sky: '#82a4d6',
  emerald: '#39c38a',
  rose: '#ff7a7a',
};

export function createPanelBackground(soft = false) {
  return soft
    ? [colors.panelSoftTop, colors.panelSoftBottom]
    : [colors.panelTop, colors.panelBottom];
}
