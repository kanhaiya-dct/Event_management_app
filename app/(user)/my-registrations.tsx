import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity } from 'react-native';
import { useAuth } from '../../features/auth/AuthContext';
import { db } from '../../db/drizzle';
import { registrations, events } from '../../db/schema';
import { eq, desc } from 'drizzle-orm';
import { Card } from '../../components/Card';
import { ArrowLeft, Ticket, Clock, CheckCircle, XCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';

export default function MyRegistrationsScreen() {
  const { user } = useAuth();
  const [apps, setApps] = useState<any[]>([]);
  const router = useRouter();
  const isFocused = useIsFocused();

  useEffect(() => {
    if (isFocused) {
      fetchRegistrations();
    }
  }, [isFocused]);

  const fetchRegistrations = async () => {
    if (!user) return;
    
    const results = await db.select({
      id: registrations.id,
      status: registrations.status,
      createdAt: registrations.createdAt,
      event: events
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .where(eq(registrations.userId, user.id))
    .orderBy(desc(registrations.createdAt));

    setApps(results);
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'approved': return styles.statusApproved;
      case 'rejected': return styles.statusRejected;
      default: return styles.statusPending;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle size={14} color="#059669" />;
      case 'rejected': return <XCircle size={14} color="#dc2626" />;
      default: return <Clock size={14} color="#d97706" />;
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <Card 
      style={styles.regCard}
      onPress={item.status === 'approved' ? () => router.push(`/(user)/pass/${item.id}`) : undefined}
    >
      <View style={styles.cardHeader}>
        <Image source={{ uri: item.event.imageUrl }} style={styles.eventThumb} />
        <View style={styles.eventInfo}>
          <Text style={styles.eventTitle} numberOfLines={1}>{item.event.title}</Text>
          <Text style={styles.eventDate}>{item.event.date}</Text>
          
          <View style={[styles.statusBadge, getStatusStyle(item.status)]}>
            {getStatusIcon(item.status)}
            <Text style={[styles.statusText, { color: item.status === 'approved' ? '#059669' : item.status === 'rejected' ? '#dc2626' : '#d97706' }]}>
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </Text>
          </View>
        </View>
      </View>
      
      {item.status === 'approved' && (
        <TouchableOpacity 
          style={styles.passButton}
          onPress={() => router.push(`/(user)/pass/${item.id}`)}
        >
          <Ticket size={18} color="#6366f1" />
          <Text style={styles.passButtonText}>View Event Pass</Text>
        </TouchableOpacity>
      )}
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Registrations</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={apps}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ticket size={64} color="#e5e7eb" />
            <Text style={styles.emptyText}>You haven't registered for any events yet.</Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  listContent: {
    padding: 20,
  },
  regCard: {
    marginBottom: 16,
    padding: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    gap: 16,
  },
  eventThumb: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  eventInfo: {
    flex: 1,
    justifyContent: 'center',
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
    marginBottom: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 6,
  },
  statusPending: {
    backgroundColor: '#fef3c7',
  },
  statusApproved: {
    backgroundColor: '#d1fae5',
  },
  statusRejected: {
    backgroundColor: '#fee2e2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  passButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  passButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6366f1',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  emptyText: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 16,
    maxWidth: '80%',
  }
});
