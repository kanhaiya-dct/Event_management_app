import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { db } from '../../../db/drizzle';
import { registrations, users, events } from '../../../db/schema';
import { eq, and } from 'drizzle-orm';
import { Card } from '../../../components/Card';
import { ArrowLeft, Phone, Mail, Check, X, ExternalLink } from 'lucide-react-native';
import { FontAwesome } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function EventApplicationsScreen() {
  const { eventId } = useLocalSearchParams();
  const router = useRouter();
  const [apps, setApps] = useState<any[]>([]);
  const [event, setEvent] = useState<any>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('all');

  useEffect(() => {
    fetchEvent();
    fetchApplications();
  }, [eventId, filter]);

  const fetchEvent = async () => {
    const result = await db.query.events.findFirst({
      where: eq(events.id, Number(eventId))
    });
    setEvent(result);
  };

  const fetchApplications = async () => {
    let query = db.select({
      id: registrations.id,
      status: registrations.status,
      linkedinProfile: registrations.linkedinProfile,
      githubProfile: registrations.githubProfile,
      user: users
    })
      .from(registrations)
      .innerJoin(users, eq(registrations.userId, users.id))
      .where(eq(registrations.eventId, Number(eventId)));

    if (filter !== 'all') {
      // @ts-ignore
      query = query.where(and(eq(registrations.eventId, Number(eventId)), eq(registrations.status, filter)));
    }

    const results = await query;
    setApps(results);
  };

  const handleApprove = async (regId: number, userName: string, userId: number) => {
    try {
      const qrData = `EVENT-${eventId}-USER-${userId}-${Date.now()}`;

      await db.update(registrations)
        .set({
          status: 'approved',
          qrCodeData: qrData
        })
        .where(eq(registrations.id, regId))
        .execute();

      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Registration Approved! 🎉",
          body: `Hi ${userName}, your registration for ${event?.title} has been approved. Check your pass!`,
        },
        trigger: null,
      });

      Alert.alert('Approved', `User ${userName} has been approved and notified.`);
      fetchApplications();
    } catch (error) {
      Alert.alert('Error', 'Failed to approve application');
    }
  };

  const handleReject = async (regId: number) => {
    Alert.alert('Reject Application', 'Are you sure?', [
      { text: 'Cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          await db.update(registrations)
            .set({ status: 'rejected' })
            .where(eq(registrations.id, regId))
            .execute();
          fetchApplications();
        }
      }
    ]);
  };

  const renderItem = ({ item }: { item: any }) => (
    <Card style={styles.appCard}>
      <View style={styles.userInfo}>
        <View style={styles.userAvatar}>
          <Text style={styles.avatarText}>{item.user.name.charAt(0)}</Text>
        </View>
        <View style={styles.userTextInfo}>
          <Text style={styles.userName}>{item.user.name}</Text>
          <View style={styles.contactRow}>
            <Mail size={12} color="#6b7280" />
            <Text style={styles.contactText}>{item.user.email}</Text>
          </View>
          <View style={styles.contactRow}>
            <Phone size={12} color="#6b7280" />
            <Text style={styles.contactText}>{item.user.phone}</Text>
          </View>
        </View>
        <View style={[styles.statusBadge, item.status === 'approved' ? styles.badgeApproved : item.status === 'rejected' ? styles.badgeRejected : styles.badgePending]}>
          <Text style={[styles.badgeText, item.status === 'approved' ? styles.textApproved : item.status === 'rejected' ? styles.textRejected : styles.textPending]}>
            {item.status}
          </Text>
        </View>
      </View>

      <View style={styles.profileLinks}>
        {item.linkedinProfile && (
          <TouchableOpacity
            style={styles.profileLink}
            onPress={() => Linking.openURL(item.linkedinProfile)}
          >
            <FontAwesome name="linkedin-square" size={16} color="#0077b5" />
            <Text style={styles.profileLinkText} numberOfLines={1}>LinkedIn Profile</Text>
            <ExternalLink size={12} color="#9ca3af" />
          </TouchableOpacity>
        )}
        {item.githubProfile && (
          <TouchableOpacity
            style={styles.profileLink}
            onPress={() => Linking.openURL(item.githubProfile)}
          >
            <FontAwesome name="github" size={16} color="#181717" />
            <Text style={styles.profileLinkText} numberOfLines={1}>GitHub Profile</Text>
            <ExternalLink size={12} color="#9ca3af" />
          </TouchableOpacity>
        )}
      </View>

      {item.status === 'pending' && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.approveBtn]}
            onPress={() => handleApprove(item.id, item.user.name, item.user.id)}
          >
            <Check size={18} color="#fff" />
            <Text style={styles.actionText}>Approve</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.rejectBtn]}
            onPress={() => handleReject(item.id)}
          >
            <X size={18} color="#ef4444" />
            <Text style={[styles.actionText, { color: '#ef4444' }]}>Reject</Text>
          </TouchableOpacity>
        </View>
      )}
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Applications</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>{event?.title}</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.filterBar}>
        {(['all', 'pending', 'approved'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterTabText, filter === f && styles.filterTabTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={apps}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No applications found</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#6b7280',
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  filterTabActive: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
  },
  filterTabTextActive: {
    color: '#fff',
  },
  listContent: {
    padding: 20,
  },
  appCard: {
    padding: 16,
    marginBottom: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#eef2ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#6366f1',
  },
  userTextInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  contactText: {
    fontSize: 12,
    color: '#6b7280',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgePending: { backgroundColor: '#fef3c7' },
  badgeApproved: { backgroundColor: '#d1fae5' },
  badgeRejected: { backgroundColor: '#fee2e2' },
  badgeText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  textPending: { color: '#d97706' },
  textApproved: { color: '#059669' },
  textRejected: { color: '#dc2626' },
  profileLinks: {
    marginTop: 12,
    gap: 8,
  },
  profileLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  profileLinkText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  actions: {
    flexDirection: 'row',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  approveBtn: {
    backgroundColor: '#6366f1',
  },
  rejectBtn: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 60,
  },
  emptyText: {
    fontSize: 15,
    color: '#9ca3af',
  }
});
