import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import Screen from '../../components/Screen';
import JobCard from '../../components/JobCard';
import { colors, spacing, font, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Customer/MyJobs');

export default function MyJobsScreen({ navigation }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    logger.info('my_jobs_mount');

    let jobsChannel = null;
    let disposed = false;
    let isMounted = true;

    const setup = async () => {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user || !isMounted) {
        setLoading(false);
        return;
      }

      await loadJobs(user.id);

      jobsChannel = supabase
        .channel(`customer-jobs-${user.id}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'jobs', filter: `customer_id=eq.${user.id}` },
          () => {
            loadJobs(user.id);
          }
        )
        .subscribe();

      if (disposed && jobsChannel) {
        supabase.removeChannel(jobsChannel);
      }
    };

    setup();

    const unsubscribeFocus = navigation.addListener('focus', () => {
      loadJobs();
    });

    return () => {
      disposed = true;
      isMounted = false;
      unsubscribeFocus();
      if (jobsChannel) {
        supabase.removeChannel(jobsChannel);
      }
    };
  }, [navigation]);

  const loadJobs = async (customerId) => {
    try {
      logger.info('my_jobs_load_start');
      const { data: { user } } = await supabase.auth.getUser();
      const targetUserId = customerId || user?.id;

      if (!targetUserId) {
        logger.warn('my_jobs_no_user');
        return;
      }

      const { data } = await supabase
        .from('jobs')
        .select('*')
        .eq('customer_id', targetUserId)
        .order('created_at', { ascending: false });

      setJobs(data || []);
      logger.info('my_jobs_load_success', { total: data?.length || 0 });
    } catch (err) {
      logger.error('my_jobs_load_failed', { error: err });
    } finally {
      setLoading(false);
    }
  };

  const active = jobs.find((job) => !['completed', 'cancelled'].includes(job.status));
  const completed = jobs.filter((job) => job.status === 'completed');

  return (
    <Screen>
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.purple} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>My Jobs</Text>

          <Text style={styles.section}>Active</Text>
          {active ? (
            <JobCard
              job={formatJob(active)}
              onPress={() => navigation.navigate('JobTracking', { jobId: active.id })}
            />
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTxt}>No active job right now.</Text>
            </View>
          )}

          <Text style={styles.section}>Completed</Text>
          {completed.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              {completed.map((j) => (
                <JobCard
                  key={j.id}
                  job={formatJob(j)}
                  onPress={() => navigation.navigate('JobTracking', { jobId: j.id })}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTxt}>Completed jobs will appear here after work is done.</Text>
            </View>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

function formatJob(job) {
  return {
    id: job.id,
    title: job.title || job.triage_brief?.faultType || 'Service request',
    trade: job.trade,
    status: job.status,
    amount: job.quoted_amount || job.amount,
    date: job.created_at ? new Date(job.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Today',
  };
}

const styles = StyleSheet.create({
  title: { color: colors.text_primary, fontSize: font.h1, fontWeight: '800', marginBottom: spacing.lg },
  section: { color: colors.text_secondary, fontSize: 14, fontWeight: '700', marginTop: spacing.lg, marginBottom: spacing.md, textTransform: 'uppercase', letterSpacing: 1 },
  emptyCard: {
    backgroundColor: colors.bg_card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  emptyTxt: { color: colors.text_muted, fontSize: 13, lineHeight: 18 },
});
