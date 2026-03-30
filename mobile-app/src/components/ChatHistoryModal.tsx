import React from 'react';
import { 
  View, 
  Text, 
  Modal, 
  StyleSheet, 
  TouchableOpacity,
} from 'react-native';
import { COLORS, FONTS } from '../constants/theme';
import { Message } from '../hooks/useChatMessages';

interface ChatHistoryModalProps {
  visible: boolean;
  onClose: () => void;
  messages: Message[];
}

const ChatHistoryModal: React.FC<ChatHistoryModalProps> = ({ 
  visible, 
  onClose,
  messages 
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Chat History</Text>
          
          <View style={styles.historyScrollView}>
            {messages.map((msg: Message, index: number) => (
              <View key={index} style={styles.historyItem}>
                <Text style={styles.historyItemSender}>
                  {msg.role === 'user' ? 'You' : 'AI Assistant'}:
                </Text>
                <Text style={styles.historyItemText}>{msg.content}</Text>
              </View>
            ))}
          </View>
          
          <TouchableOpacity 
            style={styles.button} 
            onPress={onClose}
          >
            <Text style={styles.buttonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: COLORS.gray8,
  },
  historyScrollView: {
    maxHeight: 400,
    marginBottom: 20,
  },
  historyItem: {
    marginBottom: 16,
  },
  historyItemSender: {
    fontWeight: 'bold',
    marginBottom: 4,
    color: COLORS.gray8,
  },
  historyItemText: {
    color: COLORS.gray8,
    lineHeight: 20,
  },
  button: {
    backgroundColor: COLORS.brand,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default ChatHistoryModal; 