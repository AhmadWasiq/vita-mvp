import React, { ReactNode } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

// List Item Types
type ListItemProps = {
  title: string;
  subtitle?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  subtitleStyle?: StyleProp<TextStyle>;
  showDivider?: boolean;
  disabled?: boolean;
  badge?: {
    text: string;
    color?: string;
    backgroundColor?: string;
  };
};

// List Container Types
type ListProps = {
  children: ReactNode;
  title?: string;
  description?: string;
  style?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  descriptionStyle?: StyleProp<TextStyle>;
  showDividers?: boolean;
  cardStyle?: boolean;
  fullWidth?: boolean;
};

// ListItem Component
export const ListItem: React.FC<ListItemProps> = ({
  title,
  subtitle,
  leftIcon,
  rightIcon,
  onPress,
  style,
  titleStyle,
  subtitleStyle,
  showDivider = true,
  disabled = false,
  badge,
}) => {
  // Animation for press feedback
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  
  const handlePressIn = () => {
    if (!disabled && onPress) {
      Animated.spring(scaleAnim, {
        toValue: 0.98,
        useNativeDriver: true,
      }).start();
    }
  };
  
  const handlePressOut = () => {
    if (!disabled && onPress) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 40,
        useNativeDriver: true,
      }).start();
    }
  };
  
  const renderContent = () => (
    <Animated.View
      style={[
        styles.listItem,
        { transform: [{ scale: scaleAnim }] },
        disabled && styles.disabledItem,
        style,
      ]}
    >
      {leftIcon && <View style={styles.leftIconContainer}>{leftIcon}</View>}
      
      <View style={styles.textContainer}>
        <View style={styles.titleRow}>
          <Text
            style={[
              styles.title,
              disabled && styles.disabledText,
              titleStyle,
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
          
          {badge && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: badge.backgroundColor || COLORS.brandGhost,
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: badge.color || COLORS.brand },
                ]}
              >
                {badge.text}
              </Text>
            </View>
          )}
        </View>
        
        {subtitle && (
          <Text
            style={[
              styles.subtitle,
              disabled && styles.disabledText,
              subtitleStyle,
            ]}
            numberOfLines={2}
          >
            {subtitle}
          </Text>
        )}
      </View>
      
      {rightIcon && (
        <View style={styles.rightIconContainer}>{rightIcon}</View>
      )}
    </Animated.View>
  );
  
  return (
    <View>
      {onPress ? (
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled}
          activeOpacity={1}
        >
          {renderContent()}
        </TouchableOpacity>
      ) : (
        renderContent()
      )}
      
      {showDivider && <View style={styles.divider} />}
    </View>
  );
};

// List Container Component
const List: React.FC<ListProps> = ({
  children,
  title,
  description,
  style,
  titleStyle,
  descriptionStyle,
  showDividers = true,
  cardStyle = false,
  fullWidth = false,
}) => {
  return (
    <View
      style={[
        styles.container,
        cardStyle && styles.cardContainer,
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {title && (
        <Text style={[styles.listTitle, titleStyle]}>{title}</Text>
      )}
      
      {description && (
        <Text style={[styles.listDescription, descriptionStyle]}>
          {description}
        </Text>
      )}
      
      <View
        style={[
          styles.listContent,
          cardStyle && styles.cardContent,
          !(title || description) && styles.noHeaderPadding,
        ]}
      >
        {React.Children.map(children, (child, index) => {
          if (React.isValidElement(child) && child.type === ListItem) {
            return React.cloneElement(child as React.ReactElement<ListItemProps>, {
              showDivider: showDividers && index !== React.Children.count(children) - 1,
            });
          }
          return child;
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SIZES.medium,
  },
  cardContainer: {
    ...SHADOWS.small,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
  fullWidth: {
    width: '100%',
  },
  listTitle: {
    ...FONTS.headline,
    color: COLORS.gray8,
    marginBottom: SIZES.base,
    paddingHorizontal: SIZES.medium,
  },
  listDescription: {
    ...FONTS.footnote,
    color: COLORS.gray6,
    marginBottom: SIZES.small,
    paddingHorizontal: SIZES.medium,
  },
  listContent: {
    overflow: 'hidden',
  },
  cardContent: {
    borderRadius: SIZES.radius,
  },
  noHeaderPadding: {
    paddingTop: 0,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SIZES.small,
    paddingHorizontal: SIZES.medium,
    backgroundColor: COLORS.white,
  },
  disabledItem: {
    opacity: 0.6,
  },
  leftIconContainer: {
    marginRight: SIZES.small,
  },
  rightIconContainer: {
    marginLeft: SIZES.small,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...FONTS.callout,
    color: COLORS.gray9,
    flex: 1,
  },
  subtitle: {
    ...FONTS.footnote,
    color: COLORS.gray6,
    marginTop: 2,
  },
  disabledText: {
    color: COLORS.gray5,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.gray2,
    marginLeft: SIZES.medium,
  },
  badge: {
    paddingHorizontal: SIZES.base,
    paddingVertical: 2,
    borderRadius: SIZES.radiusSmall,
    marginLeft: SIZES.small,
  },
  badgeText: {
    ...FONTS.caption,
    fontWeight: '600',
  },
});

export default List; 