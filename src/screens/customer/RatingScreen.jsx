import React, { useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, TextInput, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import Avatar from '../../components/Avatar';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Customer/Rating');

const TAGS = ['Professional', 'On Time', 'Clean Work', 'Fair Price', 'Friendly', 'Skilled'];

function Star({ index, rating, onPress }) {
  const scale = useRef(new Animated.Value(1)).current;
  const filled = index <= rating;
  const handle = () => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.4, useNativeDriver: true, speed: 50 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20 }),
    ]).start();
    onPress(index);
  };
  return (
    <Pressable onPress={handle} hitSlop={6}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={filled ? 'star' : 'star-outline'}
          size={44}
          color={filled ? colors.gold : colors.text_muted}
        />
      </Animated.View>
    </Pressable>
  );
}

export default function RatingScreen({ navigation, route }) {
  const jobId = route.params?.jobId;
  const engineerId = route.params?.engineerId;
  const [job, setJob] = useState(null);
  const [engineer, setEngineer] = useState(null);
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState(['Professional', 'On Time']);
  const [comment, setComment] = useState('');
  const [toast, setToast] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const toastA = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (engineerId) {
      logger.info('rating_mount', { jobId, engineerId });
      fetchEngineerContext();
    } else if (jobId) {
      logger.info('rating_mount_resolve_job', { jobId });
      fetchJobContext();
    } else {
      logger.warn('rating_missing_context', { jobId });
      setLoading(false);
    }
  }, [engineerId, jobId]);

  const fetchJobContext = async () => {
    try {
      logger.info('rating_job_fetch_start', { jobId });
      const { data: jobData, error } = await supabase
        .from('jobs')
        .select('id, engineer_id, customer_id, title, trade')
        .eq('id', jobId)
        .single();

      if (error) {
        logger.error('rating_job_fetch_failed', { jobId, error });
        return;
      }

      if (jobData) {
        setJob(jobData);
        logger.info('rating_job_fetch_success', { jobId: jobData.id, engineerId: jobData.engineer_id || null });

        if (jobData.engineer_id) {
          const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', jobData.engineer_id)
            .single();

          if (data) {
            setEngineer(data);
            logger.info('rating_engineer_fetch_success', { engineerId: data.id, name: data.name });
          }
        }
      }
    } catch (err) {
      logger.error('rating_job_context_exception', { jobId, error: err });
    } finally {
      setLoading(false);
    }
  };

  const fetchEngineerContext = async () => {
    try {
      logger.info('rating_engineer_fetch_start', { engineerId });
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', engineerId)
        .single();
      if (data) {
        logger.info('rating_engineer_fetch_success', { engineerId, name: data.name });
        setEngineer(data);
      }
    } catch (err) {
      logger.error('rating_engineer_fetch_failed', { engineerId, error: err });
    } finally {
      setLoading(false);
    }
  };

  const toggleTag = (t) =>
    setTags((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));

  const submit = async () => {
    if (submitting) return;

    const targetEngineerId = engineerId || engineer?.id || job?.engineer_id;
    if (!jobId || !targetEngineerId) {
      const message = 'Missing job or engineer data. Open the finished job again and try once more.';
      setSubmissionError(message);
      Alert.alert('Review', message);
      return;
    }

    try {
      setSubmitting(true);
      setSubmissionError('');
      logger.info('rating_submit_start', { jobId, engineerId: targetEngineerId, rating, tagsCount: tags.length });
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user?.id) {
        const message = 'Sign in again before submitting a review.';
        setSubmissionError(message);
        Alert.alert('Review', message);
        return;
      }

      if (job?.customer_id && job.customer_id !== user.id) {
        const message = 'You can only review jobs from your own account.';
        setSubmissionError(message);
        Alert.alert('Review', message);
        return;
      }

      const payload = {
        job_id: jobId,
        engineer_id: targetEngineerId,
        customer_id: user.id,
        rating,
        tags,
        comment,
      };

      logger.debug('rating_submit_payload', { payload });

      const { data: review, error } = await supabase.rpc('submit_review', {
        p_job_id: payload.job_id,
        p_engineer_id: payload.engineer_id,
        p_rating: payload.rating,
        p_tags: payload.tags,
        p_comment: payload.comment,
      });

      if (error) throw error;

      logger.info('rating_submit_success', { jobId, engineerId: targetEngineerId, reviewId: review?.id || null });

      setToast(true);
      Animated.timing(toastA, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      setTimeout(() => {
        navigation.navigate('CustomerTabs', { screen: 'Home' });
      }, 1400);
    } catch (err) {
      setSubmissionError(err?.message || 'Unable to submit review');
      logger.error('rating_submit_failed', { jobId, engineerId, error: err });
      Alert.alert('Error', err.message || 'Unable to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Rate Service" onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.purple} />
        </View>
      ) : (
        <>
      <View style={styles.wrap}>
        {submissionError ? (
          <View style={styles.errorBox}>
            <Ionicons name="warning" size={14} color={colors.danger} />
            <Text style={styles.errorTxt}>{submissionError}</Text>
          </View>
        ) : null}

        <View style={styles.head}>
          <Avatar name={engineer?.name || 'Technician'} size={80} />
          <Text style={styles.name}>{engineer?.name || 'Verified Specialist'}</Text>
          <Text style={styles.trade}>{engineer?.trade || 'Handyman Service'}</Text>
        </View>

        <Text style={styles.q}>How was your experience?</Text>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Star key={i} index={i} rating={rating} onPress={setRating} />
          ))}
        </View>

        <Text style={styles.sub}>What stood out?</Text>
        <View style={styles.tags}>
          {TAGS.map((t) => {
            const on = tags.includes(t);
            return (
              <Pressable
                key={t}
                onPress={() => toggleTag(t)}
                style={[styles.tag, on && styles.tagOn]}
              >
                <Text style={[styles.tagTxt, on && { color: '#fff' }]}>{t}</Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          style={styles.input}
          placeholder="Add a comment (optional)"
          placeholderTextColor={colors.text_muted}
          multiline
          value={comment}
          onChangeText={setComment}
        />

        <View style={{ flex: 1 }} />
        <PrimaryButton
          title={submitting ? 'Submitting...' : 'Submit Review'}
          variant="success"
          icon="checkmark-circle"
          onPress={submit}
          disabled={submitting}
        />
      </View>

      {toast && (
        <Animated.View
          style={[
            styles.toast,
            { opacity: toastA, transform: [{ translateY: toastA.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] },
          ]}
        >
          <Ionicons name="checkmark-circle" size={20} color="#fff" />
          <Text style={styles.toastTxt}>Review submitted. Thank you!</Text>
        </Animated.View>
      )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: spacing.lg },
  head: { alignItems: 'center', marginVertical: spacing.lg },
  name: { color: colors.text_primary, fontSize: 20, fontWeight: '800', marginTop: spacing.md },
  trade: { color: colors.text_secondary, fontSize: 14, marginTop: 3 },
  q: { color: colors.text_primary, fontSize: 16, fontWeight: '700', textAlign: 'center', marginTop: spacing.sm },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginVertical: spacing.lg },
  sub: { color: colors.text_secondary, fontSize: 14, fontWeight: '600', marginBottom: spacing.md },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    paddingVertical: 9, paddingHorizontal: 16, borderRadius: radius.full,
    backgroundColor: colors.bg_card, borderWidth: 1.5, borderColor: colors.border,
  },
  tagOn: { backgroundColor: colors.purple, borderColor: colors.purple },
  tagTxt: { color: colors.text_secondary, fontSize: 13, fontWeight: '700' },
  input: {
    backgroundColor: colors.bg_input, borderRadius: radius.lg,
    padding: spacing.md, color: colors.text_primary, fontSize: 14,
    minHeight: 70, marginTop: spacing.lg, textAlignVertical: 'top',
    borderWidth: 1, borderColor: colors.border,
  },
  toast: {
    position: 'absolute', bottom: 40, left: spacing.lg, right: spacing.lg,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.success, paddingVertical: 14, paddingHorizontal: 18,
    borderRadius: radius.lg,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(231, 76, 60, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(231, 76, 60, 0.3)',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorTxt: { flex: 1, color: colors.text_secondary, fontSize: 13, lineHeight: 18 },
  toastTxt: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
