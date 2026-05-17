import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Avatar from '../../components/Avatar';
import VerifiedBadge from '../../components/VerifiedBadge';
import StarRating from '../../components/StarRating';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { engineer, reviews } from '../../mock/data';

function Stat({ icon, value, label }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function EngineerProfileModal({ navigation }) {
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
            <Stat icon="⭐" value={engineer.rating} label="Rating" />
            <Stat icon="🔧" value={engineer.totalJobs} label="Jobs" />
            <Stat icon="📅" value={`${engineer.yearsExp} yrs`} label="Experience" />
          </View>

          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.bio}>{engineer.bio}</Text>

          <Text style={styles.sectionTitle}>Reviews ({reviews.length})</Text>
          {reviews.map((r, i) => (
            <View key={i} style={styles.review}>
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
          ))}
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
  footer: { paddingTop: spacing.md },
});
