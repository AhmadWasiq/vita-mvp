import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SIZES } from '../../constants/theme';
import { AIModelMetadata } from '../../hooks/useChatMessages';

interface MessageItemProps {
  id: string;
  content: string;
  role: 'user' | 'assistant' | 'system';
  timestamp: Date | string;
  animValue?: Animated.Value;
  metadata?: AIModelMetadata;
  onAppointmentSchedule?: (appointment: any) => void;
  onAppointmentDecline?: () => void;
}

const MessageItem: React.FC<MessageItemProps> = ({
  id,
  content,
  role,
  timestamp,
  animValue,
  metadata,
  onAppointmentSchedule,
  onAppointmentDecline,
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [fadeAnim] = useState(new Animated.Value(0));
  
  // Format the timestamp
  const formatTime = (time: Date | string) => {
    if (typeof time === 'string') {
      time = new Date(time);
    }
    return time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  // Determine message colors based on sender
  const getMessageColors = () => {
    switch (role) {
      case 'user':
        return {
          backgroundColor: COLORS.gray1,
          textColor: COLORS.gray8,
          borderColor: COLORS.gray2,
        };
      case 'assistant':
        return {
          backgroundColor: COLORS.brandGhost,
          textColor: COLORS.gray8,
          borderColor: COLORS.brandGhost,
        };
      case 'system':
        return {
          backgroundColor: COLORS.errorLight,
          textColor: COLORS.error,
          borderColor: COLORS.error,
        };
      default:
        return {
          backgroundColor: COLORS.gray2,
          textColor: COLORS.gray8,
          borderColor: COLORS.gray3,
        };
    }
  };
  
  const colors = getMessageColors();
  
  // Animate the message when it appears
  useEffect(() => {
    if (animValue) {
      // Use the passed animation value
      setIsVisible(true);
    } else {
      // Create our own animation
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, []);
  
  // Render action buttons for actionable messages
  const renderActionButtons = () => {
    if (metadata?.isActionable && metadata?.appointment) {
      return (
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.scheduleButton]}
            onPress={() => onAppointmentSchedule && onAppointmentSchedule(metadata.appointment)}
          >
            <Ionicons name="calendar-outline" size={18} color={COLORS.white} />
            <Text style={styles.scheduleButtonText}>Schedule</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.declineButton]}
            onPress={onAppointmentDecline}
          >
            <Text style={styles.declineButtonText}>Not Now</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return null;
  };
  
  // Render AI avatar
  const renderAiAvatar = () => {
    if (role === 'assistant') {
      return (
        <View style={styles.avatarContainer}>
          <View style={styles.aiAvatar}>
            <Ionicons name="medkit" size={14} color={COLORS.brand} />
          </View>
        </View>
      );
    }
    return <View style={styles.avatarPlaceholder} />;
  };
  
  // Render user avatar
  const renderUserAvatar = () => {
    if (role === 'user') {
      return (
        <View style={styles.avatarContainer}>
          <View style={styles.userAvatar}>
            <Ionicons name="person" size={14} color={COLORS.white} />
          </View>
        </View>
      );
    }
    return <View style={styles.avatarPlaceholder} />;
  };
  
  // Apply animation style
  const getAnimatedStyle = () => {
    if (animValue) {
      return {
        opacity: animValue,
        transform: [
          {
            translateY: animValue.interpolate({
              inputRange: [0, 1],
              outputRange: [10, 0],
            }),
          },
        ],
      };
    }
    return {
      opacity: fadeAnim,
      transform: [
        {
          translateY: fadeAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [10, 0],
          }),
        },
      ],
    };
  };
  
  if (!isVisible) return null;
  
  // Debug logging to help trace issues with message display
  if (process.env.NODE_ENV === 'development' || __DEV__) {
    console.log(`Rendering message:`, {
      id,
      role,
      contentLength: content?.length || 0,
      content: content?.substring(0, 50) + (content?.length > 50 ? '...' : ''),
      hasMetadata: !!metadata,
      metadataKeys: metadata ? Object.keys(metadata) : []
    });
  }
  
  return (
    <Animated.View style={[
      styles.container,
      role === 'user' ? styles.userContainer : styles.aiContainer,
      getAnimatedStyle(),
    ]}>
      {role !== 'user' && renderAiAvatar()}
      
      <View style={[
        styles.bubbleContainer,
        {
          backgroundColor: colors.backgroundColor,
          borderColor: colors.borderColor,
        },
        role === 'user' ? styles.userBubble : styles.aiBubble,
        metadata?.isError && styles.errorBubble,
      ]}>
        <Text style={[
          styles.messageText,
          { color: colors.textColor },
        ]}>
          {content || '(No message content)'}
        </Text>
        
        {renderActionButtons()}
        
        <View style={styles.messageFooter}>
          {metadata?.modelUsed && role === 'assistant' && (
            <Text style={styles.modelText}>
              {metadata.modelUsed === 'system' ? '' : metadata.modelUsed}
            </Text>
          )}
          <Text style={styles.timeText}>{formatTime(timestamp)}</Text>
        </View>
      </View>
      
      {role === 'user' && renderUserAvatar()}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  userContainer: {
    justifyContent: 'flex-end',
  },
  aiContainer: {
    justifyContent: 'flex-start',
  },
  bubbleContainer: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  userBubble: {
    borderBottomRightRadius: 4,
    marginLeft: 40,
  },
  aiBubble: {
    borderBottomLeftRadius: 4,
    marginRight: 40,
  },
  errorBubble: {
    backgroundColor: COLORS.errorLight,
    borderColor: COLORS.error,
  },
  messageText: {
    ...FONTS.body,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  timeText: {
    ...FONTS.caption,
    color: COLORS.gray5,
  },
  modelText: {
    ...FONTS.caption,
    color: COLORS.brand,
    marginRight: 8,
  },
  avatarContainer: {
    width: 30,
    height: 30,
    marginHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.brandGhost,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPlaceholder: {
    width: 30,
    height: 30,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    gap: 8,
  },
  actionButton: {
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleButton: {
    backgroundColor: COLORS.brand,
  },
  scheduleButtonText: {
    ...FONTS.footnote,
    fontWeight: '600',
    color: COLORS.white,
    marginLeft: 4,
  },
  declineButton: {
    backgroundColor: COLORS.gray2,
  },
  declineButtonText: {
    ...FONTS.footnote,
    fontWeight: '500',
    color: COLORS.gray7,
  },
});

export default MessageItem; 