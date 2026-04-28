import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Image, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { db } from '../../../db/drizzle';
import { events } from '../../../db/schema';
import { eq } from 'drizzle-orm';
import { Input } from '../../../components/Input';
import { Button } from '../../../components/Button';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ExpoLocation from 'expo-location';
import { ArrowLeft, Trash2, Camera, MapPin, Calendar as CalendarIcon } from 'lucide-react-native';

const TYPES = ['Hackathon', 'Workshop', 'Meetup', 'Other'];

export default function AdminEventDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const isNew = id === 'new';

  const [form, setForm] = useState<{
    id?: number;
    title: string;
    description: string;
    date: string;
    location: string;
    type: string;
    imageUrl: string;
  }>({
    title: '',
    description: '',
    date: new Date().toLocaleString(),
    location: '',
    type: 'Other',
    imageUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=800&auto=format&fit=crop'
  });
  const [customType, setCustomType] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateValue, setDateValue] = useState(new Date());
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew) {
      fetchEvent();
    }
  }, [id]);

  const fetchEvent = async () => {
    const result = await db.query.events.findFirst({
      where: eq(events.id, Number(id))
    });
    if (result) {
      setForm(result as any);
      if (!TYPES.includes(result.type)) {
        setForm(prev => ({ ...prev, type: 'Other' }));
        setCustomType(result.type);
      }
      setDateValue(new Date(result.date) || new Date());
    }
    setLoading(false);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled) {
      setForm({ ...form, imageUrl: result.assets[0].uri });
    }
  };

  const getCurrentLocation = async () => {
    let { status } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission denied', 'Location permission is required to get your current location.');
      return;
    }

    let location = await ExpoLocation.getCurrentPositionAsync({});
    const reverseGeocode = await ExpoLocation.reverseGeocodeAsync({
      latitude: location.coords.latitude,
      longitude: location.coords.longitude
    });

    if (reverseGeocode.length > 0) {
      const address = reverseGeocode[0];
      const locationString = `${address.city}, ${address.region}, ${address.country}`;
      setForm({ ...form, location: locationString });
    }
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDateValue(selectedDate);
      setForm({ ...form, date: selectedDate.toLocaleString() });
    }
  };

  const handleSave = async () => {
    const finalType = form.type === 'Other' ? customType : form.type;

    if (!form.title || !form.description || !form.date || !form.location || !finalType) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const payload: any = {
      ...form,
      type: finalType
    };
    delete payload.id;

    setSaving(true);
    try {
      if (isNew) {
        await db.insert(events).values(payload);
        Alert.alert('Success', 'Event created successfully');
      } else {
        await db.update(events).set(payload).where(eq(events.id, Number(id)));
        Alert.alert('Success', 'Event updated successfully');
      }
      router.back();
    } catch (error) {
      Alert.alert('Error', 'Failed to save event');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Event', 'Are you sure?', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await db.delete(events).where(eq(events.id, Number(id)));
          router.replace('/(admin)/dashboard');
        }
      }
    ]);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator /></View>;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{isNew ? 'New Event' : 'Edit Event'}</Text>
        {!isNew ? (
          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
            <Trash2 size={20} color="#ef4444" />
          </TouchableOpacity>
        ) : <View style={{ width: 44 }} />}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          <Image source={{ uri: form.imageUrl }} style={styles.previewImage} />
          <View style={styles.imageOverlay}>
            <Camera size={24} color="#fff" />
            <Text style={styles.imagePickerText}>Change Photo</Text>
          </View>
        </TouchableOpacity>

        <Input
          label="Event Title"
          value={form.title}
          onChangeText={(v) => setForm({ ...form, title: v })}
          placeholder="e.g. Annual Tech Summit"
        />

        <Input
          label="Description"
          value={form.description}
          onChangeText={(v) => setForm({ ...form, description: v })}
          placeholder="Describe your event..."
          style={{ height: 100 }}
          multiline
        />

        <View style={styles.section}>
          <Text style={styles.label}>Date & Time</Text>
          <TouchableOpacity style={styles.pickerButton} onPress={() => setShowDatePicker(true)}>
            <CalendarIcon size={20} color="#6366f1" />
            <Text style={styles.pickerButtonText}>{form.date}</Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={dateValue}
              mode="datetime"
              is24Hour={true}
              onChange={onDateChange}
            />
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Location</Text>
          <View style={styles.locationContainer}>
            <Input
              value={form.location}
              onChangeText={(v) => setForm({ ...form, location: v })}
              placeholder="e.g. San Francisco, CA"
              containerStyle={{ flex: 1, marginBottom: 0 }}
            />
            <TouchableOpacity style={styles.locationButton} onPress={getCurrentLocation}>
              <MapPin size={20} color="#6366f1" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Event Type</Text>
          <View style={styles.typeGrid}>
            {TYPES.map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.typeChip, form.type === t && styles.typeChipActive]}
                onPress={() => setForm({ ...form, type: t })}
              >
                <Text style={[styles.typeChipText, form.type === t && styles.typeChipTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {form.type === 'Other' && (
            <Input
              label="Specify Event Type"
              value={customType}
              onChangeText={setCustomType}
              placeholder="Enter event type..."
              containerStyle={{ marginTop: 12 }}
            />
          )}
        </View>

        {!isNew && (
          <Button
            title="View Applications"
            onPress={() => router.push(`/(admin)/applications/${id}`)}
            variant="outline"
            style={styles.appsButton}
          />
        )}

        <Button
          title={isNew ? "Create Event" : "Save Changes"}
          onPress={handleSave}
          loading={saving}
          style={styles.saveButton}
        />

        <View style={{ height: 40 }} />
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  scrollContent: {
    padding: 24,
  },
  imagePicker: {
    width: '100%',
    height: 200,
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    position: 'absolute',
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  imagePickerText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    gap: 12,
  },
  pickerButtonText: {
    fontSize: 16,
    color: '#1f2937',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  locationButton: {
    width: 50,
    height: 50,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
    marginLeft: 4,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  typeChipActive: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  typeChipText: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '600',
  },
  typeChipTextActive: {
    color: '#fff',
  },
  appsButton: {
    marginTop: 20,
    marginBottom: 12,
  },
  saveButton: {
    marginTop: 12,
  }
});
