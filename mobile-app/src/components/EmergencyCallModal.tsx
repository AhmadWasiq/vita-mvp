import React from 'react';
import { 
  View, 
  Text, 
  Modal, 
  StyleSheet, 
  TouchableOpacity, 
  Platform, 
  Linking, 
  Animated 
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SHADOWS } from '../constants/theme';

interface EmergencyCallModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirmCall: () => void;
}

const EmergencyCallModal: React.FC<EmergencyCallModalProps> = ({ 
  visible, 
  onClose, 
  onConfirmCall 
}) => {
  // Animation values
  const [animation] = React.useState(new Animated.Value(0));
  
  // Animate when the modal becomes visible
  React.useEffect(() => {
    if (visible) {
      Animated.spring(animation, {
        toValue: 1,
        useNativeDriver: true,
        friction: 8,
        tension: 40
      }).start();
    } else {
      animation.setValue(0);
    }
  }, [visible]);
  
  // Animation styles
  const containerStyle = {
    transform: [
      {
        scale: animation.interpolate({
          inputRange: [0, 1],
          outputRange: [0.8, 1]
        })
      }
    ],
    opacity: animation.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1]
    })
  };
  
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.container, containerStyle]}>
          <LinearGradient
            colors={['#f43f5e', '#e11d48']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <View style={styles.iconContainer}>
              <Ionicons name="warning-outline" size={32} color="white" />
            </View>
            <Text style={styles.title}>Emergency Call</Text>
          </LinearGradient>
          
          <View style={styles.content}>
            <Text style={styles.message}>
              This will dial emergency services (15).
            </Text>
            <Text style={styles.description}>
              Only proceed if you are experiencing a genuine medical emergency requiring immediate attention.
            </Text>
            
            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.callButton}
                onPress={onConfirmCall}
                activeOpacity={0.7}
              >
                <LinearGradient
                  colors={['#f43f5e', '#e11d48']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.callButtonGradient}
                >
                  <Text style={styles.callButtonText}>Call Emergency</Text>
                  <Ionicons name="call" size={18} color="white" style={styles.callIcon} />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    ...SHADOWS.medium,
  },
  header: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  title: {
    ...FONTS.title2,
    color: 'white',
    fontWeight: 'bold',
  },
  content: {
    padding: 20,
  },
  message: {
    ...FONTS.title3,
    color: COLORS.gray8,
    marginBottom: 8,
  },
  description: {
    ...FONTS.body,
    color: COLORS.gray3,
    marginBottom: 24,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    minWidth: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    ...FONTS.subhead,
    color: COLORS.gray8,
  },
  callButton: {
    minWidth: 160,
    borderRadius: 8,
    overflow: 'hidden',
    ...SHADOWS.small,
  },
  callButtonGradient: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callButtonText: {
    ...FONTS.subheadBold,
    color: 'white',
  },
  callIcon: {
    marginLeft: 8,
  },
});

export default EmergencyCallModal;

// Helper function to make emergency calls (exported for use in other components)
export const makeEmergencyCall = () => {
  // Emergency number (15 in your case)
  const emergencyNumber = '15';
  
  // Create the tel URI
  const phoneNumber = `tel:${emergencyNumber}`;
  
  // Open phone dialer with the emergency number
  Linking.canOpenURL(phoneNumber)
    .then(supported => {
      if (!supported) {
        console.error('Phone calls are not supported on this device');
        return;
      }
      return Linking.openURL(phoneNumber);
    })
    .catch(error => console.error('Error opening phone dialer:', error));
}; 