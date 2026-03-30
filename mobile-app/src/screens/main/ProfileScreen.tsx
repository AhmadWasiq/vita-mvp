import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView,
  Switch,
  Alert,
  Modal,
  SafeAreaView,
  TouchableOpacity,
  Image,
  Platform,
  ActivityIndicator
} from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MainTabParamList } from '../../navigation/types';
import { COLORS, FONTS, SIZES, SHADOWS } from '../../constants/theme';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Avatar from '../../components/Avatar';
import List, { ListItem } from '../../components/List';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import memoryService from '../../services/memory';

// @ts-ignore - This type reference is correct at runtime
type Props = BottomTabScreenProps<MainTabParamList, 'Profile'>;

type UserProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  dob: string;
  gender: string;
  bloodType: string;
  allergies: string[];
  medications: string[];
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  avatar: string;
};

const ProfileScreen = ({ navigation }: Props) => {
  // Loading state
  const [isLoading, setIsLoading] = useState(true);
  
  // Mock user profile data with empty medical arrays
  const [userProfile, setUserProfile] = useState<UserProfile>({
    id: '12345',
    name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1 (555) 123-4567',
    dob: '1985-05-15',
    gender: 'Male',
    bloodType: 'O+',
    allergies: [],
    medications: [],
    emergencyContact: {
      name: 'Jane Doe',
      relationship: 'Spouse',
      phone: '+1 (555) 987-6543',
    },
    avatar: 'https://randomuser.me/api/portraits/men/32.jpg',
  });

  // Load medical data from memory service on component mount
  useEffect(() => {
    loadMedicalData();
  }, []);
  
  // Function to load medical data from memory service
  const loadMedicalData = async () => {
    try {
      setIsLoading(true);
      
      // Get medical data from memory service
      const patientMemory = await memoryService.getGeneralMemory();
      
      // Update user profile with medical data
      setUserProfile(prev => ({
        ...prev,
        allergies: patientMemory.allergies || [],
        medications: patientMemory.medications || []
      }));
    } catch (error) {
      console.error('Error loading medical data:', error);
      Alert.alert('Error', 'Could not load your medical information. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Add a medication to both profile state and memory service
  const addMedication = async (medication: string) => {
    try {
      if (!medication) return;
      
      // Update local state
      setUserProfile(prev => ({
        ...prev,
        medications: [...prev.medications, medication]
      }));
      
      // Update memory service
      await memoryService.recordMedication(medication);
    } catch (error) {
      console.error('Error adding medication:', error);
      Alert.alert('Error', 'Could not add medication. Please try again.');
    }
  };
  
  // Add an allergy to both profile state and memory service
  const addAllergy = async (allergy: string) => {
    try {
      if (!allergy) return;
      
      // Update local state
      setUserProfile(prev => ({
        ...prev,
        allergies: [...prev.allergies, allergy]
      }));
      
      // Update memory service
      await memoryService.recordAllergy(allergy);
    } catch (error) {
      console.error('Error adding allergy:', error);
      Alert.alert('Error', 'Could not add allergy. Please try again.');
    }
  };
  
  // Remove a medication from both profile state and memory service
  const removeMedication = async (medication: string) => {
    try {
      // Update local state
      setUserProfile(prev => ({
        ...prev,
        medications: prev.medications.filter(med => med !== medication)
      }));
      
      // Get current general memory
      const generalMemory = await memoryService.getGeneralMemory();
      
      // Update general memory without this medication
      await memoryService.updateGeneralMemory({
        medications: generalMemory.medications.filter(med => med !== medication)
      });
    } catch (error) {
      console.error('Error removing medication:', error);
      Alert.alert('Error', 'Could not remove medication. Please try again.');
    }
  };
  
  // Remove an allergy from both profile state and memory service
  const removeAllergy = async (allergy: string) => {
    try {
      // Update local state
      setUserProfile(prev => ({
        ...prev,
        allergies: prev.allergies.filter(a => a !== allergy)
      }));
      
      // Get current general memory
      const generalMemory = await memoryService.getGeneralMemory();
      
      // Update general memory without this allergy
      await memoryService.updateGeneralMemory({
        allergies: generalMemory.allergies.filter(a => a !== allergy)
      });
    } catch (error) {
      console.error('Error removing allergy:', error);
      Alert.alert('Error', 'Could not remove allergy. Please try again.');
    }
  };

  // State for settings
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  
  // State for edit profile modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingField, setEditingField] = useState<string>('');
  const [editingFieldLabel, setEditingFieldLabel] = useState<string>('');
  const [editValue, setEditValue] = useState<string>('');

  // Handle logout
  const handleLogout = async () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to log out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          onPress: async () => {
            try {
              // Clear auth token
              await AsyncStorage.removeItem('auth_token');
              await AsyncStorage.removeItem('user_role');
              // Update the timestamp to trigger a navigation change in AppNavigator
              await AsyncStorage.setItem('auth_token_timestamp', Date.now().toString());
            } catch (error) {
              console.error('Error logging out:', error);
            }
          },
        },
      ]
    );
  };

  // Handle edit profile field
  const handleEditField = (field: string, label: string, currentValue: string) => {
    setEditingField(field);
    setEditingFieldLabel(label);
    setEditValue(currentValue);
    setEditModalVisible(true);
  };

  // Save edited field
  const saveEditedField = async () => {
    if (editingField && editValue) {
      // Handle special cases for medical info
      if (editingField === 'medications.add') {
        await addMedication(editValue);
      } else if (editingField === 'allergies.add') {
        await addAllergy(editValue);
      } else {
        // Handle other profile fields (mock data update only)
        setUserProfile(prev => {
          const updated = { ...prev };
          
          // Handle nested fields like emergency contact
          if (editingField.includes('.')) {
            const [parent, child] = editingField.split('.');
            if (parent === 'emergencyContact' && child) {
              updated.emergencyContact = {
                ...updated.emergencyContact,
                [child]: editValue
              };
            }
          } else {
            // Handle simple fields
            (updated as any)[editingField] = editValue;
          }
          
          return updated;
        });
      }
    }
    
    setEditModalVisible(false);
    setEditingField('');
    setEditingFieldLabel('');
    setEditValue('');
  };

  // Render allergies and medications
  const renderTagSection = (title: string, items: string[], field: string) => (
    <View style={styles.tagSection}>
      <View style={styles.tagSectionHeader}>
        <Text style={styles.tagSectionTitle}>{title}</Text>
        <Button 
          label="Add" 
          variant="text" 
          size="small"
          leftIcon={<Ionicons name="add-circle-outline" size={16} color={COLORS.brand} />}
          onPress={() => handleEditField(`${field}.add`, `Add ${title}`, '')}
        />
      </View>
      <View style={styles.tagContainer}>
        {items.map((item, index) => (
          <View key={index} style={styles.tag}>
            <Text style={styles.tagText}>{item}</Text>
            <TouchableOpacity 
              style={styles.removeTagButton} 
              onPress={() => {
                Alert.alert(
                  `Remove ${title}`,
                  `Are you sure you want to remove "${item}"?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { 
                      text: 'Remove', 
                      style: 'destructive',
                      onPress: () => {
                        if (field === 'medications') {
                          removeMedication(item);
                        } else if (field === 'allergies') {
                          removeAllergy(item);
                        }
                      }
                    }
                  ]
                );
              }}
            >
              <Ionicons name="close-circle" size={16} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        ))}
        {items.length === 0 && (
          <Text style={styles.emptyTagsText}>No {title.toLowerCase()} added yet</Text>
        )}
      </View>
    </View>
  );

  // Add a function to navigate to medical history
  const navigateToMedicalHistory = () => {
    // Use the root navigator to navigate to MedicalHistory
    navigation.getParent()?.navigate('MedicalHistory');
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.brand} />
          <Text style={styles.loadingText}>Loading profile information...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Profile Header Card */}
        <Card elevation="raised" style={styles.profileHeaderCard}>
          <View style={styles.profileHeader}>
            <Avatar 
              source={{ uri: userProfile.avatar }} 
              size="xlarge"
              initials={userProfile.name.split(' ').map(n => n[0]).join('')}
              onPress={() => handleEditField('avatar', 'Profile Picture', userProfile.avatar)}
            />
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{userProfile.name}</Text>
              <Text style={styles.profileEmail}>{userProfile.email}</Text>
              <Button
                label="Edit Profile"
                variant="outline"
                size="small"
                leftIcon={<Ionicons name="pencil-outline" size={16} color={COLORS.brand} />}
                onPress={() => handleEditField('name', 'Name', userProfile.name)}
                style={styles.editProfileButton}
              />
            </View>
          </View>
        </Card>

        {/* Personal Information */}
        <Card elevation="raised" style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <List>
            <ListItem
              title="Phone"
              subtitle={userProfile.phone}
              leftIcon={<Ionicons name="call-outline" size={22} color={COLORS.gray6} />}
              rightIcon={<Ionicons name="chevron-forward" size={20} color={COLORS.gray5} />}
              onPress={() => handleEditField('phone', 'Phone', userProfile.phone)}
            />
            <ListItem
              title="Date of Birth"
              subtitle={userProfile.dob}
              leftIcon={<Ionicons name="calendar-outline" size={22} color={COLORS.gray6} />}
              rightIcon={<Ionicons name="chevron-forward" size={20} color={COLORS.gray5} />}
              onPress={() => handleEditField('dob', 'Date of Birth', userProfile.dob)}
            />
            <ListItem
              title="Gender"
              subtitle={userProfile.gender}
              leftIcon={<Ionicons name="person-outline" size={22} color={COLORS.gray6} />}
              rightIcon={<Ionicons name="chevron-forward" size={20} color={COLORS.gray5} />}
              onPress={() => handleEditField('gender', 'Gender', userProfile.gender)}
            />
            <ListItem
              title="Blood Type"
              subtitle={userProfile.bloodType}
              leftIcon={<Ionicons name="water-outline" size={22} color={COLORS.gray6} />}
              rightIcon={<Ionicons name="chevron-forward" size={20} color={COLORS.gray5} />}
              onPress={() => handleEditField('bloodType', 'Blood Type', userProfile.bloodType)}
            />
          </List>
        </Card>

        {/* Medical Information */}
        <Card elevation="raised" style={styles.sectionCard}>
          <View style={styles.sectionHeaderWithRefresh}>
            <Text style={styles.sectionTitle}>Medical Information</Text>
            <TouchableOpacity onPress={loadMedicalData}>
              <Ionicons name="refresh" size={20} color={COLORS.brand} />
            </TouchableOpacity>
          </View>
          
          {renderTagSection('Allergies', userProfile.allergies, 'allergies')}
          {renderTagSection('Medications', userProfile.medications, 'medications')}
          <ListItem
              title="Medical History"
              subtitle="View your detailed medical history"
              leftIcon={<Ionicons name="clipboard-outline" size={22} color={COLORS.gray6} />}
              rightIcon={<Ionicons name="chevron-forward" size={20} color={COLORS.gray5} />}
              onPress={navigateToMedicalHistory}
          />
        </Card>

        {/* Emergency Contact */}
        <Card elevation="raised" style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Emergency Contact</Text>
          <List>
            <ListItem
              title="Name"
              subtitle={userProfile.emergencyContact.name}
              leftIcon={<Ionicons name="person-outline" size={22} color={COLORS.gray6} />}
              rightIcon={<Ionicons name="chevron-forward" size={20} color={COLORS.gray5} />}
              onPress={() => handleEditField('emergencyContact.name', 'Emergency Contact Name', userProfile.emergencyContact.name)}
            />
            <ListItem
              title="Relationship"
              subtitle={userProfile.emergencyContact.relationship}
              leftIcon={<Ionicons name="people-outline" size={22} color={COLORS.gray6} />}
              rightIcon={<Ionicons name="chevron-forward" size={20} color={COLORS.gray5} />}
              onPress={() => handleEditField('emergencyContact.relationship', 'Relationship', userProfile.emergencyContact.relationship)}
            />
            <ListItem
              title="Phone"
              subtitle={userProfile.emergencyContact.phone}
              leftIcon={<Ionicons name="call-outline" size={22} color={COLORS.gray6} />}
              rightIcon={<Ionicons name="chevron-forward" size={20} color={COLORS.gray5} />}
              onPress={() => handleEditField('emergencyContact.phone', 'Emergency Contact Phone', userProfile.emergencyContact.phone)}
            />
          </List>
        </Card>

        {/* App Settings */}
        <Card elevation="raised" style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          <List>
            <ListItem
              title="Push Notifications"
              leftIcon={<Ionicons name="notifications-outline" size={22} color={COLORS.gray6} />}
              rightIcon={
                <Switch
                  value={notificationsEnabled}
                  onValueChange={setNotificationsEnabled}
                  trackColor={{ false: COLORS.gray3, true: COLORS.brandLight }}
                  thumbColor={COLORS.white}
                  ios_backgroundColor={COLORS.gray3}
                />
              }
            />
            <ListItem
              title="Dark Mode"
              leftIcon={<Ionicons name="moon-outline" size={22} color={COLORS.gray6} />}
              rightIcon={
                <Switch
                  value={darkModeEnabled}
                  onValueChange={setDarkModeEnabled}
                  trackColor={{ false: COLORS.gray3, true: COLORS.brandLight }}
                  thumbColor={COLORS.white}
                  ios_backgroundColor={COLORS.gray3}
                />
              }
            />
            <ListItem
              title="Biometric Authentication"
              leftIcon={<Ionicons name="finger-print-outline" size={22} color={COLORS.gray6} />}
              rightIcon={
                <Switch
                  value={biometricEnabled}
                  onValueChange={setBiometricEnabled}
                  trackColor={{ false: COLORS.gray3, true: COLORS.brandLight }}
                  thumbColor={COLORS.white}
                  ios_backgroundColor={COLORS.gray3}
                />
              }
            />
          </List>
        </Card>

        {/* Logout Button */}
        <Button
          label="Log Out"
          variant="outline"
          size="large"
          fullWidth
          onPress={handleLogout}
          style={styles.logoutButton}
          textStyle={{ color: COLORS.error }}
          leftIcon={<Ionicons name="log-out-outline" size={20} color={COLORS.error} />}
        />

        {/* Edit Modal */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={editModalVisible}
          onRequestClose={() => setEditModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <Card elevation="high" style={styles.modalContent}>
              <Text style={styles.modalTitle}>Edit {editingFieldLabel}</Text>
              
              <Input
                value={editValue}
                onChangeText={setEditValue}
                placeholder={`Enter ${editingFieldLabel.toLowerCase()}`}
                autoCapitalize="none"
              />
              
              <View style={styles.modalButtons}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  size="medium"
                  onPress={() => setEditModalVisible(false)}
                  style={{ flex: 1, marginRight: 10 }}
                />
                <Button
                  label="Save"
                  variant="primary"
                  size="medium"
                  onPress={saveEditedField}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.gray1,
  },
  container: {
    flex: 1,
    padding: SIZES.medium,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...FONTS.callout,
    color: COLORS.gray6,
    marginTop: SIZES.medium,
  },
  profileHeaderCard: {
    marginBottom: SIZES.medium,
    padding: SIZES.medium,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileInfo: {
    marginLeft: SIZES.large,
    flex: 1,
  },
  profileName: {
    ...FONTS.title3,
    color: COLORS.gray9,
    marginBottom: 4,
  },
  profileEmail: {
    ...FONTS.callout,
    color: COLORS.gray6,
    marginBottom: SIZES.small,
  },
  editProfileButton: {
    alignSelf: 'flex-start',
  },
  sectionCard: {
    marginBottom: SIZES.medium,
    padding: SIZES.medium,
  },
  sectionTitle: {
    ...FONTS.headline,
    color: COLORS.gray8,
    marginBottom: SIZES.medium,
  },
  sectionHeaderWithRefresh: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.medium,
  },
  tagSection: {
    marginBottom: SIZES.medium,
  },
  tagSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.small,
  },
  tagSectionTitle: {
    ...FONTS.subheadBold,
    color: COLORS.gray7,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 5,
  },
  tag: {
    flexDirection: 'row',
    backgroundColor: COLORS.brandGhost,
    borderRadius: SIZES.radiusSmall,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginRight: 8,
    marginBottom: 8,
    alignItems: 'center',
  },
  tagText: {
    ...FONTS.footnote,
    color: COLORS.brand,
    marginRight: 5,
  },
  removeTagButton: {
    padding: 2,
  },
  emptyTagsText: {
    ...FONTS.footnote,
    color: COLORS.gray5,
    fontStyle: 'italic',
  },
  logoutButton: {
    marginVertical: SIZES.large,
    borderColor: COLORS.error,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.large,
  },
  modalContent: {
    width: '100%',
    padding: SIZES.large,
  },
  modalTitle: {
    ...FONTS.headline,
    color: COLORS.gray9,
    marginBottom: SIZES.medium,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SIZES.medium,
  },
});

export default ProfileScreen; 