export const colors = {
  bg_primary:   '#0F0F1A',
  bg_card:      '#1A1A2E',
  bg_elevated:  '#242444',
  bg_input:     '#16213E',
  purple:       '#5B2D8E',
  purple_light: '#7B4DB8',
  purple_dim:   '#2D1A4A',
  text_primary: '#FFFFFF',
  text_secondary:'#A0A0C0',
  text_muted:   '#606080',
  success:      '#2ECC71',
  success_dim:  '#1A4A2E',
  warning:      '#F39C12',
  blue:         '#3B82F6',
  orange:       '#E67E22',
  danger:       '#E74C3C',
  gold:         '#F5C518',
  border:       '#2A2A4A',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };
export const radius  = { sm: 8, md: 12, lg: 16, xl: 24, full: 9999 };

export const font = {
  h1: 32,
  h2: 24,
  h3: 20,
  body: 15,
  small: 13,
  tiny: 11,
};

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  glow: (c) => ({
    shadowColor: c,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 18,
    elevation: 12,
  }),
};
