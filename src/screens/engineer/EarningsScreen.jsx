import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Animated, ActivityIndicator } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius, font } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Engineer/Earnings');

const TABS = ['Today', 'This Week', 'This Month'];

function CountUp({ value }) {
  const a = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    a.setValue(0);
    const id = a.addListener(({ value: v }) => setDisplay(Math.round(v)));
    Animated.timing(a, { toValue: value, duration: 700, useNativeDriver: false }).start();
    return () => a.removeListener(id);
  }, [value]);
  return <Text style={styles.total}>PKR {display.toLocaleString()}</Text>;
}

function BarChart({ data }) {
  const W = 300;
  const H = 150;
  const max = Math.max(...data.bars, 1);
  const n = data.bars.length;
  const gap = 14;
  const barW = (W - gap * (n - 1)) / n;
  const brightest = data.bars.indexOf(Math.max(...data.bars));
  return (
    <View style={styles.chartWrap}>
      <Svg width={W} height={H}>
        {data.bars.map((v, i) => {
          const h = (v / max) * (H - 20);
          return (
            <Rect
              key={i}
              x={i * (barW + gap)}
              y={H - h}
              width={barW}
              height={h}
              rx={6}
              fill={i === brightest ? colors.purple_light : colors.purple}
              opacity={i === brightest ? 1 : 0.55}
            />
          );
        })}
      </Svg>
      <View style={[styles.axis, { width: W }]}>
        {data.axis.map((l, i) => (
          <Text key={i} style={styles.axisLabel}>{l}</Text>
        ))}
      </View>
    </View>
  );
}

function WithdrawSheet({ visible, onClose, availableBalance }) {
  if (!visible) return null;
  const [method, setMethod] = useState('jazzcash');
  return (
    <View style={styles.sheetOverlay}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.sheetTitle}>Withdraw Earnings</Text>
        <Text style={styles.sheetSub}>Available: PKR {availableBalance.toLocaleString()}</Text>
        {[
          { k: 'jazzcash', label: 'JazzCash', icon: 'cellphone', tint: '#E2241B' },
          { k: 'easypaisa', label: 'Easypaisa', icon: 'wallet', tint: '#1FA22E' },
        ].map((m) => {
          const sel = method === m.k;
          return (
            <Pressable key={m.k} onPress={() => setMethod(m.k)} style={[styles.mRow, sel && styles.mRowSel]}>
              <View style={[styles.mIcon, { backgroundColor: m.tint }]}>
                <MaterialCommunityIcons name={m.icon} size={20} color="#fff" />
              </View>
              <Text style={styles.mLabel}>{m.label}</Text>
              <Ionicons name={sel ? 'radio-button-on' : 'radio-button-off'} size={20} color={sel ? colors.purple_light : colors.text_muted} />
            </Pressable>
          );
        })}
        <PrimaryButton title="Confirm Withdrawal" variant="success" icon="cash" style={{ marginTop: spacing.lg }} onPress={onClose} />
      </View>
    </View>
  );
}

