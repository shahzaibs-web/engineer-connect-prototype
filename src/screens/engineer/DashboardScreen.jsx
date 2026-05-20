import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Animated, ActivityIndicator } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import StarRating from '../../components/StarRating';
import PrimaryButton from '../../components/PrimaryButton';
import StatusChip from '../../components/StatusChip';
import { colors, spacing, radius, font } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Engineer/Dashboard');

function AvailabilityToggle({ online, onToggle }) {
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (online) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glow, { toValue: 1, duration: 1100, useNativeDriver: false }),
          Animated.timing(glow, { toValue: 0, duration: 1100, useNativeDriver: false }),
        ])
      ).start();
    } else {
      glow.stopAnimation();
      glow.setValue(0);
    }
  }, [online]);

  const shadowRadius = glow.interpolate({ inputRange: [0, 1], outputRange: [4, 26] });
  const shadowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.95] });

  return (
    <Animated.View
      style={[
        styles.toggleWrap,
        online && {
          shadowColor: colors.success,
          shadowOffset: { width: 0, height: 0 },
          shadowRadius,
          shadowOpacity,
          elevation: 14,
        },
      ]}
    >
      <Pressable
        onPress={onToggle}
        style={[styles.toggle, { backgroundColor: online ? colors.success : colors.bg_elevated }]}
      >
        <View style={styles.toggleIcon}>
          <MaterialCommunityIcons
            name={online ? 'lightning-bolt' : 'power-sleep'}
            size={26}
            color={online ? '#fff' : colors.text_muted}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.toggleStatus, { color: online ? '#fff' : colors.text_secondary }]}>
            You are {online ? 'ONLINE' : 'OFFLINE'}
          </Text>
          <Text style={[styles.toggleHint, { color: online ? 'rgba(255,255,255,0.85)' : colors.text_muted }]}>
            {online ? 'Receiving job requests' : 'Tap to go online'}
          </Text>
        </View>
        <View style={[styles.knob, { alignItems: online ? 'flex-end' : 'flex-start' }]}>
          <View style={[styles.knobDot, { backgroundColor: online ? '#fff' : colors.text_muted }]} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

function EarnTile({ label, amount }) {
  return (
    <View style={styles.earnTile}>
      <Text style={styles.earnLabel}>{label}</Text>
      <Text style={styles.earnAmt}>PKR {amount.toLocaleString()}</Text>
    </View>
  );
}

