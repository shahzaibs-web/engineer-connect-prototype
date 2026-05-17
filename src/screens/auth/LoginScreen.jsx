import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, spacing, radius } from '../../theme';

export default function LoginScreen({ navigation, route }) {
  const role = route?.params?.role || 'customer';
  const accent = role === 'engineer' ? colors.success : colors.purple;
  const target = role === 'engineer' ? 'EngineerApp' : 'CustomerApp';

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);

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

          <Text style={styles.label}>Phone number</Text>
          <View style={styles.inputWrap}>
            <Text style={styles.cc}>+92</Text>
            <TextInput
              style={styles.input}
              placeholder="300 1234567"
              placeholderTextColor={colors.text_muted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <Text style={styles.label}>Password</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.text_muted} />
            <TextInput
              style={styles.input}
              placeholder="Enter password"
              placeholderTextColor={colors.text_muted}
              secureTextEntry={!show}
              value={password}
              onChangeText={setPassword}
            />
            <Pressable onPress={() => setShow((s) => !s)} hitSlop={8}>
              <Ionicons
                name={show ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color={colors.text_muted}
              />
            </Pressable>
          </View>

          <Pressable style={styles.forgot}>
            <Text style={[styles.forgotTxt, { color: accent }]}>Forgot password?</Text>
          </Pressable>

          <PrimaryButton
            title="Log In"
            variant={role === 'engineer' ? 'success' : 'solid'}
            icon="arrow-forward"
            style={{ marginTop: spacing.lg }}
            onPress={() =>
              navigation.reset({ index: 0, routes: [{ name: target }] })
            }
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
            onPress={() =>
              navigation.reset({ index: 0, routes: [{ name: target }] })
            }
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
  cc: { color: colors.text_secondary, fontSize: 15, fontWeight: '700' },
  input: { flex: 1, color: colors.text_primary, fontSize: 15 },
  forgot: { alignSelf: 'flex-end', marginTop: spacing.md },
  forgotTxt: { fontSize: 13, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.lg },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  or: { color: colors.text_muted, fontSize: 13 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  footerTxt: { color: colors.text_secondary, fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '800' },
});
