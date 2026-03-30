import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  StyleProp, 
  ViewStyle,
  Animated,
  Easing,
  useWindowDimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SIZES } from '../constants/theme';

type ErrorMessageProps = {
  message?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
  fullscreen?: boolean;
  hideRetry?: boolean;
  icon?: boolean;
};

const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message = 'Something went wrong. Please try again.',
  onRetry,
  style,
  fullscreen = false,
  hideRetry = false,
  icon = true,
}) => {
  const { width } = useWindowDimensions();
  const [animation] = React.useState(new Animated.Value(0));

  React.useEffect(() => {
    Animated.timing(animation, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, []);

  const containerStyle = [
    styles.container,
    fullscreen && styles.fullscreen,
    style,
  ];

  const iconScale = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });

  const textOpacity = animation.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [0, 0, 1],
  });

  const textTranslateY = animation.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [10, 10, 0],
  });

  const buttonOpacity = animation.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0, 0, 1],
  });

  const buttonTranslateY = animation.interpolate({
    inputRange: [0, 0.8, 1],
    outputRange: [10, 10, 0],
  });

  return (
    <View style={containerStyle}>
      {icon && (
        <Animated.View style={[styles.iconContainer, { transform: [{ scale: iconScale }] }]}>
          <Ionicons name="alert-circle" size={fullscreen ? 60 : 24} color={COLORS.error} />
        </Animated.View>
      )}
      
      <Animated.Text 
        style={[
          styles.message, 
          fullscreen && styles.fullscreenMessage,
          { 
            opacity: textOpacity,
            transform: [{ translateY: textTranslateY }]
          }
        ]}
      >
        {message}
      </Animated.Text>
      
      {onRetry && !hideRetry && (
        <Animated.View 
          style={[
            { 
              opacity: buttonOpacity, 
              transform: [{ translateY: buttonTranslateY }]
            }
          ]}
        >
          <TouchableOpacity 
            style={styles.retryButton} 
            onPress={onRetry}
            activeOpacity={0.7}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.medium,
    backgroundColor: 'transparent',
  },
  fullscreen: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  iconContainer: {
    marginBottom: SIZES.small,
  },
  message: {
    ...FONTS.body,
    color: COLORS.gray8,
    textAlign: 'center',
    marginBottom: SIZES.small,
  },
  fullscreenMessage: {
    ...FONTS.title2,
    marginVertical: SIZES.large,
    maxWidth: '80%',
  },
  retryButton: {
    backgroundColor: COLORS.brand,
    paddingVertical: SIZES.small,
    paddingHorizontal: SIZES.medium,
    borderRadius: SIZES.radius,
    marginTop: SIZES.small,
  },
  retryText: {
    ...FONTS.body,
    color: COLORS.white,
    fontWeight: '600',
  },
});

export default ErrorMessage; 