import { Dimensions, Platform } from 'react-native';
const { width, height } = Dimensions.get('window');

// Modern vibrant color palette with enhanced brand focus
export const COLORS = {
  // Brand colors (primary focus) - More vibrant blues
  brand: '#0057B7',         // Primary brand blue
  brandLight: '#4285F4',    // Enhanced lighter blue for gradients
  brandLighter: '#7EA6F4',  // Even lighter blue for subtle accents
  brandDark: '#0042A3',     // Darker shade for text and accents
  brandGhost: '#E2EDFF',    // Ultra light brand color for backgrounds/cards
  
  // Vibrant secondary palette
  accent1: '#00BFA6',     // Teal accent for success states
  accent2: '#FF5C87',     // Enhanced coral/pink accent for alerts/errors
  accent3: '#FFD166',     // Yellow accent for warnings
  accent4: '#9C5FFF',     // New vibrant purple accent

  // Monochrome palette for a minimal look
  white: '#FFFFFF',
  black: '#000000',
  gray1: '#F8F9FA',       // Background gray (lightest)
  gray2: '#E9ECEF',       // Border gray (light)
  gray3: '#DEE2E6',       // Disabled gray
  gray4: '#CED4DA',       // Placeholder gray
  gray5: '#ADB5BD',       // Secondary text gray
  gray6: '#6C757D',       // Primary text gray
  gray7: '#495057',       // Heading gray
  gray8: '#343A40',       // Dark text
  gray9: '#212529',       // Nearly black

  // Function-based colors
  success: '#00BFA6',     // Success green (same as accent1)
  error: '#FF5C87',       // Enhanced error red/pink (updated accent2)
  errorLight: '#FFEBEE',  // Light error background for error messages
  warning: '#FFD166',     // Warning yellow (same as accent3)
  info: '#4285F4',        // Enhanced info blue (same as brandLight)
  
  // Additional semantics
  background: '#F8F9FA',  // App background
  card: '#FFFFFF',        // Card background
  border: '#E9ECEF',      // Border color
  notification: '#FF5C87', // Notification badge

  // Health status colors with more vibrant tones
  healthy: '#00BFA6',     // Healthy (teal)
  mild: '#FFD166',        // Mild concern (yellow)
  moderate: '#FF9F1C',    // Moderate concern (orange)
  severe: '#FF5C87',      // Severe concern (enhanced red/pink)
};

// Predefined gradients for consistent usage
export const GRADIENTS = {
  primary: ['#4285F4', '#0057B7'] as const,
  secondary: ['#7EA6F4', '#4285F4'] as const,
  success: ['#00D9BC', '#00BFA6'] as const,
  error: ['#FF7DA3', '#FF5C87'] as const,
  warning: ['#FFDF8E', '#FFD166'] as const,
  purple: ['#B991FF', '#9C5FFF'] as const,
  neutral: ['#F8F9FA', '#E9ECEF'] as const,
};

// Spacing based on 8-point grid with more modern proportions
export const SIZES = {
  // Global sizes
  base: 8,
  small: 12,
  medium: 16, 
  large: 24,
  xlarge: 32,
  xxlarge: 48,
  
  // Additional sizing for more flexibility
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  
  // Border radius (more modern, slightly rounder)
  radiusSmall: 8,
  radius: 12,
  radiusLarge: 20,
  radiusFull: 999,
  
  // Standard padding
  padding: 16,
  margin: 16,
  
  // Font sizes (slightly larger for better readability)
  largeTitle: 36,     // Large Title
  title1: 30,         // Title 1
  title2: 24,         // Title 2
  title3: 20,         // Title 3
  headline: 17,       // Headline
  body: 16,           // Body
  callout: 15,        // Callout
  subhead: 14,        // Subhead
  footnote: 13,       // Footnote
  caption: 12,        // Caption
  
  // App dimensions
  width,
  height,
};

// Font weights
const weights = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

// Modern fonts using System font
export const FONTS = {
  largeTitle: { fontFamily: 'System', fontSize: SIZES.largeTitle, fontWeight: weights.bold, letterSpacing: -0.5 },
  title1: { fontFamily: 'System', fontSize: SIZES.title1, fontWeight: weights.bold, letterSpacing: -0.5 },
  title2: { fontFamily: 'System', fontSize: SIZES.title2, fontWeight: weights.bold, letterSpacing: -0.2 },
  title3: { fontFamily: 'System', fontSize: SIZES.title3, fontWeight: weights.semibold, letterSpacing: 0 },
  headline: { fontFamily: 'System', fontSize: SIZES.headline, fontWeight: weights.semibold, letterSpacing: -0.1 },
  body: { fontFamily: 'System', fontSize: SIZES.body, fontWeight: weights.regular, letterSpacing: -0.3 },
  body3: { fontFamily: 'System', fontSize: 14, fontWeight: weights.regular, letterSpacing: -0.3 },
  callout: { fontFamily: 'System', fontSize: SIZES.callout, fontWeight: weights.regular, letterSpacing: -0.2 },
  subhead: { fontFamily: 'System', fontSize: SIZES.subhead, fontWeight: weights.regular, letterSpacing: -0.1 },
  footnote: { fontFamily: 'System', fontSize: SIZES.footnote, fontWeight: weights.regular, letterSpacing: 0 },
  caption: { fontFamily: 'System', fontSize: SIZES.caption, fontWeight: weights.regular, letterSpacing: 0 },
  
  // Bold variants
  bodyBold: { fontFamily: 'System', fontSize: SIZES.body, fontWeight: weights.semibold, letterSpacing: -0.3 },
  calloutBold: { fontFamily: 'System', fontSize: SIZES.callout, fontWeight: weights.semibold, letterSpacing: -0.2 },
  subheadBold: { fontFamily: 'System', fontSize: SIZES.subhead, fontWeight: weights.semibold, letterSpacing: -0.1 },
};

// Enhanced shadows with slightly more depth
export const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2, // for Android
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3, // for Android
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 13,
    elevation: 5, // for Android
  },
};

const appTheme = { COLORS, SIZES, FONTS, SHADOWS, GRADIENTS };

export default appTheme; 