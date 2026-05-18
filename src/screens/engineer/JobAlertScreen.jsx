import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { CountdownCircleTimer } from 'react-native-countdown-circle-timer';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Engineer/JobAlert');

export default function JobAlertScreen({ navigation, route }) {
  const jobId = route.params?.jobId;
  const [liveJob, setLiveJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);

  useEffect(() => {
    if (jobId) {
      logger.info('alert_mount', { jobId });
      fetchAlertDetails();
    } else {
      logger.warn('alert_missing_job_id');
      setLoading(false);
    }
  }, [jobId]);

  const fetchAlertDetails = async () => {
    try {
      logger.info('alert_fetch_start', { jobId });
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .single();

      if (error) {
        logger.error('alert_fetch_failed', { jobId, error });
      }

      if (data) {
        setLiveJob(data);
        logger.info('alert_fetch_success', { jobId: data.id, trade: data.trade, status: data.status });
      }
    } catch (err) {
      logger.error('alert_fetch_exception', { jobId, error: err });
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptJob = async () => {
    if (!liveJob || isAccepting) return;
    setIsAccepting(true);

    logger.info('accept_job_start', { jobId: liveJob.id, trade: liveJob.trade });

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        logger.warn('accept_job_no_user', { jobId: liveJob.id });
        Alert.alert('Error', 'Authentication session lost.');
        return;
      }

      // Invoke our atomic PostgreSQL function to race for the acceptance lock
      const { data: lockWon, error } = await supabase.rpc('accept_job', {
        target_job_id: liveJob.id,
        target_engineer_id: user.id
      });

      if (error) throw error;

      logger.debug('accept_job_rpc_response', { jobId: liveJob.id, lockWon });

      if (lockWon) {
        logger.info('accept_job_success', { jobId: liveJob.id, engineerId: user.id });
        // If true, you locked down the job assignment successfully
        navigation.replace('ActiveJob', { jobId: liveJob.id });
      } else {
        logger.warn('accept_job_lost_race', { jobId: liveJob.id, engineerId: user.id });
        // If false, another technician clicked accept a fraction of a second quicker
        Alert.alert(
          'Job Unavailable',
          'Ah, another engineer accepted this request just ahead of you!',
          [{ text: 'Return to Dashboard', onPress: () => navigation.goBack() }]
        );
      }
    } catch (err) {
      logger.error('accept_job_failed', { jobId: liveJob?.id || null, error: err });
      Alert.alert('Error', err.message);
    } finally {
      setIsAccepting(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.bg, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.purple_light} />
      </View>
    );
  }

  // Fallback state if no job row can be resolved
  if (!liveJob) {
    return (
      <View style={styles.bg}>
        <Text style={styles.sub}>No active job request data found.</Text>
        <PrimaryButton title="Go Back" onPress={() => navigation.goBack()} style={{ marginTop: spacing.md }} />
      </View>
    );
  }

  const brief = liveJob.triage_brief || {};

  return (
    <View style={styles.bg}>
      <View style={styles.glow} />

      <View style={styles.header}>
        <Text style={styles.kicker}>NEW JOB REQUEST</Text>
        <Text style={styles.sub}>Respond before the timer runs out</Text>
      </View>

      <View style={styles.timer}>
        <CountdownCircleTimer
          isPlaying={!isAccepting}
          duration={45}
          colors={[colors.success, colors.warning, colors.danger]}
          colorsTime={[45, 20, 0]}
          trailColor={colors.bg_elevated}
          strokeWidth={10}
          size={170}
          onComplete={() => navigation.goBack()}
        >
          {({ remainingTime }) => (
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.timerNum}>{remainingTime}</Text>
              <Text style={styles.timerLabel}>seconds</Text>
            </View>
          )}
        </CountdownCircleTimer>
      </View>

      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.iconBox}>
            <MaterialCommunityIcons name="pipe-wrench" size={26} color={colors.purple_light} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.service}>{liveJob.trade}</Text>
            <View style={styles.locRow}>
              <Ionicons name="location" size={13} color={colors.text_muted} />
              <Text style={styles.loc} numberOfLines={1}>
                {liveJob.address}
              </Text>
            </View>
          </View>
          <Text style={styles.amount}>PKR {Number(liveJob.quoted_amount).toLocaleString()}</Text>
        </View>
        <View style={styles.briefBox}>
          <Text style={styles.briefTxt}>
            "{brief.faultType || liveJob.title} at {brief.location || 'Assigned Site'}. {brief.severity || 'Moderate'} severity, estimated execution time {brief.estimatedDuration || '45 mins'}."
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          title={isAccepting ? "Locking Assignment..." : "Accept Job"}
          variant="success"
          icon={isAccepting ? null : "checkmark-circle"}
          height={56}
          disabled={isAccepting}
          onPress={handleAcceptJob}
        />
        <PrimaryButton
          title="Decline"
          variant="outline"
          height={46}
          disabled={isAccepting}
          style={{ marginTop: spacing.md, borderColor: colors.border }}
          onPress={() => navigation.goBack()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: colors.bg_primary, padding: spacing.lg, justifyContent: 'center' },
  glow: {
    position: 'absolute', top: -120, alignSelf: 'center',
    width: 360, height: 360, borderRadius: 180,
    backgroundColor: colors.purple_dim, opacity: 0.6,
  },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  kicker: { color: colors.purple_light, fontSize: 14, fontWeight: '800', letterSpacing: 2 },
  sub: { color: colors.text_secondary, fontSize: 13, marginTop: 8 },
  timer: { alignItems: 'center', marginBottom: spacing.xl },
  timerNum: { color: colors.text_primary, fontSize: 52, fontWeight: '800' },
  timerLabel: { color: colors.text_muted, fontSize: 13, marginTop: -4 },
  card: {
    backgroundColor: colors.bg_card, borderRadius: radius.xl,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.border,
    marginBottom: spacing.xl,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: {
    width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.purple_dim,
    alignItems: 'center', justifyContent: 'center',
  },
  service: { color: colors.text_primary, fontSize: 17, fontWeight: '800' },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  loc: { color: colors.text_muted, fontSize: 12 },
  amount: { color: colors.success, fontSize: 18, fontWeight: '800' },
  briefBox: {
    backgroundColor: colors.bg_elevated, borderRadius: radius.md,
    padding: spacing.md, marginTop: spacing.md,
  },
  briefTxt: { color: colors.text_secondary, fontSize: 13, fontStyle: 'italic', lineHeight: 19 },
  actions: {},
});
