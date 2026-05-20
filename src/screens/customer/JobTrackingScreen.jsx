import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, ActivityIndicator, Alert, Linking } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import EngineerCard from '../../components/EngineerCard';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Customer/Tracking');

const STEPS = [
  { key: 'accepted', label: 'Accepted', icon: 'checkmark' },
  { key: 'en_route', label: 'En Route', icon: 'navigate' },
  { key: 'in_progress', label: 'In Progress', icon: 'construct' },
  { key: 'completed', label: 'Done', icon: 'flag' },
];

function MapMock({ engineerName, eta, status }) {
  const ring = useRef(new Animated.Value(0)).current;
  const travel = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(ring, { toValue: 1, duration: 1800, useNativeDriver: true })
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(travel, { toValue: 1, duration: 2200, useNativeDriver: true }),
        Animated.timing(travel, { toValue: 0, duration: 2200, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  const scale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.6] });
  const opacity = ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] });
  const roadProgress = travel.interpolate({ inputRange: [0, 1], outputRange: [28, 238] });
  const routeOpacity = status === 'accepted' ? 0.7 : 1;

  return (
    <View style={styles.map}>
      <View style={styles.mapGrid} />
      <View style={styles.blockA} />
      <View style={styles.blockB} />
      <View style={styles.blockC} />
      <View style={styles.blockD} />
      <View style={styles.mainRoad} />
      <View style={styles.crossRoad} />
      <View style={[styles.routeLine, { opacity: routeOpacity }]} />
      <Animated.View style={[styles.routeCar, { transform: [{ translateX: roadProgress }] }]}>
        <MaterialCommunityIcons name="van-utility" size={20} color={colors.purple_light} />
      </Animated.View>

      <View style={[styles.pin, { bottom: 60, right: 70 }]}>
        <View style={styles.custPin}>
          <Ionicons name="home" size={14} color="#fff" />
        </View>
        <Text style={styles.pinLabel}>Your home</Text>
      </View>

      <View style={[styles.pin, { top: 70, left: 60 }]}>
        <Animated.View style={[styles.pulseRing, { transform: [{ scale }], opacity }]} />
        <View style={styles.engPin}>
          <MaterialCommunityIcons name="van-utility" size={16} color="#fff" />
        </View>
        <Text style={styles.pinLabel}>{engineerName || 'Engineer'}</Text>
      </View>

      {status !== 'completed' && (
        <View style={styles.etaPill}>
          <Ionicons name="time" size={13} color="#fff" />
          <Text style={styles.etaPillTxt}>{eta || '—'} away</Text>
        </View>
      )}

      <View style={styles.streetLabelTopLeft}>
        <Text style={styles.streetLabelTxt}>Al Noor St</Text>
      </View>
      <View style={styles.streetLabelBottomRight}>
        <Text style={styles.streetLabelTxt}>Customer Lane</Text>
      </View>
    </View>
  );
}

