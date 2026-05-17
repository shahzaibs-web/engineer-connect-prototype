import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import { colors, spacing, radius, shadow } from '../theme';

function RoleCard({ icon, title, subtitle, onPress, accent }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { borderColor: accent },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: accent }]}>
        <MaterialCommunityIcons name={icon} size={38} color="#fff" />
      </View>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardSub}>{subtitle}</Text>
      <View style={styles.cta}>
        <Text style={[styles.ctaTxt, { color: accent }]}>Continue</Text>
        <Ionicons name="arrow-forward" size={16} color={accent} />
      </View>
    </Pressable>
  );
}

export default function RoleSelectorScreen({ navigation }) {
  return (
    <Screen>
      <View style={styles.wrap}>
        <View style={styles.header}>
          <View style={styles.logo}>
            <MaterialCommunityIcons name="account-wrench" size={30} color="#fff" />
          </View>
          <Text style={styles.brand}>Engineer Connect</Text>
          <Text style={styles.tagline}>Trusted home services, on demand.</Text>
        </View>

        <View style={styles.cards}>
          <RoleCard
            icon="home-search"
            title="I need a service"
            subtitle="Find verified engineers near you in minutes."
            accent={colors.purple}
            onPress={() => navigation.navigate('Login', { role: 'customer' })}
          />
          <RoleCard
            icon="wrench-clock"
            title="I'm an engineer"
            subtitle="Get matched with jobs and grow your earnings."
            accent={colors.success}
            onPress={() => navigation.navigate('Login', { role: 'engineer' })}
          />
        </View>

        <Text style={styles.footer}>Islamabad · Rawalpindi · Lahore · Karachi</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: spacing.lg, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: spacing.xxl },
  logo: {
    width: 72, height: 72, borderRadius: radius.xl,
    backgroundColor: colors.purple,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
    ...shadow.glow(colors.purple),
  },
  brand: { color: colors.text_primary, fontSize: 28, fontWeight: '800', letterSpacing: 0.3 },
  tagline: { color: colors.text_secondary, fontSize: 14, marginTop: 6 },
  cards: { gap: spacing.md },
  card: {
    backgroundColor: colors.bg_card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1.5,
    ...shadow.card,
  },
  iconCircle: {
    width: 64, height: 64, borderRadius: radius.lg,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
  },
  cardTitle: { color: colors.text_primary, fontSize: 20, fontWeight: '800' },
  cardSub: { color: colors.text_secondary, fontSize: 14, marginTop: 6, lineHeight: 20 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md },
  ctaTxt: { fontSize: 14, fontWeight: '700' },
  footer: {
    textAlign: 'center', color: colors.text_muted, fontSize: 12,
    marginTop: spacing.xxl,
  },
});
