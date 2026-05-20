import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable, KeyboardAvoidingView, Platform, Alert, Linking } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';
import { supabase } from '../../supabaseClient';
import { createLogger, maskEmail } from '../../utils/logger';

const logger = createLogger('Auth/Login');

export default function LoginScreen({ navigation, route }) {
  const role = route?.params?.role || 'customer';
  const accent = role === 'engineer' ? colors.success : colors.purple;

  const [show, setShow] = useState(false);
  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  const handleLogin = async ({ email, password }) => {
    logger.info('login_attempt', { email: maskEmail(email), role });

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      logger.error('login_failed', { email: maskEmail(email), error });
      alert(error.message);
      return;
    }

    logger.info('login_success', { userId: data?.user?.id, session: Boolean(data?.session) });

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    logger.debug('profile_lookup_complete', { userId: data.user.id, profileRole: profile?.role || null });

    if (profile) {
      if (profile.role === 'customer') {
        logger.info('navigate_app', { target: 'CustomerApp' });
        navigation.replace('CustomerApp');
      } else {
        logger.info('navigate_app', { target: 'EngineerApp' });
        navigation.replace('EngineerApp');
      }
    }
  };

  const handleForgotPassword = async () => {
    const email = getValues('email').trim();

    if (!email) {
      Alert.alert('Reset password', 'Add email first.');
      return;
    }

    logger.info('reset_password_attempt', { email: maskEmail(email), role });

    const { error } = await supabase.auth.resetPasswordForEmail(email);

    if (error) {
      logger.error('reset_password_failed', { email: maskEmail(email), error });
      Alert.alert('Reset password failed', error.message);
      return;
    }

    logger.info('reset_password_sent', { email: maskEmail(email) });
    Alert.alert('Check email', 'Reset link sent.');
  };

  const handleGoogleLogin = async () => {
    logger.info('google_login_tapped', { role });

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'engineerconnect://auth/callback',
        },
      });

      if (error) {
        logger.error('google_login_failed', { role, error });
        Alert.alert('Google sign-in failed', error.message);
        return;
      }

      if (data?.url) {
        logger.info('google_login_redirect', { role });
        await Linking.openURL(data.url);
      } else {
        Alert.alert('Google sign-in', 'OAuth redirect URL missing.');
      }
    } catch (err) {
      logger.error('google_login_exception', { role, error: err });
      Alert.alert('Google sign-in failed', err.message || 'Unable to start Google sign-in.');
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Log In" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.logo, { backgroundColor: accent }]}>
            <MaterialCommunityIcons
              name={role === 'engineer' ? 'wrench-clock' : 'account-wrench'}
              size={32}
              color="#fff"
            />
          </View>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.sub}>
            Log in to continue as {role === 'engineer' ? 'an engineer' : 'a customer'}.
          </Text>

          <Text style={styles.label}>Email</Text>
          <Controller
            control={control}
            name="email"
            rules={{ required: 'Email required' }}
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={[styles.inputWrap, errors.email && styles.inputWrapError]}>
                <Ionicons name="mail-outline" size={18} color={colors.text_muted} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. ahmed@email.com"
                  placeholderTextColor={colors.text_muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                />
              </View>
            )}
          />
          {errors.email ? <Text style={styles.errorText}>{errors.email.message}</Text> : null}

          <Text style={styles.label}>Password</Text>
          <Controller
            control={control}
            name="password"
            rules={{ required: 'Password required' }}
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={[styles.inputWrap, errors.password && styles.inputWrapError]}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.text_muted} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter password"
                  placeholderTextColor={colors.text_muted}
                  secureTextEntry={!show}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                />
                <Pressable onPress={() => setShow((s) => !s)} hitSlop={8}>
                  <Ionicons
                    name={show ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={colors.text_muted}
                  />
                </Pressable>
              </View>
            )}
          />
          {errors.password ? <Text style={styles.errorText}>{errors.password.message}</Text> : null}

          <Pressable style={styles.forgot} onPress={handleForgotPassword}>
            <Text style={[styles.forgotTxt, { color: accent }]}>Forgot password?</Text>
          </Pressable>

          <PrimaryButton
            title="Log In"
            variant={role === 'engineer' ? 'success' : 'solid'}
            icon="arrow-forward"
            style={{ marginTop: spacing.lg }}
            onPress={handleSubmit(handleLogin)}
            disabled={isSubmitting}
          />

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.or}>or</Text>
            <View style={styles.line} />
          </View>

          <PrimaryButton
            title="Continue with Google"
            variant="outline"
            icon="logo-google"
            onPress={handleGoogleLogin}
          />

          <View style={styles.footer}>
            <Text style={styles.footerTxt}>Don't have an account? </Text>
            <Pressable onPress={() => navigation.navigate('Signup', { role })}>
              <Text style={[styles.footerLink, { color: accent }]}>Sign up</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 64, height: 64, borderRadius: radius.xl,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg,
  },
  title: { color: colors.text_primary, fontSize: 26, fontWeight: '800' },
  sub: { color: colors.text_secondary, fontSize: 14, marginTop: 6, marginBottom: spacing.xl },
  label: { color: colors.text_secondary, fontSize: 13, fontWeight: '700', marginBottom: spacing.sm, marginTop: spacing.md },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.bg_input, borderRadius: radius.lg,
    paddingHorizontal: spacing.md, height: 52,
    borderWidth: 1, borderColor: colors.border,
  },
  inputWrapError: { borderColor: colors.error || '#ff5a5f' },
  cc: { color: colors.text_secondary, fontSize: 15, fontWeight: '700' },
  input: { flex: 1, color: colors.text_primary, fontSize: 15 },
  errorText: { color: colors.error || '#ff5a5f', fontSize: 12, marginTop: 6 },
  forgot: { alignSelf: 'flex-end', marginTop: spacing.md },
  forgotTxt: { fontSize: 13, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.lg },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  or: { color: colors.text_muted, fontSize: 13 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  footerTxt: { color: colors.text_secondary, fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '800' },
});
