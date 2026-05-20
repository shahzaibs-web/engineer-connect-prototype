import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';
import Avatar from './Avatar';
import VerifiedBadge from './VerifiedBadge';
import StarRating from './StarRating';

export default function EngineerCard({ engineer, onPress, large = false }) {
  const avatarSize = large ? 64 : 52;
  const reviewCount = engineer.reviewCount ?? engineer.reviewsCount ?? null;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        large && styles.cardLarge,
        pressed && { opacity: 0.85 },
      ]}
    >
      <Avatar name={engineer.name} size={avatarSize} />
      <View style={styles.body}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, large && { fontSize: 18 }]} numberOfLines={1}>
            {engineer.name}
          </Text>
          <VerifiedBadge size={large ? 'md' : 'sm'} />
        </View>
        <Text style={styles.trade}>{engineer.trade}</Text>
        <View style={styles.metaRow}>
          <StarRating rating={engineer.rating} size={13} reviewCount={reviewCount} />
        </View>
      </View>
      <View style={styles.distChip}>
        <Ionicons name="location" size={12} color={colors.purple_light} />
        <Text style={styles.distTxt}>{engineer.distance}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg_card,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardLarge: { backgroundColor: colors.bg_elevated, padding: spacing.lg },
  body: { flex: 1, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: colors.text_primary, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  trade: { color: colors.text_secondary, fontSize: 13 },
  metaRow: { marginTop: 2 },
  distChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.purple_dim,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: radius.full,
  },
  distTxt: { color: colors.purple_light, fontSize: 12, fontWeight: '700' },
});
