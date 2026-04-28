import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Alert } from 'react-native';
import { useAuth } from '../../features/auth/AuthContext';
import { db } from '../../db/drizzle';
import { events, registrations } from '../../db/schema';
import { count, eq } from 'drizzle-orm';
import { Card } from '../../components/Card';
import { Plus, Users, Calendar, Settings, LogOut, ChevronRight, Trash2, QrCode } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';

export default function AdminDashboard() {
  const { user, signOut } = useAuth();
  const [stats, setStats] = useState({ totalEvents: 0, totalRegs: 0 });
  const [eventList, setEventList] = useState<any[]>([]);
  const router = useRouter();
  const isFocused = useIsFocused();

  useEffect(() => {
    if (isFocused) {
      fetchData();
    }
  }, [isFocused]);

  const fetchData = async () => {
    const eCount = await db.select({ value: count() }).from(events);
    const rCount = await db.select({ value: count() }).from(registrations);
    
    setStats({
      totalEvents: eCount[0].value,
      totalRegs: rCount[0].value
    });

    const allEvents = await db.query.events.findMany();
    setEventList(allEvents);
  };

  const handleDelete = async (id: number) => {
    Alert.alert('Delete Event', 'Are you sure you want to delete this event?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: async () => {
          await db.delete(events).where(eq(events.id, id));
          fetchData();
        }
      }
    ]);
  };

  const renderEventItem = ({ item }: { item: any }) => (
    <Card style={styles.eventItem} onPress={() => router.push(`/(admin)/event/${item.id}`)}>
      <View style={styles.eventRow}>
        <View style={styles.eventInfo}>
          <Text style={styles.eventTitle}>{item.title}</Text>
          <Text style={styles.eventDate}>{item.date}</Text>
        </View>
        <ChevronRight size={20} color="#9ca3af" />
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Admin Console</Text>
          <Text style={styles.subtitle}>Welcome, {user?.name}</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={signOut}>
          <LogOut size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.statsContainer}>
          <Card style={[styles.statsCard, { backgroundColor: '#6366f1' }]}>
            <Calendar size={24} color="#fff" />
            <Text style={stats.totalEvents > 9 ? styles.statsValueSmall : styles.statsValue}>{stats.totalEvents}</Text>
            <Text style={styles.statsLabel}>Total Events</Text>
          </Card>
          <Card style={[styles.statsCard, { backgroundColor: '#10b981' }]}>
            <Users size={24} color="#fff" />
            <Text style={stats.totalRegs > 9 ? styles.statsValueSmall : styles.statsValue}>{stats.totalRegs}</Text>
            <Text style={styles.statsLabel}>Registrations</Text>
          </Card>
          <Card 
            style={[styles.statsCard, { backgroundColor: '#111827' }]}
            onPress={() => router.push('/(admin)/scanner')}
          >
            <View style={styles.scanIconContainer}>
              <QrCode size={20} color="#fff" />
            </View>
            <Text style={styles.scanLabel}>Scan Pass</Text>
            <Text style={styles.scanSubLabel}>QR Verify</Text>
          </Card>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Manage Events</Text>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={() => router.push('/(admin)/event/new')}
          >
            <Plus size={20} color="#6366f1" />
            <Text style={styles.addButtonText}>Create</Text>
          </TouchableOpacity>
        </View>

        {eventList.map((item) => (
          <Card 
            key={item.id} 
            style={styles.eventItem} 
            onPress={() => router.push(`/(admin)/event/${item.id}`)}
          >
            <View style={styles.eventRow}>
              <View style={styles.eventInfo}>
                <Text style={styles.eventTitle}>{item.title}</Text>
                <Text style={styles.eventDate}>{item.date}</Text>
                <View style={styles.typeBadge}>
                  <Text style={styles.typeText}>{item.type}</Text>
                </View>
              </View>
              <View style={styles.actionButtons}>
                <TouchableOpacity 
                  style={styles.dashboardDeleteButton} 
                  onPress={() => handleDelete(item.id)}
                >
                  <Trash2 size={18} color="#ef4444" />
                </TouchableOpacity>
                <ChevronRight size={24} color="#9ca3af" />
              </View>
            </View>
          </Card>
        ))}

        {eventList.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No events created yet.</Text>
          </View>
        )}
      </ScrollView>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 30,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 32,
  },
  statsCard: {
    flex: 1,
    padding: 20,
    alignItems: 'flex-start',
    borderWidth: 0,
  },
  statsValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginTop: 12,
  },
  statsValueSmall: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    marginTop: 12,
  },
  statsLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
  },
  scanIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    marginTop: 12,
  },
  scanSubLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#eef2ff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6366f1',
  },
  eventItem: {
    padding: 16,
    marginBottom: 12,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  eventDate: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 6,
  },
  typeBadge: {
    backgroundColor: '#f3f4f6',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeText: {
    fontSize: 11,
    color: '#4b5563',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyText: {
    fontSize: 15,
    color: '#9ca3af',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dashboardDeleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  }
});
