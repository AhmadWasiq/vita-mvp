import React, { ReactNode } from 'react';
import { 
  View, 
  StyleSheet, 
  StyleProp, 
  ViewStyle,
  TouchableOpacity,
  Animated
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SIZES, SHADOWS, GRADIENTS } from '../constants/theme';

type CardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  elevation?: 'flat' | 'raised' | 'high';
  padding?: 'none' | 'small' | 'medium' | 'large';
  borderRadius?: 'none' | 'small' | 'medium' | 'large';
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  fullWidth?: boolean;
  gradient?: keyof typeof GRADIENTS | false;
};

const Card: React.FC<CardProps> = ({
  children,
  style,
  onPress,
  elevation = 'raised',
  padding = 'medium',
  borderRadius = 'medium',
  backgroundColor = COLORS.white,
  borderColor,
  borderWidth,
  fullWidth = false,
  gradient = false,
}) => {
  // Get shadow based on elevation
  const getShadowStyle = () => {
    switch (elevation) {
      case 'flat':
        return {};
      case 'raised':
        return SHADOWS.small;
      case 'high':
        return SHADOWS.medium;
      default:
        return SHADOWS.small;
    }
  };

  // Get padding based on size
  const getPaddingStyle = () => {
    switch (padding) {
      case 'none':
        return { padding: 0 };
      case 'small':
        return { padding: SIZES.small };
      case 'medium':
        return { padding: SIZES.medium };
      case 'large':
        return { padding: SIZES.large };
      default:
        return { padding: SIZES.medium };
    }
  };

  // Get border radius based on size
  const getBorderRadiusStyle = () => {
    switch (borderRadius) {
      case 'none':
        return { borderRadius: 0 };
      case 'small':
        return { borderRadius: SIZES.radiusSmall };
      case 'medium':
        return { borderRadius: SIZES.radius };
      case 'large':
        return { borderRadius: SIZES.radiusLarge };
      default:
        return { borderRadius: SIZES.radius };
    }
  };

  // Combine all styles
  const cardStyle = [
    styles.container,
    getShadowStyle(),
    getPaddingStyle(),
    getBorderRadiusStyle(),
    !gradient && { backgroundColor }, // Only apply backgroundColor if not using gradient
    borderColor && borderWidth ? { borderColor, borderWidth } : null,
    fullWidth ? { width: '100%' } : null,
    style,
  ];

  // Create card content
  const CardContent = () => {
    if (gradient && GRADIENTS[gradient]) {
      const gradientColors = GRADIENTS[gradient];
      return (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[cardStyle, { padding: 0 }]}
        >
          <View style={getPaddingStyle()}>
            {children}
          </View>
        </LinearGradient>
      );
    }
    
    return (
      <View style={cardStyle}>
        {children}
      </View>
    );
  };

  // If card is pressable, wrap in TouchableOpacity
  if (onPress) {
    return (
      <TouchableOpacity
        style={gradient ? { borderRadius: getBorderRadiusStyle().borderRadius } : cardStyle}
        onPress={onPress}
        activeOpacity={0.9}
      >
        <CardContent />
      </TouchableOpacity>
    );
  }

  // Otherwise, return content directly
  return <CardContent />;
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
});

export default Card; 