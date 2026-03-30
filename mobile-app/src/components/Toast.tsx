import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SIZES } from '../constants/theme';

type ToastType = 'success' | 'error' | 'info' | 'warning';

type ToastProps = {
  visible: boolean;
  message: string;
  type?: ToastType;
  duration?: number;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
  position?: 'top' | 'bottom';
};

// Toast context for global usage
export const ToastContext = React.createContext<{
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  hideToast: () => void;
}>({
  showToast: () => {},
  hideToast: () => {},
});

// Hook for using toast outside of the component tree
export const useToast = () => React.useContext(ToastContext);

const Toast: React.FC<ToastProps> = ({
  visible,
  message,
  type = 'info',
  duration = 3000,
  onDismiss,
  style,
  position = 'top',
}) => {
  const { height } = Dimensions.get('window');
  const translateY = useRef(new Animated.Value(position === 'top' ? -100 : height)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const [isVisible, setIsVisible] = useState(visible);

  // Timer for auto-dismiss
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Get icon based on type
  const getIcon = () => {
    switch (type) {
      case 'success':
        return 'checkmark-circle';
      case 'error':
        return 'alert-circle';
      case 'warning':
        return 'warning';
      case 'info':
      default:
        return 'information-circle';
    }
  };

  // Get icon color based on type
  const getIconColor = () => {
    switch (type) {
      case 'success':
        return COLORS.success;
      case 'error':
        return COLORS.error;
      case 'warning':
        return COLORS.warning;
      case 'info':
      default:
        return COLORS.info;
    }
  };

  // Get background color based on type
  const getBackgroundColor = () => {
    switch (type) {
      case 'success':
        return COLORS.success + '10'; // 10% opacity
      case 'error':
        return COLORS.error + '10';
      case 'warning':
        return COLORS.warning + '10';
      case 'info':
      default:
        return COLORS.info + '10';
    }
  };

  // Handle showing and hiding the toast
  useEffect(() => {
    if (visible) {
      setIsVisible(true);
      const toPosition = position === 'top' ? SIZES.xlarge : height - 120;
      
      // Show animation
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: toPosition,
          duration: 300,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
      ]).start();

      // Set timer for auto-dismiss
      timerRef.current = setTimeout(() => {
        dismissToast();
      }, duration);
    } else {
      dismissToast();
    }

    return () => {
      // Clear timer on unmount
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [visible]);

  const dismissToast = () => {
    // Hide animation
    const toPosition = position === 'top' ? -100 : height;
    
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: toPosition,
        duration: 300,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        easing: Easing.ease,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsVisible(false);
      if (onDismiss) onDismiss();
    });

    // Clear timer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  if (!isVisible) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        position === 'top' ? styles.topPosition : styles.bottomPosition,
        { 
          transform: [{ translateY }],
          opacity,
          backgroundColor: getBackgroundColor(),
        },
        style,
      ]}
    >
      <View style={styles.content}>
        <Ionicons name={getIcon()} size={24} color={getIconColor()} />
        <Text style={styles.message}>{message}</Text>
      </View>
      
      <TouchableOpacity 
        onPress={dismissToast} 
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        style={styles.dismissButton}
      >
        <Ionicons name="close" size={16} color={COLORS.gray7} />
      </TouchableOpacity>
    </Animated.View>
  );
};

// Toast Provider Component
export const ToastProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [toastConfig, setToastConfig] = useState({
    visible: false,
    message: '',
    type: 'info' as ToastType,
    duration: 3000,
  });

  const showToast = (message: string, type: ToastType = 'info', duration: number = 3000) => {
    setToastConfig({
      visible: true,
      message,
      type,
      duration,
    });
  };

  const hideToast = () => {
    setToastConfig(prev => ({
      ...prev,
      visible: false,
    }));
  };

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}
      <Toast
        visible={toastConfig.visible}
        message={toastConfig.message}
        type={toastConfig.type as ToastType}
        duration={toastConfig.duration}
        onDismiss={hideToast}
        position="top"
      />
    </ToastContext.Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: SIZES.large,
    right: SIZES.large,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SIZES.medium,
    paddingVertical: SIZES.small,
    borderRadius: SIZES.radius,
    shadowColor: COLORS.gray8,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1000,
  },
  topPosition: {
    top: 0,
  },
  bottomPosition: {
    bottom: 0,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  message: {
    ...FONTS.body,
    color: COLORS.gray9,
    marginLeft: SIZES.small,
    flex: 1,
  },
  dismissButton: {
    padding: SIZES.small,
    marginLeft: SIZES.small,
  },
});

export default Toast; 