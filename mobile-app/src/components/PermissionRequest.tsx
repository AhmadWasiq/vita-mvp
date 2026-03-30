import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  Image 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SIZES, SHADOWS } from '../constants/theme';

interface PermissionRequestProps {
  visible: boolean;
  title: string;
  message: string;
  iconName: string;
  onAllow: () => void;
  onDeny: () => void;
}

const PermissionRequest: React.FC<PermissionRequestProps> = ({
  visible,
  title,
  message,
  iconName,
  onAllow,
  onDeny
}) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.iconContainer}>
            <Ionicons name={iconName as any} size={48} color={COLORS.brand} />
          </View>
          
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          
          <View style={styles.buttonContainer}>
            <TouchableOpacity 
              style={[styles.button, styles.denyButton]} 
              onPress={onDeny}
            >
              <Text style={styles.denyButtonText}>Not Now</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.button, styles.allowButton]} 
              onPress={onAllow}
            >
              <Text style={styles.allowButtonText}>Allow</Text>
            </TouchableOpacity>
          </View>
        </View>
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
    padding: SIZES.padding,
  },
  container: {
    width: '85%',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    alignItems: 'center',
    ...SHADOWS.medium,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.brandLighter,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.base * 2,
  },
  title: {
    ...FONTS.title2,
    color: COLORS.gray8,
    marginBottom: SIZES.base,
    textAlign: 'center',
  },
  message: {
    ...FONTS.body,
    color: COLORS.gray6,
    textAlign: 'center',
    marginBottom: SIZES.padding,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: SIZES.base,
  },
  button: {
    paddingVertical: SIZES.base,
    paddingHorizontal: SIZES.padding,
    borderRadius: SIZES.radius,
    flex: 1,
    marginHorizontal: SIZES.base / 2,
    alignItems: 'center',
  },
  denyButton: {
    backgroundColor: COLORS.gray1,
  },
  allowButton: {
    backgroundColor: COLORS.brand,
  },
  denyButtonText: {
    ...FONTS.bodyBold,
    color: COLORS.gray7,
  },
  allowButtonText: {
    ...FONTS.bodyBold,
    color: COLORS.white,
  },
});

export default PermissionRequest; 