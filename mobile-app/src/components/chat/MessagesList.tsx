import React, { useRef, useEffect, useState } from 'react';
import { StyleSheet, FlatList, View, Animated, Text } from 'react-native';
import { COLORS, FONTS, SIZES } from '../../constants/theme';
import MessageItem from './MessageItem';
import { Message, StructuredSymptomData } from '../../hooks/useChatMessages';
import SymptomDataCard from './SymptomDataCard';

// Extended Message interface for UI animation
interface AnimatedMessage extends Message {
  animValue?: Animated.Value;
}

interface MessagesListProps {
  messages: AnimatedMessage[];
  isTyping: boolean;
  structuredSymptomData?: StructuredSymptomData | null;
  onAppointmentSchedule?: (appointment: any) => void;
  onAppointmentDecline?: () => void;
  onViewSymptomDetails?: () => void;
}

const MessagesList: React.FC<MessagesListProps> = ({
  messages,
  isTyping,
  structuredSymptomData,
  onAppointmentSchedule,
  onAppointmentDecline,
  onViewSymptomDetails,
}) => {
  // State to control visibility of the symptom card
  const [showSymptomCard, setShowSymptomCard] = useState(true);
  
  // Reference to the FlatList component for scrolling
  const flatListRef = useRef<FlatList>(null);
  
  // Effect to scroll to bottom when messages change
  useEffect(() => {
    if (flatListRef.current && messages.length > 0) {
      // Use setTimeout to ensure we scroll after render
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);
  
  // Animation for typing dots
  const dotOneOpacity = useRef(new Animated.Value(0.3)).current;
  const dotTwoOpacity = useRef(new Animated.Value(0.3)).current;
  const dotThreeOpacity = useRef(new Animated.Value(0.3)).current;
  
  // Typing indicator animation
  useEffect(() => {
    if (isTyping) {
      // Start dot animation sequence
      const animateDots = () => {
        Animated.sequence([
          // Dot one animation
          Animated.timing(dotOneOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dotOneOpacity, {
            toValue: 0.3,
            duration: 400,
            useNativeDriver: true,
          }),
          
          // Dot two animation
          Animated.timing(dotTwoOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dotTwoOpacity, {
            toValue: 0.3,
            duration: 400,
            useNativeDriver: true,
          }),
          
          // Dot three animation
          Animated.timing(dotThreeOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dotThreeOpacity, {
            toValue: 0.3,
            duration: 400,
            useNativeDriver: true,
          }),
        ]).start(animateDots);
      };
      
      // Start animation
      animateDots();
    }
  }, [isTyping]);
  
  // Render typing indicator
  const renderTypingIndicator = () => {
    if (!isTyping) return null;
    
    return (
      <View style={styles.typingContainer}>
        <View style={styles.typingAvatarContainer}>
          <View style={styles.typingAvatar}>
            <Text style={styles.typingAvatarText}>AI</Text>
          </View>
        </View>
        <View style={styles.typingBubble}>
          <Animated.View 
            style={[styles.typingDot, { opacity: dotOneOpacity }]} 
          />
          <Animated.View 
            style={[styles.typingDot, { opacity: dotTwoOpacity }]} 
          />
          <Animated.View 
            style={[styles.typingDot, { opacity: dotThreeOpacity }]} 
          />
        </View>
      </View>
    );
  };
  
  // Render each message item
  const renderMessage = ({ item }: { item: AnimatedMessage }) => (
    <MessageItem
      key={item.id || `msg-${Date.now()}`}
      id={item.id || `msg-${Date.now()}`}
      content={item.content}
      role={item.role}
      timestamp={item.timestamp}
      animValue={item.animValue}
      metadata={item.metadata}
      onAppointmentSchedule={onAppointmentSchedule}
      onAppointmentDecline={onAppointmentDecline}
    />
  );
  
  // Render empty list state
  const renderEmptyList = () => {
    if (messages.length > 0) return null;
    
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateText}>
          No messages yet. Start a conversation!
        </Text>
      </View>
    );
  };
  
  // Render symptom data card if available
  const renderSymptomCard = () => {
    if (!structuredSymptomData || !showSymptomCard) return null;
    
    return (
      <SymptomDataCard 
        symptomData={structuredSymptomData}
        onDismiss={() => setShowSymptomCard(false)}
        onViewDetails={onViewSymptomDetails}
      />
    );
  };
  
  return (
    <View style={styles.container}>
      {renderEmptyList()}
      
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id || `msg-${Date.now()}-${Math.random()}`}
        renderItem={renderMessage}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListFooterComponent={
          <>
            {renderTypingIndicator()}
            {renderSymptomCard()}
          </>
        }
        ListFooterComponentStyle={styles.typingIndicatorContainer}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.gray1,
  },
  listContent: {
    paddingTop: SIZES.md,
    paddingBottom: SIZES.xl,
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SIZES.lg,
    marginTop: SIZES.xxlarge,
  },
  emptyStateText: {
    ...FONTS.body,
    color: COLORS.gray6,
    textAlign: 'center',
  },
  typingIndicatorContainer: {
    marginTop: 8,
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  typingAvatarContainer: {
    width: 28,
    height: 28,
    marginRight: 8,
  },
  typingAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.brandGhost,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typingAvatarText: {
    ...FONTS.caption,
    color: COLORS.brand,
    fontWeight: '600',
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.brandGhost,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.brand,
    marginHorizontal: 2,
  },
});

export default MessagesList; 