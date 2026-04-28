import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { ArrowLeft, Zap, ZapOff, RefreshCw } from 'lucide-react-native';
import { db } from '../../db/drizzle';
import { registrations, events, users } from '../../db/schema';
import { eq, and } from 'drizzle-orm';

import { useAuth } from '../../features/auth/AuthContext';
import { useLocalSearchParams } from 'expo-router';

export default function AdminScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [torch, setTorch] = useState(false);
  const router = useRouter();

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>We need your permission to show the camera</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);

    try {
      // Data format: EVENT-${eventId}-USER-${userId}-${timestamp}
      if (!data.startsWith('EVENT-')) {
        Alert.alert('Invalid QR', 'This QR code is not a valid Eventra pass.', [
          { text: 'Scan Again', onPress: () => setScanned(false) }
        ]);
        return;
      }

      const result = await db.select({
        id: registrations.id,
        status: registrations.status,
        event: events,
        user: users
      })
      .from(registrations)
      .innerJoin(events, eq(registrations.eventId, events.id))
      .innerJoin(users, eq(registrations.userId, users.id))
      .where(eq(registrations.qrCodeData, data))
      .limit(1);

      if (result.length > 0) {
        const reg = result[0];
        if (reg.status === 'approved') {
          Alert.alert(
            'Registration Approved ✅',
            `Welcome to the event, ${reg.user.name}! 🎉\n\nWe are excited to have you here at ${reg.event.title}.`,
            [{ text: 'Great!', onPress: () => setScanned(false) }]
          );
        } else {
          Alert.alert(
            'Access Denied ❌',
            `Status: ${reg.status.toUpperCase()}\nUser: ${reg.user.name}\n\nThis registration is not approved yet.`,
            [{ text: 'Try Again', onPress: () => setScanned(false) }]
          );
        }
      } else {
        Alert.alert('Invalid Pass ❌', 'No registration found for this QR code.', [
          { text: 'Scan Again', onPress: () => setScanned(false) }
        ]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to verify pass.');
      setScanned(false);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        enableTorch={torch}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.iconButton} onPress={() => router.back()}>
              <ArrowLeft size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Scan Pass</Text>
            <TouchableOpacity style={styles.iconButton} onPress={() => setTorch(!torch)}>
              {torch ? <ZapOff size={24} color="#fff" /> : <Zap size={24} color="#fff" />}
            </TouchableOpacity>
          </View>

          <View style={styles.scannerBox}>
            <View style={styles.cornerTopLeft} />
            <View style={styles.cornerTopRight} />
            <View style={styles.cornerBottomLeft} />
            <View style={styles.cornerBottomRight} />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Align QR code within the frame</Text>
            {scanned && (
              <TouchableOpacity style={styles.retryButton} onPress={() => setScanned(false)}>
                <RefreshCw size={20} color="#fff" />
                <Text style={styles.retryText}>Tap to Scan Again</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  permissionText: {
    fontSize: 16,
    color: '#374151',
    textAlign: 'center',
    marginBottom: 20,
  },
  permissionButton: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerBox: {
    width: 260,
    height: 260,
    alignSelf: 'center',
    position: 'relative',
  },
  cornerTopLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 40,
    height: 40,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#6366f1',
    borderTopLeftRadius: 20,
  },
  cornerTopRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 40,
    height: 40,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderColor: '#6366f1',
    borderTopRightRadius: 20,
  },
  cornerBottomLeft: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 40,
    height: 40,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#6366f1',
    borderBottomLeftRadius: 20,
  },
  cornerBottomRight: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 40,
    height: 40,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderColor: '#6366f1',
    borderBottomRightRadius: 20,
  },
  footer: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  footerText: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.8,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#6366f1',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 30,
  },
  retryText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  }
});
