import React, { useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  Animated, 
  Easing,
  StyleProp,
  ViewStyle,
  Text
} from 'react-native';
import { COLORS, FONTS, SIZES } from '../constants/theme';

type LoadingIndicatorProps = {
  size?: 'small' | 'medium' | 'large';
  color?: string;
  style?: StyleProp<ViewStyle>;
  text?: string;
  fullscreen?: boolean;
  transparent?: boolean;
};

const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  size = 'medium',
  color = COLORS.brand,
  style,
  text,
  fullscreen = false,
  transparent = false,
}) => {
  // Animation values for the dots
  const dot1Opacity = new Animated.Value(0.3);
  const dot2Opacity = new Animated.Value(0.3);
  const dot3Opacity = new Animated.Value(0.3);
  
  // Animation values for scale
  const dot1Scale = new Animated.Value(1);
  const dot2Scale = new Animated.Value(1);
  const dot3Scale = new Animated.Value(1);

  // Determine dot size based on prop
  const getDotSize = () => {
    switch (size) {
      case 'small':
        return 6;
      case 'medium':
        return 10;
      case 'large':
        return 14;
      default:
        return 10;
    }
  };

  // Start animations
  useEffect(() => {
    const animateDots = () => {
      // Reset values
      dot1Opacity.setValue(0.3);
      dot2Opacity.setValue(0.3);
      dot3Opacity.setValue(0.3);
      dot1Scale.setValue(1);
      dot2Scale.setValue(1);
      dot3Scale.setValue(1);

      // Create animation sequence
      Animated.sequence([
        // Dot 1 animation
        Animated.parallel([
          Animated.timing(dot1Opacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          }),
          Animated.timing(dot1Scale, {
            toValue: 1.2,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          })
        ]),
        // Reset dot 1 and animate dot 2
        Animated.parallel([
          Animated.timing(dot1Opacity, {
            toValue: 0.3,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          }),
          Animated.timing(dot1Scale, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          }),
          Animated.timing(dot2Opacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          }),
          Animated.timing(dot2Scale, {
            toValue: 1.2,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          })
        ]),
        // Reset dot 2 and animate dot 3
        Animated.parallel([
          Animated.timing(dot2Opacity, {
            toValue: 0.3,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          }),
          Animated.timing(dot2Scale, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          }),
          Animated.timing(dot3Opacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          }),
          Animated.timing(dot3Scale, {
            toValue: 1.2,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          })
        ]),
        // Reset dot 3
        Animated.parallel([
          Animated.timing(dot3Opacity, {
            toValue: 0.3,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          }),
          Animated.timing(dot3Scale, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.ease
          })
        ])
      ]).start(() => {
        // Loop the animation
        animateDots();
      });
    };

    animateDots();

    // Cleanup animation on unmount
    return () => {
      dot1Opacity.stopAnimation();
      dot2Opacity.stopAnimation();
      dot3Opacity.stopAnimation();
      dot1Scale.stopAnimation();
      dot2Scale.stopAnimation();
      dot3Scale.stopAnimation();
    };
  }, []);

  const dotSize = getDotSize();
  const containerStyle = [
    styles.container,
    fullscreen && styles.fullscreen,
    transparent && styles.transparent,
    style
  ];

  return (
    <View style={containerStyle}>
      <View style={styles.dotsContainer}>
        <Animated.View
          style={[
            styles.dot,
            {
              width: dotSize,
              height: dotSize,
              backgroundColor: color,
              opacity: dot1Opacity,
              transform: [{ scale: dot1Scale }]
            }
          ]}
        />
        <Animated.View
          style={[
            styles.dot,
            {
              width: dotSize,
              height: dotSize,
              backgroundColor: color,
              opacity: dot2Opacity,
              transform: [{ scale: dot2Scale }]
            }
          ]}
        />
        <Animated.View
          style={[
            styles.dot,
            {
              width: dotSize,
              height: dotSize,
              backgroundColor: color,
              opacity: dot3Opacity,
              transform: [{ scale: dot3Scale }]
            }
          ]}
        />
      </View>
      
      {text && (
        <Text style={styles.loadingText}>{text}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.medium,
  },
  fullscreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  transparent: {
    backgroundColor: 'transparent',
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    borderRadius: 50,
    marginHorizontal: 4,
  },
  loadingText: {
    ...FONTS.body,
    color: COLORS.gray7,
    marginTop: SIZES.small,
  }
});

export default LoadingIndicator; 