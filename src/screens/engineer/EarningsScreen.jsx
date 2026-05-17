import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Animated } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius, font } from '../../theme';
import { earningsChart, earningsTransactions } from '../../mock/data';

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

function WithdrawSheet({ visible, onClose }) {
  if (!visible) return null;
  const [method, setMethod] = useState('jazzcash');
  return (
    <View style={styles.sheetOverlay}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.sheetTitle}>Withdraw Earnings</Text>
        <Text style={styles.sheetSub}>Available: PKR 67,500</Text>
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
  const data = earningsChart[tab];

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
          {earningsTransactions.map((tx) => (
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
                <Text style={styles.txFee}>fee -{tx.fee}</Text>
              </View>
            </View>
          ))}
        </View>

        <PrimaryButton
          title="Withdraw"
          variant="solid"
          icon="cash-outline"
          style={{ marginTop: spacing.xl }}
          onPress={() => setSheet(true)}
        />
      </ScrollView>

      <WithdrawSheet visible={sheet} onClose={() => setSheet(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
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
