import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import Avatar from '../../components/Avatar';
import VerifiedBadge from '../../components/VerifiedBadge';
import { colors, spacing, radius, font } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Engineer/Profile');

const ROWS = [
  { icon: 'document-text-outline', label: 'My Documents', mode: 'documents', subtitle: 'View verification requirements' },
  { icon: 'card-outline', label: 'Payout Account', mode: 'payout', subtitle: 'Set up where earnings go' },
  { icon: 'star-outline', label: 'My Reviews', mode: 'reviews', subtitle: 'See customer feedback' },
  { icon: 'help-circle-outline', label: 'Help & Support', mode: 'support', subtitle: 'Get help fast' },
];

export default function EngineerProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ratingStats, setRatingStats] = useState({ average: 0, count: 0 });
  const [completedJobs, setCompletedJobs] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        logger.info('profile_load_start');
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
          logger.warn('profile_no_user');
          setLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error) {
          logger.error('profile_load_failed', { userId: user.id, error });
          Alert.alert('Profile', error.message || 'Unable to load profile');
        } else {
          logger.info('profile_load_success', { userId: user.id, profileId: data?.id || null });
          setProfile(data || null);
        }

        const { data: reviewRows, count } = await supabase
          .from('reviews')
          .select('rating', { count: 'exact' })
          .eq('engineer_id', user.id);

        const reviewTotal = count || reviewRows?.length || 0;
        const reviewAverage = reviewTotal
          ? (reviewRows || []).reduce((sum, item) => sum + Number(item.rating || 0), 0) / reviewTotal
          : 0;

        const { count: jobCount } = await supabase
          .from('jobs')
          .select('id', { count: 'exact', head: true })
          .eq('engineer_id', user.id)
          .eq('status', 'completed');

        setReviewCount(reviewTotal);
        setRatingStats({ average: reviewAverage, count: reviewTotal });
        setCompletedJobs(jobCount || 0);
      } catch (err) {
        logger.error('profile_load_exception', { error: err });
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  if (loading) {
    return (
      <Screen>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.success} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Profile</Text>

        <View style={styles.head}>
          <Avatar name={profile?.name || 'Engineer'} size={88} />
          <Text style={styles.name}>{profile?.name || 'Engineer'}</Text>
          <Text style={styles.trade}>{profile?.trade || 'General'}</Text>
          <View style={{ marginTop: spacing.sm }}>
            <VerifiedBadge size="lg" />
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{ratingStats.count ? ratingStats.average.toFixed(1) : '0.0'}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{completedJobs}</Text>
            <Text style={styles.statLabel}>Jobs</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{reviewCount}</Text>
            <Text style={styles.statLabel}>Reviews</Text>
          </View>
        </View>

        <View style={styles.list}>
          {ROWS.map((r, i) => (
            <Pressable
              key={r.label}
              style={[styles.row, i < ROWS.length - 1 && styles.rowBorder]}
              onPress={() => navigation.navigate('EngineerInfo', { mode: r.mode, title: r.label })}
            >
              <View style={styles.rowIcon}>
                <Ionicons name={r.icon} size={19} color={colors.purple_light} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>{r.label}</Text>
                <Text style={styles.rowSub}>{r.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.text_muted} />
            </Pressable>
          ))}
        </View>

        <Pressable
          style={styles.logout}
          onPress={() => navigation.getParent()?.getParent()?.navigate('RoleSelector')}
        >
          <Ionicons name="swap-horizontal" size={18} color={colors.purple_light} />
          <Text style={styles.logoutTxt}>Switch Role</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { color: colors.text_primary, fontSize: font.h1, fontWeight: '800', marginBottom: spacing.lg },
  head: { alignItems: 'center', marginBottom: spacing.lg },
  name: { color: colors.text_primary, fontSize: 20, fontWeight: '800', marginTop: spacing.md },
  trade: { color: colors.text_secondary, fontSize: 14, marginTop: 3 },
  statsRow: {
    flexDirection: 'row', backgroundColor: colors.bg_card, borderRadius: radius.lg,
    padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border,
  },
  stat: { flex: 1, alignItems: 'center' },
  statVal: { color: colors.text_primary, fontSize: 20, fontWeight: '800' },
  statLabel: { color: colors.text_muted, fontSize: 12, marginTop: 4 },
  list: { backgroundColor: colors.bg_card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.purple_dim,
  },
  rowLabel: { color: colors.text_primary, fontSize: 15, fontWeight: '600' },
  rowSub: { color: colors.text_muted, fontSize: 12, marginTop: 2 },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: spacing.xl, padding: spacing.md },
  logoutTxt: { color: colors.purple_light, fontSize: 15, fontWeight: '700' },
});
