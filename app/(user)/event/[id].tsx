import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Alert, ActivityIndicator, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { db } from '../../../db/drizzle';
import { events, registrations } from '../../../db/schema';
import { eq, and } from 'drizzle-orm';
import { useAuth } from '../../../features/auth/AuthContext';
import { ArrowLeft, Calendar, MapPin, User } from 'lucide-react-native';
import { FontAwesome } from '@expo/vector-icons';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { Modal } from 'react-native';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const router = useRouter();
  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [registrationData, setRegistrationData] = useState<any>(null);
  const [showRegModal, setShowRegModal] = useState(false);
  const [profiles, setProfiles] = useState({ linkedin: '', github: '' });

  useEffect(() => {
    fetchEvent();
    checkRegistration();
  }, [id]);

  const fetchEvent = async () => {
    try {
      const result = await db.query.events.findFirst({
        where: eq(events.id, Number(id))
      });
      setEvent(result);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };
  const checkRegistration = async () => {
    if (!user) return;
    const result = await db.query.registrations.findFirst({
      where: and(
        eq(registrations.userId, user.id),
        eq(registrations.eventId, Number(id))
      )
    });
    if (result) setRegistrationData(result);
  };

  const handleRegister = async () => {
    if (!user) return;
    if (!profiles.linkedin || !profiles.github) {
      Alert.alert('Required Fields', 'Please provide both LinkedIn and GitHub profiles.');
      return;
    }

    setRegistering(true);
    try {
      await db.insert(registrations).values({
        userId: user.id,
        eventId: Number(id),
        status: 'pending',
        linkedinProfile: profiles.linkedin,
        githubProfile: profiles.github
      });
      setShowRegModal(false);
      checkRegistration();
      Alert.alert('Success', 'Application submitted! Please wait for admin approval.');
    } catch (error) {
      Alert.alert('Error', 'Failed to register. Please try again.');
    } finally {
      setRegistering(false);
    }
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'approved': return { color: '#10b981', label: 'Approved', bg: '#ecfdf5' };
      case 'rejected': return { color: '#ef4444', label: 'Rejected', bg: '#fef2f2' };
      default: return { color: '#f59e0b', label: 'Pending Approval', bg: '#fffbeb' };
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.errorContainer}>
        <Text>Event not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
        <View style={styles.imageContainer}>
          <Image source={{ uri: event.imageUrl }} style={styles.image} />
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText}>{event.type}</Text>
          </View>
          <Text style={styles.title}>{event.title}</Text>

          <View style={styles.infoRow}>
            <View style={styles.iconBox}>
              <Calendar size={20} color="#6366f1" />
            </View>
            <View>
              <Text style={styles.infoLabel}>Date</Text>
              <Text style={styles.infoValue}>{event.date}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.iconBox}>
              <MapPin size={20} color="#6366f1" />
            </View>
            <View>
              <Text style={styles.infoLabel}>Location</Text>
              <Text style={styles.infoValue}>{event.location}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.iconBox}>
              <User size={20} color="#6366f1" />
            </View>
            <View>
              <Text style={styles.infoLabel}>Organizer</Text>
              <Text style={styles.infoValue}>Eventra Official</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>About Event</Text>
          <Text style={styles.description}>{event.description}</Text>

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {registrationData ? (
          <View style={[styles.statusContainer, { backgroundColor: getStatusConfig(registrationData.status).bg }]}>
            <Text style={[styles.statusText, { color: getStatusConfig(registrationData.status).color }]}>
              Status: {getStatusConfig(registrationData.status).label}
            </Text>
            {registrationData.status === 'approved' && (
              <Button
                title="View Pass"
                onPress={() => router.push(`/(user)/pass/${registrationData.id}`)}
                style={{ marginTop: 12 }}
              />
            )}
          </View>
        ) : (
          <Button
            title="Register Now"
            onPress={() => setShowRegModal(true)}
            style={styles.footerButton}
          />
        )}
      </View>

      <Modal
        visible={showRegModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Complete Registration</Text>
            <Text style={styles.modalSubtitle}>Provide your profiles for the organizer to review.</Text>

            <Input
              label="LinkedIn Profile"
              placeholder="https://linkedin.com/in/username"
              value={profiles.linkedin}
              onChangeText={(t) => setProfiles({ ...profiles, linkedin: t })}
              leftIcon={<FontAwesome name="linkedin-square" size={20} color="#6366f1" />}
            />

            <Input
              label="GitHub Profile"
              placeholder="https://github.com/username"
              value={profiles.github}
              onChangeText={(t) => setProfiles({ ...profiles, github: t })}
              leftIcon={<FontAwesome name="github" size={20} color="#6366f1" />}
            />

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                onPress={() => setShowRegModal(false)}
                variant="outline"
                style={{ flex: 1 }}
              />
              <Button
                title="Submit"
                onPress={handleRegister}
                loading={registering}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    position: 'relative',
    height: 300,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 24,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    backgroundColor: '#fff',
    marginTop: -30,
  },
  typeBadge: {
    backgroundColor: '#eef2ff',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 12,
  },
  typeText: {
    color: '#6366f1',
    fontWeight: '700',
    fontSize: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 16,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  divider: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    color: '#4b5563',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  footerButton: {
    width: '100%',
  },
  statusContainer: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  }
});
