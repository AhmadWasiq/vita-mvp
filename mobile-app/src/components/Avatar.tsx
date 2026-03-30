import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  StyleProp,
  ViewStyle,
  ImageSourcePropType,
  TouchableOpacity,
} from 'react-native';
import { COLORS, SIZES, SHADOWS } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

type AvatarProps = {
  source?: ImageSourcePropType;
  initials?: string;
  size?: 'small' | 'medium' | 'large' | 'xlarge';
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  showBadge?: boolean;
  badgeColor?: string;
  badgeContent?: React.ReactNode;
  online?: boolean;
  backgroundColor?: string;
  borderColor?: string;
};

const Avatar: React.FC<AvatarProps> = ({
  source,
  initials,
  size = 'medium',
  style,
  onPress,
  showBadge = false,
  badgeColor,
  badgeContent,
  online = false,
  backgroundColor = COLORS.brandGhost,
  borderColor,
}) => {
  // Get size dimensions
  const getSizeDimensions = () => {
    switch (size) {
      case 'small':
        return { width: 32, height: 32, fontSize: 12, badgeSize: 8 };
      case 'medium':
        return { width: 40, height: 40, fontSize: 16, badgeSize: 10 };
      case 'large':
        return { width: 56, height: 56, fontSize: 20, badgeSize: 12 };
      case 'xlarge':
        return { width: 80, height: 80, fontSize: 28, badgeSize: 16 };
      default:
        return { width: 40, height: 40, fontSize: 16, badgeSize: 10 };
    }
  };

  const { width, height, fontSize, badgeSize } = getSizeDimensions();

  const renderContent = () => {
    if (source) {
      return (
        <Image
          source={source}
          style={[
            styles.image,
            { width, height, borderRadius: width / 2 },
          ]}
          resizeMode="cover"
        />
      );
    }

    return (
      <View
        style={[
          styles.initialsContainer,
          {
            width,
            height,
            borderRadius: width / 2,
            backgroundColor,
            borderColor: borderColor || 'transparent',
            borderWidth: borderColor ? 2 : 0,
          },
        ]}
      >
        <Text style={[styles.initialsText, { fontSize }]}>
          {initials || '?'}
        </Text>
      </View>
    );
  };

  const renderBadge = () => {
    if (!showBadge) return null;

    if (badgeContent) {
      return (
        <View
          style={[
            styles.badge,
            {
              backgroundColor: badgeColor || COLORS.error,
              width: badgeSize * 2,
              height: badgeSize * 2,
              borderRadius: badgeSize,
              right: 0,
              bottom: 0,
            },
          ]}
        >
          {badgeContent}
        </View>
      );
    }

    if (online) {
      return (
        <View
          style={[
            styles.badge,
            {
              backgroundColor: COLORS.success,
              width: badgeSize,
              height: badgeSize,
              borderRadius: badgeSize / 2,
              right: 2,
              bottom: 2,
            },
          ]}
        />
      );
    }

    return null;
  };

  const content = (
    <View style={[styles.container, { width, height }, style]}>
      {renderContent()}
      {renderBadge()}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  image: {
    overflow: 'hidden',
  },
  initialsContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  initialsText: {
    color: COLORS.brand,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
    ...SHADOWS.small,
  },
});

export default Avatar; 