import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Share, ViewStyle } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { db } from '../../../db/drizzle';
import { registrations, events, users } from '../../../db/schema';
import { eq } from 'drizzle-orm';
import { ArrowLeft, Share2, Download, MapPin, Calendar, Clock, QrCode } from 'lucide-react-native';
import QRCode from 'react-native-qrcode-svg';
import { LinearGradient } from 'expo-linear-gradient';

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export default function EventPassScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPassData();
  }, [id]);

  const fetchPassData = async () => {
    try {
      const result = await db.select({
        id: registrations.id,
        status: registrations.status,
        qrCodeData: registrations.qrCodeData,
        event: events,
        user: users
      })
      .from(registrations)
      .innerJoin(events, eq(registrations.eventId, events.id))
      .innerJoin(users, eq(registrations.userId, users.id))
      .where(eq(registrations.id, Number(id)))
      .limit(1);

      if (result.length > 0) {
        setData(result[0]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out my pass for ${data.event.title}! I'm attending!`,
      });
    } catch (error) {
      console.error(error);
    }
  };

  const handleDownloadPDF = async () => {
    const html = `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #111827; }
            .card { border-radius: 20px; padding: 40px; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; text-align: center; }
            .header { font-size: 24px; font-weight: 900; letter-spacing: 2px; margin-bottom: 30px; }
            .event-title { font-size: 32px; font-weight: 800; margin-bottom: 10px; }
            .meta { font-size: 16px; opacity: 0.9; margin-bottom: 5px; }
            .divider { border-top: 2px dashed rgba(255,255,255,0.3); margin: 30px 0; }
            .qr-container { background: white; padding: 20px; border-radius: 15px; display: inline-block; margin-bottom: 20px; }
            .user-name { font-size: 24px; font-weight: 700; }
            .user-role { font-size: 16px; opacity: 0.7; }
            .footer { margin-top: 30px; font-size: 12px; opacity: 0.5; text-transform: uppercase; letter-spacing: 1px; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">EVENTRA OFFICIAL PASS</div>
            <div class="event-title">${data.event.title}</div>
            <div class="meta">${data.event.date}</div>
            <div class="meta">${data.event.location}</div>
            
            <div class="divider"></div>
            
            <div class="qr-container">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${data.qrCodeData || 'invalid'}" width="200" height="200" />
            </div>
            
            <div class="user-name">${data.user.name}</div>
            <div class="user-role">Attendee</div>
            
            <div class="footer">Scan at entry gate</div>
          </div>
        </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (error) {
      console.error(error);
    }
  };

  if (loading || !data) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Event Pass</Text>
        <TouchableOpacity style={styles.backButton} onPress={handleShare}>
          <Share2 size={22} color="#111827" />
        </TouchableOpacity>
      </View>

      <View style={styles.passContainer}>
        <LinearGradient
          colors={['#4f46e5', '#7c3aed']}
          style={styles.passCard}
        >
          <View style={styles.passHeader}>
            <Text style={styles.appName}>EVENTRA</Text>
            <View style={styles.vipBadge}>
              <Text style={styles.vipText}>OFFICIAL PASS</Text>
            </View>
          </View>

          <View style={styles.eventSection}>
            <Text style={styles.eventTitle}>{data.event.title}</Text>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Calendar size={14} color="rgba(255,255,255,0.7)" />
                <Text style={styles.metaText}>{data.event.date.split(' - ')[0]}</Text>
              </View>
              <View style={styles.metaItem}>
                <Clock size={14} color="rgba(255,255,255,0.7)" />
                <Text style={styles.metaText}>{data.event.date.split(' - ')[1]}</Text>
              </View>
            </View>
            <View style={styles.metaItem}>
              <MapPin size={14} color="rgba(255,255,255,0.7)" />
              <Text style={styles.metaText}>{data.event.location}</Text>
            </View>
          </View>

          <View style={styles.divider}>
            <View style={styles.dotLeft} />
            <View style={styles.line} />
            <View style={styles.dotRight} />
          </View>

          <View style={styles.qrSection}>
            <View style={styles.qrContainer}>
              <QRCode
                value={data.qrCodeData || 'invalid'}
                size={160}
                backgroundColor="transparent"
                color="#000"
              />
            </View>
            <Text style={styles.userName}>{data.user.name}</Text>
            <Text style={styles.userRole}>Attendee</Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Scan at entry gate</Text>
          </View>
        </LinearGradient>
      </View>

      <TouchableOpacity style={styles.downloadButton} onPress={handleDownloadPDF}>
        <Download size={20} color="#fff" />
        <Text style={styles.downloadText}>Download PDF</Text>
      </TouchableOpacity>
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
    marginBottom: 30,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  passContainer: {
    paddingHorizontal: 24,
    flex: 1,
  },
  passCard: {
    borderRadius: 30,
    padding: 24,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 10,
  },
  passHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  appName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
  },
  vipBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  vipText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  eventSection: {
    marginBottom: 30,
  },
  eventTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  metaText: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.9,
  },
  divider: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: -24,
    marginBottom: 20,
  },
  dotLeft: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#f9fafb',
    marginLeft: -10,
  },
  dotRight: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#f9fafb',
    marginRight: -10,
  },
  line: {
    flex: 1,
    height: 1,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: 10,
  },
  qrSection: {
    alignItems: 'center',
  },
  qrContainer: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 20,
    marginBottom: 16,
  },
  userName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  userRole: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
  },
  footerText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
    margin: 24,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
    marginBottom: 40,
  },
  downloadText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  }
});
