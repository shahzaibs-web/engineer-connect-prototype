import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import Avatar from '../../components/Avatar';
import VerifiedBadge from '../../components/VerifiedBadge';
import StarRating from '../../components/StarRating';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Customer/EngineerProfileModal');

const formatDate = (value) => {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

function Stat({ icon, value, label }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function EngineerProfileModal({ navigation, route }) {
  const engineerId = route?.params?.engineerId;
  const [engineer, setEngineer] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);

        if (!engineerId) {
          logger.warn('engineer_profile_missing_id');
          setLoading(false);
          return;
        }

        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', engineerId)
          .single();

        if (profileError) {
          logger.error('engineer_profile_load_failed', { engineerId, error: profileError });
        } else {
          setEngineer(profileData);
          logger.info('engineer_profile_load_success', { engineerId, name: profileData?.name || null });
        }

        const { data: reviewData, error: reviewError } = await supabase
          .from('reviews')
          .select('rating, comment, created_at, customer_id')
          .eq('engineer_id', engineerId)
          .order('created_at', { ascending: false })
          .limit(8);

        if (reviewError) {
          logger.error('engineer_reviews_load_failed', { engineerId, error: reviewError });
        } else if (reviewData?.length) {
          const customerIds = [...new Set(reviewData.map((r) => r.customer_id).filter(Boolean))];
          const { data: customerProfiles } = await supabase
            .from('profiles')
            .select('id, name')
            .in('id', customerIds);

          const nameMap = (customerProfiles || []).reduce((acc, item) => {
            acc[item.id] = item.name;
            return acc;
          }, {});

          setReviews(
            reviewData.map((r) => ({
              rating: r.rating || 0,
              comment: r.comment || 'No comment provided.',
              date: formatDate(r.created_at),
              name: nameMap[r.customer_id] || 'Customer',
            }))
          );
          logger.info('engineer_reviews_load_success', { engineerId, count: reviewData.length });
        } else {
          setReviews([]);
        }
      } catch (err) {
        logger.error('engineer_profile_exception', { engineerId: engineerId || null, error: err });
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [engineerId]);

  if (loading) {
    return (
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={() => navigation.goBack()} />
        <View style={[styles.sheet, styles.loaderWrap]}>
          <ActivityIndicator size="large" color={colors.purple_light} />
        </View>
      </View>
    );
  }

  if (!engineer) {
    return (
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={() => navigation.goBack()} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>Engineer profile unavailable.</Text>
            <PrimaryButton title="Close" variant="outline" onPress={() => navigation.goBack()} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.overlay}>
      <Pressable style={styles.backdrop} onPress={() => navigation.goBack()} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.xl }}>
          <View style={styles.head}>
            <Avatar name={engineer.name} size={96} />
            <Text style={styles.name}>{engineer.name}</Text>
            <Text style={styles.trade}>{engineer.trade}</Text>
            <View style={{ marginTop: spacing.sm }}>
              <VerifiedBadge size="lg" />
            </View>
          </View>

          <View style={styles.statsRow}>
            <Stat icon="⭐" value={Number(engineer.rating || 0).toFixed(1)} label="Rating" />
            <Stat icon="🔧" value={engineer.total_jobs || 0} label="Jobs" />
            <Stat icon="📅" value={`${engineer.experience_years || 0} yrs`} label="Experience" />
          </View>

          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.bio}>
            {engineer.address
              ? `${engineer.trade || 'Engineer'} based in ${engineer.city || 'your city'}. Service area: ${engineer.address}.`
              : `${engineer.trade || 'Engineer'} based in ${engineer.city || 'your city'}.`}
          </Text>

          <Text style={styles.sectionTitle}>Reviews ({reviews.length})</Text>
          {reviews.length ? (
            reviews.map((r, i) => (
              <View key={`${r.name}-${i}`} style={styles.review}>
                <View style={styles.reviewHead}>
                  <Avatar name={r.name} size={36} fontSize={13} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.reviewName}>{r.name}</Text>
                    <Text style={styles.reviewDate}>{r.date}</Text>
                  </View>
                  <StarRating rating={r.rating} size={12} showNumber={false} />
                </View>
                <Text style={styles.reviewTxt}>{r.comment}</Text>
              </View>
            ))
          ) : (
            <View style={styles.review}>
              <Text style={styles.reviewTxt}>No reviews yet.</Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton title="Close" variant="outline" onPress={() => navigation.goBack()} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' },
  loaderWrap: { alignItems: 'center', justifyContent: 'center' },
  sheet: {
    height: '85%',
    backgroundColor: colors.bg_card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
  },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: spacing.md },
  head: { alignItems: 'center', marginBottom: spacing.lg },
  name: { color: colors.text_primary, fontSize: 22, fontWeight: '800', marginTop: spacing.md },
  trade: { color: colors.text_secondary, fontSize: 15, marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  statCard: {
    flex: 1, backgroundColor: colors.bg_elevated, borderRadius: radius.lg,
    paddingVertical: spacing.md, alignItems: 'center',
  },
  statIcon: { fontSize: 20 },
  statValue: { color: colors.text_primary, fontSize: 18, fontWeight: '800', marginTop: 4 },
  statLabel: { color: colors.text_muted, fontSize: 12, marginTop: 2 },
  sectionTitle: { color: colors.text_primary, fontSize: 16, fontWeight: '700', marginBottom: spacing.sm, marginTop: spacing.sm },
  bio: { color: colors.text_secondary, fontSize: 14, lineHeight: 21, marginBottom: spacing.md },
  review: {
    backgroundColor: colors.bg_elevated, borderRadius: radius.lg,
    padding: spacing.md, marginBottom: spacing.sm,
  },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  reviewName: { color: colors.text_primary, fontSize: 14, fontWeight: '700' },
  reviewDate: { color: colors.text_muted, fontSize: 12, marginTop: 1 },
  reviewTxt: { color: colors.text_secondary, fontSize: 13, lineHeight: 19 },
  emptyWrap: { flex: 1, justifyContent: 'center', gap: spacing.md },
  emptyText: { color: colors.text_secondary, fontSize: 14, textAlign: 'center' },
  footer: { paddingTop: spacing.md },
});
