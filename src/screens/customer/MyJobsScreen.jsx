import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import Screen from '../../components/Screen';
import JobCard from '../../components/JobCard';
import StatusChip from '../../components/StatusChip';
import { colors, spacing, font } from '../../theme';
import { job, recentJobs, engineer } from '../../mock/data';

export default function MyJobsScreen({ navigation }) {
  const active = { id: job.id, title: job.title, trade: 'Plumber', status: job.status, amount: job.quotedAmount, date: 'Today' };
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>My Jobs</Text>

        <Text style={styles.section}>Active</Text>
        <JobCard job={active} onPress={() => navigation.navigate('JobTracking')} />

        <Text style={styles.section}>Completed</Text>
        <View style={{ gap: spacing.sm }}>
          {recentJobs.map((j) => (
            <JobCard key={j.id} job={j} />
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text_primary, fontSize: font.h1, fontWeight: '800', marginBottom: spacing.lg },
  section: { color: colors.text_secondary, fontSize: 14, fontWeight: '700', marginTop: spacing.lg, marginBottom: spacing.md, textTransform: 'uppercase', letterSpacing: 1 },
});
