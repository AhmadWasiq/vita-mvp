import React from 'react';
import { 
  TouchableOpacity, 
  Text, 
  StyleSheet, 
  ActivityIndicator, 
  StyleProp, 
  ViewStyle, 
  TextStyle,
  Animated,
  Pressable,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, SIZES, SHADOWS, GRADIENTS } from '../constants/theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'text';
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  gradient?: boolean;
};

const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  size = 'medium',
  fullWidth = false,
  disabled = false,
  loading = false,
  style,
  textStyle,
  leftIcon,
  rightIcon,
  gradient = true,
}) => {
  // Animation value for press effect
  const animatedValue = React.useRef(new Animated.Value(1)).current;
  
  const handlePressIn = () => {
    Animated.spring(animatedValue, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(animatedValue, {
      toValue: 1,
      friction: 5,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };
  
  // Get button container styles based on props
  const getContainerStyles = () => {
    const baseStyle: StyleProp<ViewStyle> = [
      styles.container,
    ];
    
    // Add variant styles
    switch (variant) {
      case 'primary':
        baseStyle.push(styles.primaryContainer);
        break;
      case 'secondary':
        baseStyle.push(styles.secondaryContainer);
        break;
      case 'outline':
        baseStyle.push(styles.outlineContainer);
        break;
      case 'ghost':
        baseStyle.push(styles.ghostContainer);
        break;
      case 'text':
        baseStyle.push(styles.textContainer);
        break;
    }
    
    // Add size styles
    switch (size) {
      case 'small':
        baseStyle.push(styles.smallContainer);
        break;
      case 'medium':
        baseStyle.push(styles.mediumContainer);
        break;
      case 'large':
        baseStyle.push(styles.largeContainer);
        break;
    }
    
    // Add fullWidth style
    if (fullWidth) {
      baseStyle.push(styles.fullWidth);
    }
    
    // Add disabled style
    if (disabled) {
      baseStyle.push(styles.disabledContainer);
    }
    
    // Add shadow based on variant
    if (variant === 'primary' || variant === 'secondary') {
      baseStyle.push(SHADOWS.small);
    }
    
    // Add custom style
    if (style) {
      baseStyle.push(style);
    }
    
    return baseStyle;
  };
  
  // Get text styles based on props
  const getTextStyles = () => {
    const baseStyle: StyleProp<TextStyle> = [styles.text];
    
    // Add variant text styles
    switch (variant) {
      case 'primary':
        baseStyle.push(styles.primaryText);
        break;
      case 'secondary':
        baseStyle.push(styles.secondaryText);
        break;
      case 'outline':
        baseStyle.push(styles.outlineText);
        break;
      case 'ghost':
        baseStyle.push(styles.ghostText);
        break;
      case 'text':
        baseStyle.push(styles.textButtonText);
        break;
    }
    
    // Add size text styles
    switch (size) {
      case 'small':
        baseStyle.push(styles.smallText);
        break;
      case 'medium':
        baseStyle.push(styles.mediumText);
        break;
      case 'large':
        baseStyle.push(styles.largeText);
        break;
    }
    
    // Add disabled text style
    if (disabled) {
      baseStyle.push(styles.disabledText);
    }
    
    // Add custom text style
    if (textStyle) {
      baseStyle.push(textStyle);
    }
    
    return baseStyle;
  };
  
  const getSpacerSize = () => {
    switch (size) {
      case 'small':
        return 4;
      case 'medium':
        return 6;
      case 'large':
        return 8;
      default:
        return 6;
    }
  };
  
  const animatedStyle = {
    transform: [{ scale: animatedValue }]
  };
  
  // Determine if we should use a gradient based on variant and gradient prop
  const shouldUseGradient = () => {
    return gradient && (variant === 'primary' || variant === 'secondary') && !disabled;
  };

  // Get gradient colors based on variant
  const getGradientColors = () => {
    if (variant === 'primary') {
      return GRADIENTS.primary;
    } else if (variant === 'secondary') {
      return GRADIENTS.secondary;
    }
    return GRADIENTS.primary;
  };

  // Button content with or without loading indicator
  const ButtonContent = () => (
    <Animated.View style={animatedStyle}>
      {loading ? (
        <ActivityIndicator 
          size={size === 'small' ? 'small' : 'small'} 
          color={variant === 'primary' ? COLORS.white : COLORS.brand} 
        />
      ) : (
        <View style={styles.contentContainer}>
          {leftIcon && <View style={{ marginRight: getSpacerSize() }}>{leftIcon}</View>}
          <Text style={getTextStyles()}>{label}</Text>
          {rightIcon && <View style={{ marginLeft: getSpacerSize() }}>{rightIcon}</View>}
        </View>
      )}
    </Animated.View>
  );

  return (
    <Pressable 
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        getContainerStyles(),
        pressed && styles.pressed
      ]}
    >
      {shouldUseGradient() ? (
        <LinearGradient
          colors={getGradientColors()}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradientContainer, 
            size === 'small' ? styles.smallContainer : 
            size === 'medium' ? styles.mediumContainer : 
            styles.largeContainer
          ]}
        >
          <ButtonContent />
        </LinearGradient>
      ) : (
        <ButtonContent />
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radius,
    overflow: 'hidden',
  },
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryContainer: {
    backgroundColor: COLORS.brand,
  },
  secondaryContainer: {
    backgroundColor: COLORS.brandGhost,
  },
  outlineContainer: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.brand,
  },
  ghostContainer: {
    backgroundColor: COLORS.gray1,
  },
  textContainer: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
  },
  smallContainer: {
    paddingVertical: SIZES.base,
    paddingHorizontal: SIZES.small,
    borderRadius: SIZES.radiusSmall,
  },
  mediumContainer: {
    paddingVertical: SIZES.small,
    paddingHorizontal: SIZES.medium,
  },
  largeContainer: {
    paddingVertical: SIZES.medium,
    paddingHorizontal: SIZES.large,
  },
  fullWidth: {
    width: '100%',
  },
  disabledContainer: {
    backgroundColor: COLORS.gray3,
    borderColor: COLORS.gray3,
  },
  pressed: {
    opacity: 0.9,
  },
  text: {
    textAlign: 'center',
  },
  primaryText: {
    ...FONTS.callout,
    color: COLORS.white,
    fontWeight: '600' as const,
  },
  secondaryText: {
    ...FONTS.callout,
    color: COLORS.brand,
    fontWeight: '600' as const,
  },
  outlineText: {
    ...FONTS.callout,
    color: COLORS.brand,
    fontWeight: '600' as const,
  },
  ghostText: {
    ...FONTS.callout,
    color: COLORS.gray8,
    fontWeight: '600' as const,
  },
  textButtonText: {
    ...FONTS.callout,
    color: COLORS.brand,
    fontWeight: '600' as const,
  },
  smallText: {
    ...FONTS.footnote,
  },
  mediumText: {
    ...FONTS.callout,
  },
  largeText: {
    ...FONTS.body,
  },
  disabledText: {
    color: COLORS.gray5,
  },
  gradientContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radius,
    overflow: 'hidden',
  },
});

export default Button; 