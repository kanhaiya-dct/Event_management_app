import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, FlatList, Image } from 'react-native';
import { useAuth } from '../../features/auth/AuthContext';
import { db } from '../../db/drizzle';
import { events, registrations } from '../../db/schema';
import { seedEvents } from '../../utils/seed';
import { Card } from '../../components/Card';
import { Search, MapPin, Calendar, Bell, LogOut } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { eq, like, or, SQL, and } from 'drizzle-orm';
import { useIsFocused } from '@react-navigation/native';

const CATEGORIES = ['All', 'Hackathon', 'Workshop', 'Meetup'];

export default function UserHomeScreen() {
  const { user, signOut } = useAuth();
  const [eventList, setEventList] = useState<any[]>([]);
  const [userRegs, setUserRegs] = useState<Record<number, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const router = useRouter();
  const isFocused = useIsFocused();

  useEffect(() => {
    const init = async () => {
      await seedEvents();
      fetchEvents();
    };
    if (isFocused) {
      init();
    }
  }, [isFocused]);

  useEffect(() => {
    fetchEvents();
  }, [searchQuery, selectedCategory]);

  const fetchEvents = async () => {
    let results;
    
    if (searchQuery || selectedCategory !== 'All') {
      const conditions: SQL[] = [];
      if (searchQuery) {
        conditions.push(
          or(
            like(events.title, `%${searchQuery}%`),
            like(events.description, `%${searchQuery}%`)
          )!
        );
      }
      if (selectedCategory !== 'All') {
        conditions.push(eq(events.type, selectedCategory as any));
      }
      
      results = await db.select().from(events).where(and(...conditions));
    } else {
      results = await db.select().from(events);
    }

    setEventList(results);

    if (user) {
      const regs = await db.query.registrations.findMany({
        where: eq(registrations.userId, user.id)
      });
      const regMap = regs.reduce((acc, curr) => ({ ...acc, [curr.eventId]: curr.status }), {});
      setUserRegs(regMap);
    }
  };

  const renderEventCard = ({ item }: { item: any }) => (
    <Card
      style={styles.eventCard}
      onPress={() => router.push(`/(user)/event/${item.id}`)}
    >
      <Image source={{ uri: item.imageUrl }} style={styles.eventImage} />
      <View style={styles.eventBadge}>
        <Text style={styles.badgeText}>{item.type}</Text>
      </View>
      {userRegs[item.id] && (
        <View style={[styles.statusBadge, styles[`statusBadge_${userRegs[item.id]}` as keyof typeof styles] as any]}>
          <Text style={styles.statusBadgeText}>
            {userRegs[item.id].charAt(0).toUpperCase() + userRegs[item.id].slice(1)}
          </Text>
        </View>
      )}
      <View style={styles.eventInfo}>
        <Text style={styles.eventTitle} numberOfLines={1}>{item.title}</Text>
        <View style={styles.eventMeta}>
          <Calendar size={14} color="#6b7280" />
          <Text style={styles.eventMetaText}>{item.date}</Text>
        </View>
        <View style={styles.eventMeta}>
          <MapPin size={14} color="#6b7280" />
          <Text style={styles.eventMetaText}>{item.location}</Text>
        </View>
        <TouchableOpacity
          style={styles.viewButton}
          onPress={() => router.push(`/(user)/event/${item.id}`)}
        >
          <Text style={styles.viewButtonText}>View Details</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name.split(' ')[0]} 👋</Text>
          <Text style={styles.subtitle}>Find your next event</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/(user)/my-registrations')}>
            <Bell size={24} color="#374151" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} onPress={signOut}>
            <LogOut size={24} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Search size={20} color="#9ca3af" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search events..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.filterChip, selectedCategory === cat && styles.filterChipActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.filterText, selectedCategory === cat && styles.filterTextActive]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={eventList}
        renderItem={renderEventCard}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No events found</Text>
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
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 24,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: '#1f2937',
  },
  filterContainer: {
    marginBottom: 16,
  },
  filterScroll: {
    paddingHorizontal: 24,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  filterChipActive: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  filterTextActive: {
    color: '#fff',
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  eventCard: {
    padding: 0,
    marginBottom: 20,
  },
  eventImage: {
    width: '100%',
    height: 180,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  eventBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6366f1',
  },
  eventInfo: {
    padding: 16,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  eventMetaText: {
    fontSize: 14,
    color: '#6b7280',
  },
  viewButton: {
    marginTop: 12,
    backgroundColor: '#eef2ff',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6366f1',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#9ca3af',
  },
  statusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusBadge_pending: {
    backgroundColor: '#fffbeb',
    borderColor: '#f59e0b',
  },
  statusBadge_approved: {
    backgroundColor: '#ecfdf5',
    borderColor: '#10b981',
  },
  statusBadge_rejected: {
    backgroundColor: '#fef2f2',
    borderColor: '#ef4444',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1f2937',
  }
});
