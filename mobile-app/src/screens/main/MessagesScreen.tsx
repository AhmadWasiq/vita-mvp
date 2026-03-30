import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform,
  Image,
  Animated,
  Easing,
  Dimensions
} from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, SIZES, SHADOWS } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';

// @ts-ignore - This type reference is correct at runtime
type Props = BottomTabScreenProps<MainTabParamList, 'Messages'>;

type Message = {
  id: string;
  text: string;
  sender: 'user' | 'doctor';
  timestamp: Date;
  isRead?: boolean;
  animValue?: Animated.Value;
};

type Doctor = {
  id: string;
  name: string;
  specialty: string;
  imageUrl: string;
  online: boolean;
  lastSeen?: string;
  unreadCount?: number;
  lastMessage?: string;
};

const { width } = Dimensions.get('window');

const MessagesScreen = ({ navigation }: Props) => {
  // Mock data for doctors
  const doctors: Doctor[] = [
    {
      id: '1',
      name: 'Dr. Sarah Johnson',
      specialty: 'Cardiologist',
      imageUrl: 'https://randomuser.me/api/portraits/women/44.jpg',
      online: true,
      unreadCount: 2,
      lastMessage: 'Your test results look good. Let me know if you have any questions.'
    },
    {
      id: '2',
      name: 'Dr. Michael Chen',
      specialty: 'Dermatologist',
      imageUrl: 'https://randomuser.me/api/portraits/men/32.jpg',
      online: false,
      lastSeen: '2 hours ago',
      unreadCount: 0,
      lastMessage: 'I recommend applying the prescribed cream twice daily for two weeks.'
    },
    {
      id: '3',
      name: 'Dr. Emily Peterson',
      specialty: 'Neurologist',
      imageUrl: 'https://randomuser.me/api/portraits/women/33.jpg',
      online: false,
      lastSeen: '1 day ago',
      unreadCount: 0,
      lastMessage: 'Your headaches should improve with the new medication.'
    }
  ];

  // Current doctor chat
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  
  const flatListRef = useRef<FlatList>(null);
  const slideAnim = useRef(new Animated.Value(width)).current;
  const doctorListOpacity = useRef(new Animated.Value(1)).current;
  const typingDotsAnim = useRef(new Animated.Value(0)).current;
  
  // Animation for typing dots
  useEffect(() => {
    if (isTyping) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(typingDotsAnim, {
            toValue: 1,
            duration: 900,
            easing: Easing.linear,
            useNativeDriver: true
          }),
          Animated.timing(typingDotsAnim, {
            toValue: 0,
            duration: 900,
            easing: Easing.linear,
            useNativeDriver: true
          })
        ])
      ).start();
    } else {
      typingDotsAnim.setValue(0);
    }
  }, [isTyping]);
  
  // Mock loading messages from a doctor
  const loadMessagesForDoctor = (doctor: Doctor) => {
    // Simulated message history
    const mockMessages: Message[] = [
      {
        id: '1',
        text: `Hello, this is ${doctor.name}. How can I help you today?`,
        sender: 'doctor',
        timestamp: new Date(Date.now() - 86400000), // 1 day ago
        isRead: true,
        animValue: new Animated.Value(1)
      },
      {
        id: '2',
        text: "I've been experiencing some discomfort lately and wanted to check in with you.",
        sender: 'user',
        timestamp: new Date(Date.now() - 82800000), // 23 hours ago
        isRead: true,
        animValue: new Animated.Value(1)
      },
      {
        id: '3',
        text: 'Could you describe your symptoms in more detail? When did this start?',
        sender: 'doctor',
        timestamp: new Date(Date.now() - 79200000), // 22 hours ago
        isRead: true,
        animValue: new Animated.Value(1)
      },
      {
        id: '4',
        text: 'It started about a week ago. I notice it especially after eating.',
        sender: 'user',
        timestamp: new Date(Date.now() - 75600000), // 21 hours ago
        isRead: true,
        animValue: new Animated.Value(1)
      },
      {
        id: '5',
        text: `Based on what you're describing, we should run some tests. ${doctor.specialty === 'Cardiologist' ? 'Your heart rhythm looks normal, but I want to check your cholesterol levels.' : doctor.specialty === 'Dermatologist' ? 'It sounds like it could be a mild allergic reaction.' : 'It could be related to stress or diet.'}`,
        sender: 'doctor',
        timestamp: new Date(Date.now() - 3600000), // 1 hour ago
        isRead: true,
        animValue: new Animated.Value(1)
      },
      {
        id: '6',
        text: doctor.lastMessage || "Let's schedule a follow-up appointment next week.",
        sender: 'doctor',
        timestamp: new Date(Date.now() - 1800000), // 30 minutes ago
        isRead: false,
        animValue: new Animated.Value(1)
      }
    ];
    
    setMessages(mockMessages);
  };
  
  // Animate transition between doctor list and chat
  const animateToChat = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease)
      }),
      Animated.timing(doctorListOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true
      })
    ]).start();
  };
  
  const animateToList = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: width,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease)
      }),
      Animated.timing(doctorListOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true
      })
    ]).start(() => {
      setSelectedDoctor(null);
    });
  };

  const handleSelectDoctor = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    loadMessagesForDoctor(doctor);
    animateToChat();
  };

  const handleBackToList = () => {
    animateToList();
  };

  const handleSendMessage = () => {
    if (!inputText.trim() || !selectedDoctor) return;
    
    const newMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      sender: 'user',
      timestamp: new Date(),
      isRead: false,
      animValue: new Animated.Value(0)
    };
    
    setMessages(prev => [...prev, newMessage]);
    setInputText('');
    
    // Animate the new message
    Animated.timing(newMessage.animValue!, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease)
    }).start();
    
    // Scroll to the bottom
    if (flatListRef.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
    
    // Simulate doctor response
    setIsTyping(true);
    setTimeout(() => {
      const doctorResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: "Thanks for sharing that information. I'd like to schedule some tests to understand what might be causing your discomfort. Are you available next week?",
        sender: 'doctor',
        timestamp: new Date(),
        isRead: false,
        animValue: new Animated.Value(0)
      };
      
      setMessages(prev => [...prev, doctorResponse]);
      
      // Animate the new message
      Animated.timing(doctorResponse.animValue!, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease)
      }).start();
      
      // Scroll to the bottom
      if (flatListRef.current) {
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
      
      setIsTyping(false);
    }, 2000); // Simulate typing delay
  };
  
  // Render doctor item
  const renderDoctorItem = ({ item }: { item: Doctor }) => (
    <TouchableOpacity 
      style={styles.doctorItem}
      onPress={() => handleSelectDoctor(item)}
    >
      <View style={styles.doctorImageContainer}>
        <Image source={{ uri: item.imageUrl }} style={styles.doctorImage} />
        {item.online && <View style={styles.onlineIndicator} />}
      </View>
      
      <View style={styles.doctorInfo}>
        <View style={styles.doctorNameRow}>
          <Text style={styles.doctorName}>{item.name}</Text>
          <Text style={styles.lastMessageTime}>
            {item.lastSeen || 'Now'}
          </Text>
        </View>
        
        <Text style={styles.doctorSpecialty}>{item.specialty}</Text>
        
        <View style={styles.lastMessageRow}>
          <Text 
            style={[
              styles.lastMessage,
              item.unreadCount ? styles.unreadMessage : {}
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {item.lastMessage}
          </Text>
          
          {item.unreadCount ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadCount}>{item.unreadCount}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
  
  // Render a message item
  const renderMessageItem = ({ item }: { item: Message }) => {
    const isUser = item.sender === 'user';
    const messageOpacity = item.animValue?.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1]
    }) || 1;
    
    const messageScale = item.animValue?.interpolate({
      inputRange: [0, 1],
      outputRange: [0.9, 1]
    }) || 1;
    
    return (
      <Animated.View 
        style={[
          styles.messageContainer,
          isUser ? styles.userMessageContainer : styles.doctorMessageContainer,
          {
            opacity: messageOpacity,
            transform: [{ scale: messageScale }]
          }
        ]}
      >
        {!isUser && (
          <Image 
            source={{ uri: selectedDoctor?.imageUrl }} 
            style={styles.messageDoctorImage} 
          />
        )}
        
        <View style={styles.messageContentContainer}>
          {isUser ? (
            <View style={styles.userMessageBubble}>
              <Text style={styles.userMessageText}>{item.text}</Text>
            </View>
          ) : (
            <LinearGradient 
              colors={[COLORS.brand, COLORS.brandDark] as const}
              style={styles.doctorMessageBubble}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.doctorMessageText}>{item.text}</Text>
            </LinearGradient>
          )}
          
          <Text style={[
            styles.messageTime,
            isUser ? styles.userMessageTime : styles.doctorMessageTime
          ]}>
            {item.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            {isUser && item.isRead && (
              <Ionicons name="checkmark-done" size={14} color={COLORS.brand} style={{ marginLeft: 4 }} />
            )}
          </Text>
        </View>
      </Animated.View>
    );
  };
  
  return (
    <View style={styles.container}>
      {/* Doctor List */}
      <Animated.View
        style={[
          styles.doctorListContainer, 
          { 
            opacity: doctorListOpacity,
            transform: [
              {
                translateX: doctorListOpacity.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-50, 0]
                })
              }
            ]
          }
        ]}
        pointerEvents={selectedDoctor ? 'none' : 'auto'}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Messages</Text>
        </View>
        
        <FlatList
          data={doctors}
          renderItem={renderDoctorItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.doctorList}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Ionicons name="chatbubble-ellipses-outline" size={60} color={COLORS.gray4} />
              <Text style={styles.emptyText}>No messages yet</Text>
              <Text style={styles.emptySubtext}>Your conversations with doctors will appear here</Text>
            </View>
          )}
        />
      </Animated.View>
      
      {/* Chat View */}
      <Animated.View
        style={[
          styles.chatContainer,
          {
            transform: [{ translateX: slideAnim }]
          }
        ]}
        pointerEvents={selectedDoctor ? 'auto' : 'none'}
      >
        {selectedDoctor && (
          <>
            <View style={styles.chatHeader}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={handleBackToList}
              >
                <Ionicons name="arrow-back" size={24} color={COLORS.gray8} />
              </TouchableOpacity>
              
              <View style={styles.chatHeaderInfo}>
                <Image source={{ uri: selectedDoctor.imageUrl }} style={styles.chatHeaderImage} />
                <View>
                  <Text style={styles.chatHeaderName}>{selectedDoctor.name}</Text>
                  <View style={styles.chatHeaderStatus}>
                    {selectedDoctor.online ? (
                      <>
                        <View style={styles.chatHeaderOnlineIndicator} />
                        <Text style={styles.chatHeaderStatusText}>Online</Text>
                      </>
                    ) : (
                      <Text style={styles.chatHeaderStatusText}>{selectedDoctor.lastSeen}</Text>
                    )}
                  </View>
                </View>
              </View>
              
              <TouchableOpacity style={styles.callButton}>
                <Ionicons name="call" size={22} color={COLORS.brand} />
              </TouchableOpacity>
            </View>
            
            <KeyboardAvoidingView
              style={styles.chatContent}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
              <FlatList
                ref={flatListRef}
                data={messages}
                renderItem={renderMessageItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.messageList}
                showsVerticalScrollIndicator={false}
              />
              
              {isTyping && (
                <View style={styles.typingContainer}>
                  <Image source={{ uri: selectedDoctor.imageUrl }} style={styles.typingImage} />
                  <Animated.View 
                    style={[
                      styles.typingBubble,
                      {
                        opacity: typingDotsAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.6, 1]
                        })
                      }
                    ]}
                  >
                    <View style={styles.typingDot} />
                    <View style={[styles.typingDot, styles.typingDotMiddle]} />
                    <View style={[styles.typingDot, styles.typingDotLast]} />
                  </Animated.View>
                </View>
              )}
              
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Type a message..."
                  placeholderTextColor={COLORS.gray5}
                  value={inputText}
                  onChangeText={setInputText}
                  multiline
                  maxLength={500}
                />
                
                <TouchableOpacity 
                  style={[
                    styles.sendButton,
                    !inputText.trim() ? styles.sendButtonDisabled : {}
                  ]}
                  onPress={handleSendMessage}
                  disabled={!inputText.trim()}
                >
                  <LinearGradient
                    colors={inputText.trim() ? [COLORS.brandLight, COLORS.brand] as const : [COLORS.gray3, COLORS.gray4]}
                    style={styles.sendButtonGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    <Ionicons name="send" size={20} color={COLORS.white} />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
          </>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.medium,
    backgroundColor: COLORS.white,
    ...SHADOWS.small,
  },
  headerTitle: {
    ...FONTS.title3,
    color: COLORS.gray8,
  },
  doctorListContainer: {
    flex: 1,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.background,
    zIndex: 1,
  },
  doctorList: {
    paddingHorizontal: SIZES.padding,
  },
  doctorItem: {
    flexDirection: 'row',
    paddingVertical: SIZES.medium,
  },
  doctorImageContainer: {
    position: 'relative',
    marginRight: SIZES.medium,
  },
  doctorImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  doctorInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  doctorNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  doctorName: {
    ...FONTS.bodyBold,
    color: COLORS.gray8,
  },
  lastMessageTime: {
    ...FONTS.caption,
    color: COLORS.gray6,
  },
  doctorSpecialty: {
    ...FONTS.caption,
    color: COLORS.gray6,
    marginBottom: 6,
  },
  lastMessageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    ...FONTS.subhead,
    color: COLORS.gray7,
    flex: 1,
  },
  unreadMessage: {
    ...FONTS.subheadBold,
    color: COLORS.gray8,
  },
  unreadBadge: {
    backgroundColor: COLORS.brand,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: SIZES.small,
  },
  unreadCount: {
    ...FONTS.caption,
    color: COLORS.white,
    fontWeight: 'bold',
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.gray2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.xxlarge,
  },
  emptyText: {
    ...FONTS.title3,
    color: COLORS.gray6,
    marginTop: SIZES.medium,
  },
  emptySubtext: {
    ...FONTS.body,
    color: COLORS.gray5,
    textAlign: 'center',
    marginTop: SIZES.small,
  },
  chatContainer: {
    flex: 1,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.background,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.medium,
    backgroundColor: COLORS.white,
    ...SHADOWS.small,
  },
  backButton: {
    marginRight: SIZES.small,
  },
  chatHeaderInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatHeaderImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: SIZES.small,
  },
  chatHeaderName: {
    ...FONTS.bodyBold,
    color: COLORS.gray8,
  },
  chatHeaderStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatHeaderOnlineIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
    marginRight: 4,
  },
  chatHeaderStatusText: {
    ...FONTS.caption,
    color: COLORS.gray6,
  },
  callButton: {
    padding: SIZES.small,
  },
  chatContent: {
    flex: 1,
  },
  messageList: {
    padding: SIZES.padding,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: SIZES.medium,
    maxWidth: '80%',
  },
  userMessageContainer: {
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
  },
  doctorMessageContainer: {
    alignSelf: 'flex-start',
  },
  messageDoctorImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: SIZES.small,
    alignSelf: 'flex-end',
  },
  messageContentContainer: {
    flexDirection: 'column',
  },
  userMessageBubble: {
    backgroundColor: COLORS.white,
    padding: SIZES.medium,
    borderRadius: SIZES.radius,
    borderTopRightRadius: 4,
    ...SHADOWS.small,
  },
  doctorMessageBubble: {
    padding: SIZES.medium,
    borderRadius: SIZES.radius,
    borderTopLeftRadius: 4,
    ...SHADOWS.small,
  },
  userMessageText: {
    ...FONTS.body,
    color: COLORS.gray8,
  },
  doctorMessageText: {
    ...FONTS.body,
    color: COLORS.white,
  },
  messageTime: {
    ...FONTS.caption,
    marginTop: 4,
    opacity: 0.7,
  },
  userMessageTime: {
    color: COLORS.gray6,
    textAlign: 'right',
    marginRight: 8,
  },
  doctorMessageTime: {
    color: COLORS.gray6,
    marginLeft: 8,
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: SIZES.padding,
    marginBottom: SIZES.medium,
  },
  typingImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: SIZES.small,
  },
  typingBubble: {
    backgroundColor: COLORS.gray2,
    paddingHorizontal: SIZES.small,
    paddingVertical: 10,
    borderRadius: SIZES.radius,
    borderTopLeftRadius: 4,
    flexDirection: 'row',
  },
  typingDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.gray7,
    marginHorizontal: 2,
  },
  typingDotMiddle: {
    opacity: 0.7,
  },
  typingDotLast: {
    opacity: 0.4,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: SIZES.small,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray2,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    ...FONTS.body,
    backgroundColor: COLORS.gray1,
    borderRadius: SIZES.radiusSmall,
    paddingHorizontal: SIZES.medium,
    paddingVertical: SIZES.small,
    maxHeight: 100,
    color: COLORS.gray8,
  },
  sendButton: {
    marginLeft: SIZES.small,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonGradient: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.small,
  },
});

export default MessagesScreen; 