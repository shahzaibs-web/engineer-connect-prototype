import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import VerifiedBadge from '../../components/VerifiedBadge';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Customer/Payment');

const METHODS = [
  { key: 'jazzcash', label: 'JazzCash', icon: 'cellphone', tint: '#E2241B' },
  { key: 'easypaisa', label: 'Easypaisa', icon: 'wallet', tint: '#1FA22E' },
];

export default function PaymentScreen({ navigation, route }) {
  const jobId = route.params?.jobId;
  const [method, setMethod] = useState('jazzcash');
  const [job, setJob] = useState(null);
  const [engineer, setEngineer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (jobId) {
      logger.info('payment_mount', { jobId });
      fetchPaymentContext();
    } else {
      logger.warn('payment_missing_job_id');
      setLoading(false);
    }
  }, [jobId]);

  const fetchPaymentContext = async () => {
    try {
      logger.info('payment_fetch_start', { jobId });
      const { data: jobData } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .single();

      if (jobData) {
        setJob(jobData);
        logger.info('payment_job_loaded', { jobId: jobData.id, engineerId: jobData.engineer_id || null, amount: jobData.quoted_amount });
        if (jobData.engineer_id) {
          const { data: engData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', jobData.engineer_id)
            .single();
          if (engData) {
            logger.debug('payment_engineer_loaded', { engineerId: engData.id, name: engData.name });
            setEngineer(engData);
          }
        }
      }
    } catch (err) {
      logger.error('payment_fetch_failed', { jobId, error: err });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.purple} />
      </Screen>
    );
  }

  const baseAmount = Number(job?.quoted_amount || 1800);
  const platformFee = 300;
  const total = baseAmount + platformFee;

  const handlePayNow = async () => {
    if (!job || processing) return;

    try {
      setProcessing(true);
      logger.info('payment_submit_start', { jobId: job.id, method });
      const { error } = await supabase
        .from('jobs')
        .update({
          payment_status: 'paid',
          paid_at: new Date().toISOString(),
          payment_method: method,
        })
        .eq('id', job.id);

      if (error) throw error;

      logger.info('payment_submit_success', { jobId: job.id, method });
      Alert.alert('Payment successful', 'Now rate your engineer.');

      navigation.navigate('Rating', { jobId: job?.id, engineerId: engineer?.id });
    } catch (err) {
      logger.error('payment_submit_failed', { jobId: job?.id, error: err });
      Alert.alert('Payment failed', err.message || 'Unable to process payment right now.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Payment" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>JOB SUMMARY</Text>
          <Text style={styles.jobTitle}>{job?.title || 'Home Maintenance Execution'}</Text>
          <View style={styles.engRow}>
            <Text style={styles.engName}>{engineer?.name || 'Verified Specialist'}</Text>
            <VerifiedBadge size="sm" />
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={14} color={colors.text_muted} />
            <Text style={styles.metaTxt}>Today, Completed</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>PRICE BREAKDOWN</Text>
          <PriceRow label="Service charge" value={baseAmount} />
          <PriceRow label="Platform fee" value={platformFee} />
          <View style={styles.divider} />
          <PriceRow label="Total" value={total} bold />
        </View>

        <Text style={styles.payTitle}>Payment Method</Text>
        <View style={styles.methods}>
          {METHODS.map((m) => {
            const sel = method === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setMethod(m.key)}
                style={[styles.method, sel && styles.methodSel]}
              >
                <View style={[styles.methodIcon, { backgroundColor: m.tint }]}>
                  <MaterialCommunityIcons name={m.icon} size={20} color="#fff" />
                </View>
                <Text style={styles.methodLabel}>{m.label}</Text>
                <Ionicons
                  name={sel ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={sel ? colors.purple_light : colors.text_muted}
                />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          title={processing ? 'Processing...' : `Pay Now · PKR ${total.toLocaleString()}`}
          variant="success"
          icon="lock-closed"
          onPress={handlePayNow}
          disabled={processing || !job}
        />
      </View>
    </Screen>
  );
}

function PriceRow({ label, value, bold }) {
  return (
    <View style={styles.priceRow}>
      <Text style={[styles.priceLabel, bold && { color: colors.text_primary, fontWeight: '800', fontSize: 16 }]}>
        {label}
      </Text>
      <Text style={[styles.priceVal, bold && { fontSize: 18, color: colors.success }]}>
        PKR {value.toLocaleString()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg_card, borderRadius: radius.lg,
    padding: spacing.lg, marginBottom: spacing.md,
    borderWidth: 1, borderColor: colors.border,
  },
  cardLabel: { color: colors.text_muted, fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: spacing.sm },
  jobTitle: { color: colors.text_primary, fontSize: 17, fontWeight: '700' },
  engRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.sm },
  engName: { color: colors.text_secondary, fontSize: 14 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  metaTxt: { color: colors.text_muted, fontSize: 13 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  priceLabel: { color: colors.text_secondary, fontSize: 14 },
  priceVal: { color: colors.text_primary, fontSize: 14, fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  payTitle: { color: colors.text_primary, fontSize: 16, fontWeight: '700', marginBottom: spacing.md },
  methods: { gap: spacing.sm },
  method: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.bg_card, borderRadius: radius.lg,
    padding: spacing.md, borderWidth: 1.5, borderColor: colors.border,
  },
  methodSel: { borderColor: colors.purple_light, backgroundColor: colors.purple_dim },
  methodIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  methodLabel: { flex: 1, color: colors.text_primary, fontSize: 15, fontWeight: '700' },
  footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg_primary },
});
