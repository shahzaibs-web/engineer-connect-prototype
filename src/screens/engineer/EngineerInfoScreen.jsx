import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import Avatar from '../../components/Avatar';
import StarRating from '../../components/StarRating';
import { colors, spacing, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Engineer/Info');

const CONTENT = {
  documents: {
    title: 'My Documents',
    subtitle: 'Keep your verification details ready for jobs and payouts.',
    icon: 'document-text-outline',
  },
  payout: {
    title: 'Payout Account',
    subtitle: 'Choose where your earnings should be sent.',
    icon: 'card-outline',
  },
  reviews: {
    title: 'My Reviews',
    subtitle: 'What customers are saying about your work.',
    icon: 'star-outline',
  },
  support: {
    title: 'Help & Support',
    subtitle: 'Get help with jobs, payouts, or account issues.',
    icon: 'help-circle-outline',
  },
};

const formatDate = (value) => {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

export default function EngineerInfoScreen({ navigation, route }) {
  const mode = route?.params?.mode || 'documents';
  const page = CONTENT[mode] || CONTENT.documents;
  const [loading, setLoading] = useState(mode === 'reviews');
  const [reviews, setReviews] = useState([]);
  const [reviewCount, setReviewCount] = useState(0);

  useEffect(() => {
    let active = true;

    const loadReviews = async () => {
      if (mode !== 'reviews') {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        logger.info('reviews_load_start');

        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !active) {
          return;
        }

        const { data: reviewData, error } = await supabase
          .from('reviews')
          .select('rating, comment, created_at, customer_id')
          .eq('engineer_id', user.id)
          .order('created_at', { ascending: false })
          .limit(12);

        if (error) {
          logger.error('reviews_load_failed', { error });
          return;
        }

        const customerIds = [...new Set((reviewData || []).map((r) => r.customer_id).filter(Boolean))];
        let nameMap = {};

        if (customerIds.length) {
          const { data: customerProfiles } = await supabase
            .from('profiles')
            .select('id, name')
            .in('id', customerIds);

          nameMap = (customerProfiles || []).reduce((acc, item) => {
            acc[item.id] = item.name;
            return acc;
          }, {});
        }

        if (!active) {
          return;
        }

        setReviews(
          (reviewData || []).map((review) => ({
            rating: review.rating || 0,
            comment: review.comment || 'No comment provided.',
            date: formatDate(review.created_at),
            name: nameMap[review.customer_id] || 'Customer',
          }))
        );
        setReviewCount(reviewData?.length || 0);
        logger.info('reviews_load_success', { count: reviewData?.length || 0 });
      } catch (err) {
        logger.error('reviews_load_exception', { error: err });
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadReviews();

    return () => {
      active = false;
    };
  }, [mode]);

  const title = useMemo(() => route?.params?.title || page.title, [route?.params?.title, page.title]);

  const handleEmailSupport = async () => {
    const url = 'mailto:support@engineerconnect.app?subject=Engineer%20Support';
    try {
      await Linking.openURL(url);
    } catch (err) {
      logger.warn('support_email_failed', { error: err });
    }
  };

  const handleCallSupport = async () => {
    const url = 'tel:+923001234567';
    try {
      await Linking.openURL(url);
    } catch (err) {
      logger.warn('support_call_failed', { error: err });
    }
  };

  return (
    <Screen>
      <ScreenHeader title={title} subtitle={page.subtitle} onBack={() => navigation.goBack()} />

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.purple_light} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <Ionicons name={page.icon} size={28} color={colors.purple_light} />
            </View>
            <Text style={styles.heroTitle}>{page.title}</Text>
            <Text style={styles.heroSub}>{page.subtitle}</Text>
          </View>

          {mode === 'documents' && (
            <View style={styles.card}>
              <InfoRow icon="checkmark-circle" title="CNIC front and back" text="Keep both sides of your ID ready for verification." />
              <InfoRow icon="camera" title="Profile selfie" text="A clear face photo helps confirm your account." />
              <InfoRow icon="shield-checkmark" title="Verified profile" text="Completed documents help you get more job confidence." />
            </View>
          )}

          {mode === 'payout' && (
            <View style={styles.card}>
              <InfoRow icon="business" title="Bank account" text="Use an account in your own name for payouts." />
              <InfoRow icon="phone-portrait" title="Mobile wallet" text="Add a wallet number if you prefer faster transfers." />
              <InfoRow icon="time" title="Payment timing" text="Payouts are released after the job is marked complete." />
            </View>
          )}

          {mode === 'reviews' && (
            <View style={styles.reviewsWrap}>
              <View style={styles.statsCard}>
                <Text style={styles.statsValue}>{reviewCount}</Text>
                <Text style={styles.statsLabel}>Customer reviews</Text>
              </View>

              {reviews.length ? (
                reviews.map((review, index) => (
                  <View key={`${review.name}-${index}`} style={styles.reviewCard}>
                    <View style={styles.reviewHead}>
                      <Avatar name={review.name} size={38} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reviewName}>{review.name}</Text>
                        <Text style={styles.reviewDate}>{review.date}</Text>
                      </View>
                      <StarRating rating={review.rating} size={12} showNumber={false} />
                    </View>
                    <Text style={styles.reviewText}>{review.comment}</Text>
                  </View>
                ))
              ) : (
                <View style={styles.card}>
                  <Text style={styles.emptyText}>No reviews yet. Finish more jobs to build your profile.</Text>
                </View>
              )}
            </View>
          )}

          {mode === 'support' && (
            <View style={styles.card}>
              <InfoRow icon="mail" title="Email support" text="Send a message for payout, account, or job issues." />
              <InfoRow icon="call" title="Phone support" text="Talk to the team if something is blocking a job." />
              <InfoRow icon="chatbubble-ellipses" title="Quick help" text="Use the support channel for urgent follow-up." />

              <View style={styles.supportButtons}>
                <View style={{ flex: 1 }}>
                  <PrimaryButton title="Email" variant="outline" icon="mail" height={46} onPress={handleEmailSupport} />
                </View>
                <View style={{ flex: 1 }}>
                  <PrimaryButton title="Call" variant="solid" icon="call" height={46} onPress={handleCallSupport} />
                </View>
              </View>
            </View>
          )}

          <View style={styles.footerCard}>
            <Text style={styles.footerTitle}>Need something else?</Text>
            <Text style={styles.footerText}>If these details are outdated, contact support and update your profile from Settings later.</Text>
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

function InfoRow({ icon, title, text }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={18} color={colors.purple_light} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoTitle}>{title}</Text>
        <Text style={styles.infoText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: {
    backgroundColor: colors.bg_card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  heroIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.purple_dim,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  heroTitle: { color: colors.text_primary, fontSize: 21, fontWeight: '800' },
  heroSub: { color: colors.text_secondary, fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 18 },
  card: {
    backgroundColor: colors.bg_card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  infoRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.purple_dim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTitle: { color: colors.text_primary, fontSize: 15, fontWeight: '700' },
  infoText: { color: colors.text_secondary, fontSize: 13, marginTop: 3, lineHeight: 18 },
  reviewsWrap: { gap: spacing.md },
  statsCard: {
    backgroundColor: colors.bg_card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statsValue: { color: colors.text_primary, fontSize: 28, fontWeight: '800' },
  statsLabel: { color: colors.text_muted, fontSize: 12, marginTop: 4, textTransform: 'uppercase', letterSpacing: 1 },
  reviewCard: {
    backgroundColor: colors.bg_card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  reviewName: { color: colors.text_primary, fontSize: 14, fontWeight: '700' },
  reviewDate: { color: colors.text_muted, fontSize: 12, marginTop: 1 },
  reviewText: { color: colors.text_secondary, fontSize: 13, lineHeight: 19 },
  supportButtons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  footerCard: {
    backgroundColor: colors.bg_elevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginTop: spacing.sm,
  },
  footerTitle: { color: colors.text_primary, fontSize: 15, fontWeight: '700' },
  footerText: { color: colors.text_secondary, fontSize: 13, marginTop: 4, lineHeight: 18 },
  emptyText: { color: colors.text_secondary, fontSize: 13, lineHeight: 18 },
});