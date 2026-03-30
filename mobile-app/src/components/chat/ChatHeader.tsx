import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SIZES } from '../../constants/theme';

interface ChatHeaderProps {
  title: string;
  showBackButton?: boolean;
  showHistoryButton?: boolean;
  onBack?: () => void;
  onShowHistory?: () => void;
  onStartNewChat?: () => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  title,
  showBackButton = true,
  showHistoryButton = true,
  onBack,
  onShowHistory,
  onStartNewChat,
}) => {
  return (
    <View style={styles.header}>
      <View style={styles.leftContainer}>
        {showBackButton && (
          <TouchableOpacity 
            style={styles.iconButton} 
            onPress={onBack}
          >
            <Ionicons name="chevron-back" size={24} color={COLORS.gray8} />
          </TouchableOpacity>
        )}
        <Text style={styles.title}>{title}</Text>
      </View>
      
      <View style={styles.rightContainer}>
        {showHistoryButton && (
          <TouchableOpacity 
            style={styles.iconButton} 
            onPress={onShowHistory}
          >
            <Ionicons name="time-outline" size={22} color={COLORS.gray8} />
          </TouchableOpacity>
        )}
        
        <TouchableOpacity 
          style={styles.iconButton} 
          onPress={onStartNewChat}
        >
          <Ionicons name="add-circle-outline" size={22} color={COLORS.brand} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.padding * 0.8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  leftContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    padding: 8,
    borderRadius: 8,
  },
  title: {
    ...FONTS.title3,
    color: COLORS.gray8,
    marginLeft: 4,
  },
});

export default ChatHeader; 