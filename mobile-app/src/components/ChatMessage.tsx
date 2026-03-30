import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, FONTS, SHADOWS } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

interface ChatMessageProps {
  content: string;
  sender: 'user' | 'ai';
  timestamp?: string;
  isLoading?: boolean;
  actions?: Array<{
    label: string;
    onPress: () => void;
    icon?: string;
  }>;
}

const ChatMessage: React.FC<ChatMessageProps> = ({
  content,
  sender,
  timestamp,
  isLoading = false,
  actions = []
}) => {
  const isUser = sender === 'user';
  
  return (
    <View style={[
      styles.messageContainer,
      isUser ? styles.userMessageContainer : styles.aiMessageContainer
    ]}>
      <Text style={[
        styles.messageText,
        isUser ? styles.userMessageText : styles.aiMessageText
      ]}>
        {content}
      </Text>
      
      {timestamp && (
        <Text style={[
          styles.timestamp,
          isUser ? styles.userTimestamp : styles.aiTimestamp
        ]}>
          {timestamp}
        </Text>
      )}
      
      {actions.length > 0 && !isUser && (
        <View style={styles.actionsContainer}>
          {actions.map((action, index) => (
            <TouchableOpacity
              key={index}
              style={styles.actionButton}
              onPress={action.onPress}
            >
              {action.icon && (
                <Ionicons 
                  name={action.icon as any} 
                  size={18} 
                  color={COLORS.brand} 
                  style={styles.actionIcon} 
                />
              )}
              <Text style={styles.actionText}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  messageContainer: {
    padding: 12,
    borderRadius: 16,
    marginVertical: 4,
    marginHorizontal: 8,
  },
  userMessageContainer: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.brand,
    borderTopRightRadius: 0,
    maxWidth: '85%',
    ...SHADOWS.small,
  },
  aiMessageContainer: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.gray1, // Light gray background
    borderTopLeftRadius: 0,
    maxWidth: '85%',
    ...SHADOWS.small,
  },
  messageText: {
    ...FONTS.body,
    fontSize: 16,
  },
  userMessageText: {
    color: COLORS.white, // White text on brand color background
  },
  aiMessageText: {
    color: COLORS.gray9, // Dark gray (not white) for contrast on light background
  },
  timestamp: {
    fontSize: 10,
    marginTop: 4,
  },
  userTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)', // Semi-transparent white
    alignSelf: 'flex-end',
  },
  aiTimestamp: {
    color: COLORS.gray6, // Medium gray
    alignSelf: 'flex-start',
  },
  actionsContainer: {
    marginTop: 8,
    flexDirection: 'column',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.brandLighter,
    padding: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  actionIcon: {
    marginRight: 6,
  },
  actionText: {
    color: COLORS.brand,
    ...FONTS.bodyBold,
    fontSize: 14,
  }
});

export default ChatMessage; 