export default function DashboardScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const [earningsSummary, setEarningsSummary] = useState({ today: 0, week: 0, month: 0 });
  const [reviewStats, setReviewStats] = useState({ count: 0, rating: 0 });
  const [online, setOnline] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    logger.info('dashboard_mount');
    loadEngineerData();

    const unsubscribeFocus = navigation.addListener('focus', () => {
      loadEngineerData({ silent: true });
    });

    return unsubscribeFocus;
  }, []);

  useEffect(() => {
    if (!profile?.id) return;

    const engineerJobsChannel = supabase
      .channel(`engineer-jobs-${profile.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'jobs', filter: `engineer_id=eq.${profile.id}` },
        (payload) => {
          logger.debug('engineer_job_update', {
            jobId: payload?.new?.id || payload?.old?.id || null,
            status: payload?.new?.status || payload?.old?.status || null,
          });
          loadEngineerData({ silent: true });
        }
      )
      .subscribe();

    logger.info('engineer_jobs_subscribed', { channel: `engineer-jobs-${profile.id}` });

    return () => {
      logger.info('engineer_jobs_unsubscribe', { channel: `engineer-jobs-${profile.id}` });
      supabase.removeChannel(engineerJobsChannel);
    };
  }, [profile?.id]);

  // Listen for realtime jobs when the engineer toggles online status
  useEffect(() => {
    if (!online || !profile) return;

    logger.info('realtime_subscribe_start', { trade: profile.trade, online });

    const channel = supabase
      .channel('broadcast-dispatch')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'jobs', filter: 'status=eq.pending' },
        (payload) => {
          const newJob = payload.new;
          logger.debug('realtime_job_insert', { jobId: newJob?.id, trade: newJob?.trade, status: newJob?.status });
          // Match the incoming job's trade category to this engineer's skillset
          if (newJob.trade.toLowerCase() === profile.trade?.toLowerCase()) {
            logger.info('realtime_job_match', { jobId: newJob.id, trade: newJob.trade });
            navigation.navigate('JobAlert', { jobId: newJob.id });
          } else {
            logger.debug('realtime_job_ignored', { jobId: newJob?.id, jobTrade: newJob?.trade, engineerTrade: profile.trade });
          }
        }
      )
      .subscribe();

    logger.info('realtime_subscribed', { channel: 'broadcast-dispatch' });

    return () => {
      logger.info('realtime_unsubscribe', { channel: 'broadcast-dispatch' });
      supabase.removeChannel(channel);
    };
  }, [online, profile]);

  const loadEngineerData = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      logger.info('dashboard_load_start');
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        logger.warn('dashboard_no_user');
        return;
      }

      // 1. Get profile detail fields
      const { data: profData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profData) {
        setProfile(profData);
        setOnline(profData.is_online);
        logger.info('dashboard_profile_loaded', { userId: user.id, trade: profData.trade, online: profData.is_online });
      }

      const { data: reviewRows } = await supabase
        .from('reviews')
        .select('rating')
        .eq('engineer_id', user.id);

      const reviewCount = reviewRows?.length || 0;
      const reviewAverage = reviewCount
        ? reviewRows.reduce((sum, item) => sum + Number(item.rating || 0), 0) / reviewCount
        : 0;

      setReviewStats({ count: reviewCount, rating: reviewAverage });
      logger.info('dashboard_reviews_loaded', { reviewCount, reviewAverage: Number(reviewAverage.toFixed(2)) });

      // 2. Look for any active job currently processing
      const { data: jobData } = await supabase
        .from('jobs')
        .select('*')
        .eq('engineer_id', user.id)
        .not('status', 'in', '("completed","cancelled")')
        .order('created_at', { ascending: false })
        .maybeSingle();

      setActiveJob(jobData || null);
      logger.info('dashboard_active_job_loaded', { jobId: jobData?.id || null, active: Boolean(jobData) });

      const { data: completedJobs } = await supabase
        .from('jobs')
        .select('created_at, quoted_amount')
        .eq('engineer_id', user.id)
        .eq('status', 'completed');

      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfWeek = new Date(startOfToday);
      startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay());
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const totals = (completedJobs || []).reduce(
        (acc, item) => {
          const amount = Number(item.quoted_amount || 0);
          const createdAt = new Date(item.created_at);

          if (createdAt >= startOfToday) acc.today += amount;
          if (createdAt >= startOfWeek) acc.week += amount;
          if (createdAt >= startOfMonth) acc.month += amount;

          return acc;
        },
        { today: 0, week: 0, month: 0 }
      );

      setEarningsSummary(totals);
      logger.info('dashboard_earnings_loaded', totals);
    } catch (err) {
      logger.error('dashboard_load_failed', { error: err });
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const handleToggleOnline = async () => {
    const nextState = !online;
    logger.info('toggle_online', { from: online, to: nextState, profileId: profile?.id || null, trade: profile?.trade || null });
    setOnline(nextState);

    if (profile) {
      const { error } = await supabase
        .from('profiles')
        .update({ is_online: nextState })
        .eq('id', profile.id);

      if (error) {
        logger.error('toggle_online_update_failed', { profileId: profile.id, error });
      } else {
        logger.info('toggle_online_update_success', { profileId: profile.id, nextState });
      }

      // When going online, fetch existing pending jobs matching the engineer's trade
      if (nextState) {
        try {
          logger.info('pending_jobs_lookup_start', { trade: profile.trade });
          const { data: availableJobs } = await supabase
            .from('jobs')
            .select('*')
            .eq('trade', profile.trade)
            .eq('status', 'pending')
            .is('engineer_id', null)
            .order('created_at', { ascending: false })
            .limit(1);

          // If there's a pending job, show it
          if (availableJobs && availableJobs.length > 0) {
            logger.info('pending_job_found', { jobId: availableJobs[0].id, trade: availableJobs[0].trade });
            navigation.navigate('JobAlert', { jobId: availableJobs[0].id });
          } else {
            logger.info('pending_job_not_found', { trade: profile.trade });
          }
        } catch (err) {
          logger.error('pending_jobs_lookup_failed', { error: err });
        }
      }
    }
  };

  if (loading) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.success} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.hi}>Hi, {profile?.name?.split(' ')[0] || 'Engineer'} 👋</Text>
            <Text style={styles.sub}>{profile?.trade || 'General Handyman'}</Text>
          </View>
          <View style={[styles.simBtn, { borderColor: online ? colors.success : colors.border }]}>
            <Ionicons name={online ? 'radio-button-on' : 'radio-button-off'} size={14} color={online ? colors.success : colors.text_muted} />
            <Text style={[styles.simTxt, { color: online ? colors.success : colors.text_muted }]}>
              {online ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>

        <AvailabilityToggle online={online} onToggle={handleToggleOnline} />

        <Text style={styles.section}>Earnings</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
          <EarnTile label="Today" amount={earningsSummary.today} />
          <EarnTile label="This Week" amount={earningsSummary.week} />
          <EarnTile label="This Month" amount={earningsSummary.month} />
        </ScrollView>

        <View style={styles.ratingCard}>
          <View style={styles.ratingBorder} />
          <View style={{ flex: 1, padding: spacing.lg }}>
            <Text style={styles.ratingNum}>{reviewStats.count ? reviewStats.rating.toFixed(1) : '0.0'}</Text>
            <StarRating rating={reviewStats.rating} size={16} showNumber={false} />
            <Text style={styles.ratingSub}>{reviewStats.count} reviews from customers</Text>
          </View>
          <View style={styles.trophy}>
            <MaterialCommunityIcons name="trophy" size={34} color={colors.gold} />
          </View>
        </View>

        <Text style={styles.section}>Active Job</Text>
        {activeJob ? (
          <View style={styles.activeJob}>
            <View style={styles.activeTop}>
              <Text style={styles.activeTitle}>{activeJob.title}</Text>
              <StatusChip status={activeJob.status} size="sm" />
            </View>
            <Text style={styles.activeMeta}>Job ID: {activeJob.id.substring(0, 8).toUpperCase()} · {activeJob.address}</Text>
            <PrimaryButton
              title="View Job Progress"
              variant="solid"
              icon="arrow-forward"
              style={{ marginTop: spacing.md }}
              onPress={() => navigation.navigate('ActiveJob', { jobId: activeJob.id })}
            />
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTxt}>No active assignments. Go online to find available leads.</Text>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  hi: { color: colors.text_primary, fontSize: font.h2, fontWeight: '800' },
  sub: { color: colors.text_secondary, fontSize: 14, marginTop: 3 },
  simBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.bg_card, paddingVertical: 8, paddingHorizontal: 12,
    borderRadius: radius.full, borderWidth: 1,
  },
  simTxt: { fontSize: 12, fontWeight: '700' },
  toggleWrap: { borderRadius: radius.xl, marginBottom: spacing.xl },
  toggle: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    borderRadius: radius.xl, padding: spacing.lg,
  },
  toggleIcon: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  toggleStatus: { fontSize: 18, fontWeight: '800', letterSpacing: 0.5 },
  toggleHint: { fontSize: 12, marginTop: 3 },
  knob: { width: 44, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.25)', padding: 3, justifyContent: 'center' },
  knobDot: { width: 20, height: 20, borderRadius: 10 },
  section: { color: colors.text_primary, fontSize: font.h3, fontWeight: '700', marginBottom: spacing.md, marginTop: spacing.sm },
  earnTile: {
    backgroundColor: colors.bg_card, borderRadius: radius.lg,
    padding: spacing.lg, minWidth: 150, borderWidth: 1, borderColor: colors.border,
  },
  earnLabel: { color: colors.text_secondary, fontSize: 13 },
  earnAmt: { color: colors.text_primary, fontSize: 20, fontWeight: '800', marginTop: 8 },
  ratingCard: {
    flexDirection: 'row', backgroundColor: colors.bg_card, borderRadius: radius.lg,
    overflow: 'hidden', marginTop: spacing.lg, marginBottom: spacing.sm,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  ratingBorder: { width: 4, alignSelf: 'stretch', backgroundColor: colors.purple_light },
  ratingNum: { color: colors.text_primary, fontSize: 32, fontWeight: '800' },
  ratingSub: { color: colors.text_muted, fontSize: 13, marginTop: 6 },
  trophy: { paddingRight: spacing.lg },
  activeJob: {
    backgroundColor: colors.bg_card, borderRadius: radius.lg,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.border,
  },
  activeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  activeTitle: { color: colors.text_primary, fontSize: 16, fontWeight: '700', flex: 1 },
  activeMeta: { color: colors.text_muted, fontSize: 13, marginTop: 6 },
  emptyCard: {
    backgroundColor: colors.bg_card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  emptyTxt: {
    color: colors.text_secondary,
    fontSize: 13,
    lineHeight: 19,
  },
});