export default function EarningsScreen() {
  const [tab, setTab] = useState('Today');
  const [sheet, setSheet] = useState(false);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [earningsChart, setEarningsChart] = useState({
    Today: { label: 'Today', total: 0, bars: [0, 0, 0, 0, 0, 0], axis: ['12a', '4a', '8a', '12p', '4p', '8p'] },
    'This Week': { label: 'This week', total: 0, bars: [0, 0, 0, 0, 0, 0, 0], axis: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
    'This Month': { label: 'This month', total: 0, bars: [0, 0, 0, 0], axis: ['W1', 'W2', 'W3', 'W4'] },
  });

  useEffect(() => {
    const loadEarnings = async () => {
      try {
        setLoading(true);
        logger.info('earnings_load_start');

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          logger.warn('earnings_no_user');
          setLoading(false);
          return;
        }

        const { data: jobs } = await supabase
          .from('jobs')
          .select('id, title, trade, created_at, quoted_amount')
          .eq('engineer_id', user.id)
          .eq('status', 'completed')
          .order('created_at', { ascending: false });

        const allJobs = jobs || [];
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekStart = new Date(todayStart);
        weekStart.setDate(todayStart.getDate() - todayStart.getDay());
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

        const todayBars = [0, 0, 0, 0, 0, 0];
        const weekBars = [0, 0, 0, 0, 0, 0, 0];
        const monthBars = [0, 0, 0, 0];
        let todayTotal = 0;
        let weekTotal = 0;
        let monthTotal = 0;

        allJobs.forEach((job) => {
          const amount = Number(job.quoted_amount || 0);
          const createdAt = new Date(job.created_at);

          if (createdAt >= todayStart) {
            todayTotal += amount;
            const hourBucket = Math.min(5, Math.floor(createdAt.getHours() / 4));
            todayBars[hourBucket] += amount;
          }

          if (createdAt >= weekStart) {
            weekTotal += amount;
            weekBars[createdAt.getDay()] += amount;
          }

          if (createdAt >= monthStart) {
            monthTotal += amount;
            const weekInMonth = Math.min(3, Math.floor((createdAt.getDate() - 1) / 7));
            monthBars[weekInMonth] += amount;
          }
        });

        setEarningsChart({
          Today: { label: 'Today', total: todayTotal, bars: todayBars, axis: ['12a', '4a', '8a', '12p', '4p', '8p'] },
          'This Week': {
            label: 'This week',
            total: weekTotal,
            bars: weekBars,
            axis: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          },
          'This Month': { label: 'This month', total: monthTotal, bars: monthBars, axis: ['W1', 'W2', 'W3', 'W4'] },
        });

        setTransactions(
          allJobs.slice(0, 8).map((job) => {
            const amount = Number(job.quoted_amount || 0);
            const fee = Math.round(amount * 0.1);
            return {
              id: job.id,
              title: job.title || `${job.trade || 'Service'} job`,
              date: new Date(job.created_at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              }),
              earned: amount,
              fee,
            };
          })
        );

        logger.info('earnings_load_success', { totalJobs: allJobs.length, todayTotal, weekTotal, monthTotal });
      } catch (err) {
        logger.error('earnings_load_failed', { error: err });
      } finally {
        setLoading(false);
      }
    };

    loadEarnings();
  }, []);

  const data = earningsChart[tab];
  const availableBalance = earningsChart['This Month']?.total || 0;

  if (loading) {
    return (
      <Screen>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.purple} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Earnings</Text>

        <View style={styles.tabs}>
          {TABS.map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={styles.tab}>
              <Text style={[styles.tabTxt, tab === t && styles.tabTxtOn]}>{t}</Text>
              {tab === t && <View style={styles.tabUnderline} />}
            </Pressable>
          ))}
        </View>

        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>{data.label} earnings</Text>
          <CountUp value={data.total} />
          <BarChart data={data} />
        </View>

        <Text style={styles.section}>Transactions</Text>
        <View style={{ gap: spacing.sm }}>
          {transactions.length ? transactions.map((tx) => (
            <View key={tx.id} style={styles.tx}>
              <View style={styles.txIcon}>
                <MaterialCommunityIcons name="pipe-wrench" size={18} color={colors.purple_light} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.txTitle}>{tx.title}</Text>
                <Text style={styles.txDate}>{tx.date}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.txEarned}>+PKR {tx.earned.toLocaleString()}</Text>
                <Text style={styles.txFee}>fee -PKR {tx.fee.toLocaleString()}</Text>
              </View>
            </View>
          )) : (
            <View style={styles.tx}>
              <Text style={styles.txDate}>No completed jobs yet.</Text>
            </View>
          )}
        </View>

        <PrimaryButton
          title="Withdraw"
          variant="solid"
          icon="cash-outline"
          style={{ marginTop: spacing.xl }}
          onPress={() => setSheet(true)}
        />
      </ScrollView>

      <WithdrawSheet visible={sheet} onClose={() => setSheet(false)} availableBalance={availableBalance} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { color: colors.text_primary, fontSize: font.h1, fontWeight: '800', marginBottom: spacing.lg },
  tabs: { flexDirection: 'row', marginBottom: spacing.lg },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm },
  tabTxt: { color: colors.text_muted, fontSize: 14, fontWeight: '700' },
  tabTxtOn: { color: colors.text_primary },
  tabUnderline: { height: 3, width: 28, backgroundColor: colors.purple_light, borderRadius: 2, marginTop: 7 },
  totalCard: {
    backgroundColor: colors.bg_card, borderRadius: radius.xl,
    padding: spacing.lg, alignItems: 'center', marginBottom: spacing.lg,
    borderWidth: 1, borderColor: colors.border,
  },
  totalLabel: { color: colors.text_secondary, fontSize: 13 },
  total: { color: colors.text_primary, fontSize: 34, fontWeight: '800', marginTop: 8, marginBottom: spacing.lg },
  chartWrap: { alignItems: 'center' },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  axisLabel: { color: colors.text_muted, fontSize: 11, flex: 1, textAlign: 'center' },
  section: { color: colors.text_primary, fontSize: font.h3, fontWeight: '700', marginBottom: spacing.md },
  tx: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.bg_card, borderRadius: radius.lg, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border,
  },
  txIcon: {
    width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.purple_dim,
    alignItems: 'center', justifyContent: 'center',
  },
  txTitle: { color: colors.text_primary, fontSize: 14, fontWeight: '700' },
  txDate: { color: colors.text_muted, fontSize: 12, marginTop: 2 },
  txEarned: { color: colors.success, fontSize: 14, fontWeight: '800' },
  txFee: { color: colors.danger, fontSize: 11, marginTop: 2 },
  sheetOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end' },
  sheetBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: colors.bg_card, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    padding: spacing.lg, paddingBottom: spacing.xl,
  },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: spacing.md },
  sheetTitle: { color: colors.text_primary, fontSize: 20, fontWeight: '800' },
  sheetSub: { color: colors.text_secondary, fontSize: 14, marginTop: 4, marginBottom: spacing.lg },
  mRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.bg_elevated, borderRadius: radius.lg, padding: spacing.md,
    borderWidth: 1.5, borderColor: colors.border, marginBottom: spacing.sm,
  },
  mRowSel: { borderColor: colors.purple_light, backgroundColor: colors.purple_dim },
  mIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  mLabel: { flex: 1, color: colors.text_primary, fontSize: 15, fontWeight: '700' },
});
