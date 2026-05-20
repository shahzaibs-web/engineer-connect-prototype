import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import Avatar from '../../components/Avatar';
import { colors, spacing, radius, font } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Customer/Account');

const ROWS = [
  { icon: 'location-outline', label: 'Saved Addresses', action: 'stub', enabled: false },
  { icon: 'card-outline', label: 'Payment Methods', action: 'stub', enabled: false },
  { icon: 'time-outline', label: 'Job History', action: 'jobs' },
  { icon: 'help-circle-outline', label: 'Help & Support', action: 'stub', enabled: false },
  { icon: 'shield-checkmark-outline', label: 'Privacy & Safety', action: 'stub', enabled: false },
];

export default function AccountScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    logger.info('account_mount');
    loadAccount();
  }, []);

  const loadAccount = async () => {
    try {
      logger.info('account_load_start');
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        logger.warn('account_no_user');
        return;
      }

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (data) {
        logger.info('account_load_success', { userId: user.id, profileId: data.id });
        setProfile(data);
      }
    } catch (err) {
      logger.error('account_load_failed', { error: err });
    } finally {
      setLoading(false);
    }
  };

  const handleRowPress = (row) => {
    if (row.action === 'jobs') {
      navigation.navigate('My Jobs');
      return;
    }

    logger.info('account_row_disabled', { row: row.label });
  };

  return (
    <Screen>
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.purple} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Account</Text>

          <View style={styles.profile}>
            <Avatar name={profile?.name || 'Customer'} size={64} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{profile?.name || 'Customer'}</Text>
              <Text style={styles.phone}>{profile?.phone || 'No phone number saved'}</Text>
            </View>
            <Ionicons name="create-outline" size={22} color={colors.text_muted} />
          </View>

          <View style={styles.list}>
            {ROWS.map((r, i) => (
              <Pressable
                key={r.label}
                style={[styles.row, i < ROWS.length - 1 && styles.rowBorder, r.enabled === false && styles.rowDisabled]}
                onPress={() => handleRowPress(r)}
                disabled={r.enabled === false}
              >
                <Ionicons name={r.icon} size={20} color={colors.purple_light} />
                <Text style={styles.rowLabel}>{r.label}</Text>
                {r.enabled === false ? (
                  <Text style={styles.rowSoon}>Soon</Text>
                ) : (
                  <Ionicons name="chevron-forward" size={18} color={colors.text_muted} />
                )}
              </Pressable>
            ))}
          </View>

          <Pressable
            style={styles.logout}
            onPress={() => {
              logger.info('switch_role', { from: profile?.role || null, target: 'RoleSelector' });
              navigation.getParent()?.getParent()?.navigate('RoleSelector');
            }}
          >
            <Ionicons name="swap-horizontal" size={18} color={colors.purple_light} />
            <Text style={styles.logoutTxt}>Switch Role</Text>
          </Pressable>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text_primary, fontSize: font.h1, fontWeight: '800', marginBottom: spacing.lg },
  profile: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.bg_card, borderRadius: radius.lg, padding: spacing.lg,
    marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border,
  },
  name: { color: colors.text_primary, fontSize: 18, fontWeight: '800' },
  phone: { color: colors.text_secondary, fontSize: 13, marginTop: 3 },
  list: { backgroundColor: colors.bg_card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  rowDisabled: { opacity: 0.65 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { flex: 1, color: colors.text_primary, fontSize: 15, fontWeight: '600' },
  rowSoon: { color: colors.text_muted, fontSize: 12, fontWeight: '700' },
  logout: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginTop: spacing.xl, padding: spacing.md,
  },
  logoutTxt: { color: colors.purple_light, fontSize: 15, fontWeight: '700' },
});