export default function JobTrackingScreen({ navigation, route }) {
  const jobId = route.params?.jobId;
  const [job, setJob] = useState(null);
  const [engineer, setEngineer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!jobId) {
      logger.warn('tracking_missing_job_id');
      setLoading(false);
      return;
    }

    logger.info('tracking_mount', { jobId });
    fetchTrackingDetails();

    const unsubscribeFocus = navigation.addListener('focus', () => {
      fetchTrackingDetails();
    });

    // Setup a real-time web socket channel for status updates
    const trackingChannel = supabase
      .channel(`job-tracking-${jobId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'jobs', filter: `id=eq.${jobId}` },
        (payload) => {
          logger.debug('tracking_job_update', { jobId, status: payload?.new?.status, engineerId: payload?.new?.engineer_id });
          setJob(payload.new);
          // If the profile record hasn't been loaded yet, fetch it now
          if (payload.new.engineer_id && !engineer) {
            fetchEngineerProfile(payload.new.engineer_id);
          }
        }
      )
      .subscribe();

    return () => {
      unsubscribeFocus();
      supabase.removeChannel(trackingChannel);
    };
  }, [navigation, jobId]);

  const fetchTrackingDetails = async () => {
    try {
      logger.info('tracking_fetch_start', { jobId });
      const { data: jobData } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .single();

      if (jobData) {
        setJob(jobData);
        logger.info('tracking_fetch_success', { jobId: jobData.id, status: jobData.status, engineerId: jobData.engineer_id || null });
        if (jobData.engineer_id) {
          await fetchEngineerProfile(jobData.engineer_id);
        }
      }
    } catch (err) {
      logger.error('tracking_fetch_failed', { jobId, error: err });
    } finally {
      setLoading(false);
    }
  };

  const fetchEngineerProfile = async (engineerId) => {
    logger.debug('tracking_engineer_fetch_start', { engineerId });
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', engineerId)
      .single();
    if (data) {
      logger.info('tracking_engineer_fetch_success', { engineerId, name: data.name });
      setEngineer(data);
    }
  };

  const handleCallEngineer = async () => {
    const phone = engineer?.phone;
    if (!phone) {
      Alert.alert('Call engineer', 'Phone number not available yet.');
      return;
    }

    const url = `tel:${phone}`;
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      Alert.alert('Call engineer', 'Unable to open dialer.');
      return;
    }

    await Linking.openURL(url);
  };

  const handleChatEngineer = async () => {
    const phone = engineer?.phone;
    if (!phone) {
      Alert.alert('Chat engineer', 'Phone number not available yet.');
      return;
    }

    const smsUrl = `sms:${phone}`;
    const canOpen = await Linking.canOpenURL(smsUrl);
    if (!canOpen) {
      Alert.alert('Chat engineer', 'Unable to open messaging app.');
      return;
    }

    await Linking.openURL(smsUrl);
  };

  if (loading) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.purple} />
      </Screen>
    );
  }

  if (!job) {
    return (
      <Screen style={{ padding: spacing.lg, justifyContent: 'center' }}>
        <Text style={{ color: colors.text_primary, textAlign: 'center' }}>No active tracking sequence resolved.</Text>
        <PrimaryButton title="Go Back" onPress={() => navigation.goBack()} style={{ marginTop: spacing.md }} />
      </Screen>
    );
  }

  const activeIndex = STEPS.findIndex((s) => s.key === job.status);
  const showTravelMap = ['accepted', 'en_route'].includes(job.status);

  return (
    <Screen edges={["top"]}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text_primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Track Job · #{job.id.substring(0, 6).toUpperCase()}</Text>
        <View style={styles.backBtn} />
      </View>

      {showTravelMap ? (
        <MapMock engineerName={engineer?.name?.split(' ')[0]} eta={engineer?.eta} status={job.status} />
      ) : (
        <View style={styles.mapGoneCard}>
          <View style={styles.mapGoneIcon}>
            <MaterialCommunityIcons name="home-clock" size={24} color={colors.purple_light} />
          </View>
          <Text style={styles.mapGoneTitle}>
            {job.status === 'in_progress' ? 'Engineer arrived. Job in progress.' : 'Job completed.'}
          </Text>
          <Text style={styles.mapGoneText}>
            {job.status === 'in_progress'
              ? 'The travel view is hidden once work starts.'
              : 'Travel tracking is finished, so the map is no longer shown.'}
          </Text>
        </View>
      )}

      <View style={styles.sheet}>
        <View style={styles.handle} />

        <View style={styles.stepper}>
          {STEPS.map((s, i) => {
            const done = i <= activeIndex;
            const current = i === activeIndex;
            return (
              <React.Fragment key={s.key}>
                <View style={styles.step}>
                  <View style={[styles.stepDot, done && styles.stepDotDone, current && styles.stepDotCurrent]}>
                    <Ionicons name={s.icon} size={13} color={done ? '#fff' : colors.text_muted} />
                  </View>
                  <Text style={[styles.stepLabel, current && { color: colors.purple_light, fontWeight: '800' }]}>
                    {s.label}
                  </Text>
                </View>
                {i < STEPS.length - 1 && (
                  <View style={[styles.stepBar, i < activeIndex && styles.stepBarDone]} />
                )}
              </React.Fragment>
            );
          })}
        </View>

        {engineer ? (
          <EngineerCard
            engineer={{
              name: engineer.name,
              trade: engineer.trade,
              rating: engineer.rating || 5.0,
              totalJobs: engineer.total_jobs || 12,
              verified: true,
            }}
            large
            onPress={() => navigation.navigate('EngineerProfile', { engineerId: engineer.id })}
          />
        ) : (
          <View style={styles.waitingBox}>
            <ActivityIndicator size="small" color={colors.purple_light} />
            <Text style={styles.waitingTxt}>Waiting for engineer to head out...</Text>
          </View>
        )}

        <View style={styles.actionRow}>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              title="Call"
              variant="outline"
              icon="call"
              onPress={handleCallEngineer}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              title="Chat"
              variant="solid"
              icon="chatbubble-ellipses"
              onPress={handleChatEngineer}
            />
          </View>
        </View>

        {job.status === 'completed' && (
          <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
            <PrimaryButton
              title="Proceed to Payment"
              variant="success"
              icon="card"
              onPress={() => navigation.navigate('Payment', { jobId: job.id })}
            />
            <PrimaryButton
              title="Leave Review"
              variant="outline"
              icon="star"
              onPress={() => navigation.navigate('Rating', { jobId: job.id, engineerId: engineer?.id })}
            />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', color: colors.text_primary, fontSize: 17, fontWeight: '700' },
  map: {
    height: 360,
    backgroundColor: '#12122B',
    overflow: 'hidden',
    position: 'relative',
  },
  mapGrid: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#12122B',
  },
  blockA: { position: 'absolute', left: 18, top: 28, width: 92, height: 68, borderRadius: 16, backgroundColor: '#191939' },
  blockB: { position: 'absolute', right: 18, top: 24, width: 110, height: 84, borderRadius: 16, backgroundColor: '#171735' },
  blockC: { position: 'absolute', left: 24, bottom: 98, width: 128, height: 78, borderRadius: 16, backgroundColor: '#171735' },
  blockD: { position: 'absolute', right: 30, bottom: 92, width: 90, height: 90, borderRadius: 18, backgroundColor: '#1A1A3A' },
  mainRoad: { position: 'absolute', left: 0, right: 0, top: 162, height: 24, backgroundColor: '#1F2346' },
  crossRoad: { position: 'absolute', top: 0, bottom: 0, left: 155, width: 24, backgroundColor: '#1F2346' },
  routeLine: {
    position: 'absolute',
    top: 174, left: 42, width: 220, height: 6,
    backgroundColor: colors.purple_light,
    borderRadius: 2,
  },
  routeCar: {
    position: 'absolute',
    top: 157,
    left: 28,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(123,77,184,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(123,77,184,0.5)',
  },
  pin: { position: 'absolute', alignItems: 'center' },
  custPin: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: colors.blue,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff',
  },
  engPin: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: colors.purple,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff',
  },
  pulseRing: {
    position: 'absolute', top: 0, width: 38, height: 38, borderRadius: 19,
    backgroundColor: colors.purple_light,
  },
  pinLabel: {
    color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 4,
    backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
  },
  streetLabelTopLeft: {
    position: 'absolute', top: 18, left: 20,
    backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999,
  },
  streetLabelBottomRight: {
    position: 'absolute', bottom: 16, right: 18,
    backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999,
  },
  streetLabelTxt: { color: '#D9D9FF', fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  etaPill: {
    position: 'absolute', top: spacing.md, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.purple, paddingVertical: 7, paddingHorizontal: 14,
    borderRadius: radius.full,
  },
  etaPillTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },
  mapGoneCard: {
    height: 360,
    backgroundColor: '#14142A',
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  mapGoneIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(123,77,184,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapGoneTitle: { color: colors.text_primary, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  mapGoneText: { color: colors.text_muted, fontSize: 13, textAlign: 'center', lineHeight: 18 },
  sheet: {
    backgroundColor: colors.bg_card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  handle: {
    width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border,
    alignSelf: 'center', marginBottom: spacing.xs,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  step: { alignItems: 'center', width: 64 },
  stepDot: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: colors.bg_elevated,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border,
  },
  stepDotDone: { backgroundColor: colors.purple, borderColor: colors.purple },
  stepDotCurrent: { backgroundColor: colors.purple_light, borderColor: colors.purple_light },
  stepLabel: { color: colors.text_muted, fontSize: 11, marginTop: 5, fontWeight: '600' },
  stepBar: { flex: 1, height: 2, backgroundColor: colors.border, marginBottom: 18 },
  stepBarDone: { backgroundColor: colors.purple },
  actionRow: { flexDirection: 'row', gap: spacing.md },
});
