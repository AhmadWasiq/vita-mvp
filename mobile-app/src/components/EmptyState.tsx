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
  Image,
  ImageSourcePropType
} from 'react-native';
import { COLORS, FONTS, SIZES } from '../constants/theme';

type EmptyStateProps = {
  title?: string;
  message?: string;
  illustration?: ImageSourcePropType;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
};

const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'Nothing here yet',
  message = 'There are no items to display at the moment.',
  illustration,
  actionLabel,
  onAction,
  style,
}) => {
  // Animation values
  const [containerAnim] = React.useState(new Animated.Value(0));
  const [imageAnim] = React.useState(new Animated.Value(0));
  const [contentAnim] = React.useState(new Animated.Value(0));
  
  React.useEffect(() => {
    // Sequenced animations for a more polished effect
    Animated.sequence([
      Animated.timing(containerAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }),
      Animated.timing(imageAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1.5)),
      }),
      Animated.timing(contentAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }),
    ]).start();
  }, []);

  // Animation interpolations
  const containerOpacity = containerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const imageScale = imageAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });

  const contentTranslateY = contentAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

  const contentOpacity = contentAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <Animated.View style={[styles.container, style, { opacity: containerOpacity }]}>
      {illustration && (
        <Animated.View style={[styles.illustrationContainer, { transform: [{ scale: imageScale }] }]}>
          <Image 
            source={illustration} 
            style={styles.illustration} 
            resizeMode="contain"
          />
        </Animated.View>
      )}
      
      <Animated.View 
        style={[
          styles.content,
          {
            opacity: contentOpacity,
            transform: [{ translateY: contentTranslateY }]
          }
        ]}
      >
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        
        {actionLabel && onAction && (
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={onAction}
            activeOpacity={0.7}
          >
            <Text style={styles.actionLabel}>{actionLabel}</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.xlarge,
    backgroundColor: 'transparent',
  },
  illustrationContainer: {
    marginBottom: SIZES.large,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustration: {
    width: 200,
    height: 200,
  },
  content: {
    alignItems: 'center',
  },
  title: {
    ...FONTS.title2,
    color: COLORS.gray9,
    marginBottom: SIZES.small,
    textAlign: 'center',
  },
  message: {
    ...FONTS.body,
    color: COLORS.gray7,
    textAlign: 'center',
    marginBottom: SIZES.medium,
  },
  actionButton: {
    backgroundColor: COLORS.brand,
    paddingVertical: SIZES.small,
    paddingHorizontal: SIZES.large,
    borderRadius: SIZES.radius,
    marginTop: SIZES.medium,
  },
  actionLabel: {
    ...FONTS.body,
    color: COLORS.white,
    fontWeight: '600',
  },
});

export default EmptyState; 