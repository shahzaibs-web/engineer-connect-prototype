import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Animated, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import TradeIcon from '../../components/TradeIcon';
import JobCard from '../../components/JobCard';
import StatusChip from '../../components/StatusChip';
import { colors, spacing, radius, font } from '../../theme';
import { trades } from '../../mock/data';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Customer/Home');

function PulsingDot() {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  const scale = a.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] });
  const opacity = a.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] });
  return (
    <View style={styles.dotWrap}>
      <Animated.View style={[styles.dotRing, { transform: [{ scale }], opacity }]} />
      <View style={styles.dotCore} />
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const [engineerName, setEngineerName] = useState('');
  const [recentJobs, setRecentJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    logger.info('home_mount');
    loadHomeData();

    const unsubscribeFocus = navigation.addListener('focus', () => {
      loadHomeData();
    });

    // Listen for changes to jobs so the banner reflects acceptances instantly
    const homeChannel = supabase
      .channel('customer-home-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'jobs' },
        (payload) => {
          logger.debug('jobs_realtime_event', { eventType: payload?.eventType, jobId: payload?.new?.id || payload?.old?.id || null });
          loadHomeData();
        }
      )
      .subscribe();

    logger.info('jobs_realtime_subscribed', { channel: 'customer-home-channel' });

    return () => {
      logger.info('jobs_realtime_unsubscribe', { channel: 'customer-home-channel' });
      unsubscribeFocus();
      supabase.removeChannel(homeChannel);
    };
  }, [navigation]);

  const loadHomeData = async () => {
    try {
      setLoading(true);
      logger.info('home_load_start');
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        logger.warn('home_no_user');
        return;
      }

      // 1. Fetch authenticated customer name
      const { data: profData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      if (profData) {
        setProfile(profData);
        logger.debug('home_profile_loaded', { userId: user.id, profileId: profData.id });
      }

      // 2. Query for any unresolved job profiles
      const { data: jobData } = await supabase
        .from('jobs')
        .select('*')
        .eq('customer_id', user.id)
        .not('status', 'in', '("completed","cancelled")')
        .order('created_at', { ascending: false })
        .maybeSingle();

      if (jobData) {
        logger.info('home_active_job_loaded', { jobId: jobData.id, status: jobData.status, trade: jobData.trade });
        setActiveJob(jobData);
        if (jobData.engineer_id) {
          const { data: engData } = await supabase
            .from('profiles')
            .select('name')
            .eq('id', jobData.engineer_id)
            .single();
          if (engData) {
            setEngineerName(engData.name);
            logger.debug('home_engineer_loaded', { engineerId: jobData.engineer_id, name: engData.name });
          }
        } else {
          setEngineerName('Searching for engineers...');
          logger.info('home_searching_engineers', { jobId: jobData.id });
        }
      } else {
        setActiveJob(null);
        setEngineerName('');
        logger.info('home_no_active_job', { userId: user.id });
      }

      const { data: jobsData } = await supabase
        .from('jobs')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });

      setRecentJobs(jobsData || []);
      logger.info('home_recent_jobs_loaded', { total: jobsData?.length || 0 });
    } catch (err) {
      logger.error('home_load_failed', { error: err });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.purple} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View>
            <Text style={styles.greeting}>Hi, {profile?.name || 'Client'} 👋</Text>
            <Text style={styles.subGreeting}>What needs fixing today?</Text>
          </View>
          <View style={styles.bell}>
            <Ionicons name="notifications-outline" size={22} color={colors.text_secondary} />
          </View>
        </View>

        {/* Dynamic Active Job Banner */}
        {activeJob && (
          <Pressable
            onPress={() => navigation.navigate('JobTracking', { jobId: activeJob.id })}
            style={({ pressed }) => [styles.activeBanner, pressed && { opacity: 0.9 }]}
          >
            <View style={styles.activeLeftBorder} />
            <View style={{ flex: 1 }}>
              <View style={styles.activeHead}>
                <PulsingDot />
                <Text style={styles.activeLabel}>ACTIVE JOB</Text>
                <StatusChip status={activeJob.status} size="sm" />
              </View>
              <Text style={styles.activeTitle}>{activeJob.title}</Text>
              <Text style={styles.activeEng}>{engineerName} · {activeJob.trade}</Text>
              <View style={styles.trackRow}>
                <Text style={styles.trackTxt}>Track Job</Text>
                <Ionicons name="arrow-forward" size={15} color={colors.purple_light} />
              </View>
            </View>
          </Pressable>
        )}

        <Text style={styles.section}>Book a service</Text>
        <View style={styles.grid}>
          {trades.map((t) => (
            <TradeIcon
              key={t.key}
              icon={t.icon}
              label={t.label}
              style={styles.gridCell}
              onPress={() => navigation.navigate('TriageChat', { trade: t.label })}
            />
          ))}
        </View>

        <View style={styles.recentHead}>
          <Text style={styles.section}>Recent Jobs</Text>
          <Pressable onPress={() => navigation.navigate('My Jobs')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>
        {recentJobs.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            {recentJobs.map((j) => (
              <JobCard
                key={j.id}
                job={{
                  id: j.id,
                  title: j.title || j.triage_brief?.faultType || 'Service request',
                  trade: j.trade,
                  status: j.status,
                  amount: j.quoted_amount,
                  date: j.created_at ? new Date(j.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Today',
                }}
                onPress={j.status !== 'cancelled' ? () => navigation.navigate('JobTracking', { jobId: j.id }) : undefined}
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTxt}>No jobs yet. Start a triage to post your first request.</Text>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.lg },
  greeting: { color: colors.text_primary, fontSize: font.h2, fontWeight: '800' },
  subGreeting: { color: colors.text_secondary, fontSize: 14, marginTop: 4 },
  bell: {
    width: 42, height: 42, borderRadius: radius.full,
    backgroundColor: colors.bg_card, alignItems: 'center', justifyContent: 'center',
  },
  activeBanner: {
    flexDirection: 'row',
    backgroundColor: colors.bg_card,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.purple_dim,
  },
  activeLeftBorder: { width: 4, backgroundColor: colors.purple_light },
  activeHead: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md, paddingBottom: 0 },
  activeLabel: { color: colors.purple_light, fontSize: 11, fontWeight: '800', letterSpacing: 1, flex: 1 },
  activeTitle: { color: colors.text_primary, fontSize: 16, fontWeight: '700', paddingHorizontal: spacing.md, marginTop: 8 },
  activeEng: { color: colors.text_secondary, fontSize: 13, paddingHorizontal: spacing.md, marginTop: 3 },
  trackRow: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: spacing.md },
  trackTxt: { color: colors.purple_light, fontSize: 14, fontWeight: '700' },
  dotWrap: { width: 12, height: 12, alignItems: 'center', justifyContent: 'center' },
  dotRing: { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: colors.purple_light },
  dotCore: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.purple_light },
  section: { color: colors.text_primary, fontSize: font.h3, fontWeight: '700', marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: spacing.xl },
  gridCell: { width: '48%', marginBottom: spacing.md },
  recentHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  seeAll: { color: colors.purple_light, fontSize: 13, fontWeight: '700', marginBottom: spacing.md },
  emptyCard: {
    backgroundColor: colors.bg_card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  emptyTxt: { color: colors.text_muted, fontSize: 13, lineHeight: 18 },
});
