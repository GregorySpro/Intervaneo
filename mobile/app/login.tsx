import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { Logo } from '@/components/Logo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function LoginScreen() {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) return;
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      router.replace('/(app)/interventions');
    } catch {
      Alert.alert('Erreur', 'Identifiants incorrects. Réessayez.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 24 }]} keyboardShouldPersistTaps="handled">
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.brand}>
            <Logo size={34} />
            <Text style={styles.wordmark}>intervaneo</Text>
          </View>
          <Text style={styles.tagline}>
            Le terrain,{'\n'}<Text style={styles.coral}>enfin</Text>{'\n'}maîtrisé.
          </Text>
          <Text style={styles.sub}>Vos interventions, votre journée,{'\n'}en un seul endroit.</Text>
        </View>

        {/* Form card */}
        <View style={styles.card}>
          <View style={styles.field}>
            <Text style={styles.label}>EMAIL</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="vous@entreprise.fr"
              placeholderTextColor="#B0ACA4"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>MOT DE PASSE</Text>
            <View style={styles.pwRow}>
              <TextInput
                style={[styles.input, { paddingRight: 48 }]}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#B0ACA4"
                secureTextEntry={!showPw}
                autoCapitalize="none"
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPw(!showPw)}>
                <Text style={styles.eyeTxt}>{showPw ? '🙈' : '👁'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, loading && { opacity: 0.6 }]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.submitTxt}>Se connecter →</Text>
            }
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0D0F17' },
  scroll: { flexGrow: 1 },
  hero: { flex: 1, paddingHorizontal: 28, paddingBottom: 32 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 48 },
  wordmark: { color: '#fff', fontSize: 15, fontWeight: '700' },
  tagline: { fontSize: 42, fontWeight: '900', color: '#fff', lineHeight: 46, letterSpacing: -1, marginBottom: 14 },
  coral: { color: '#FF5533' },
  sub: { fontSize: 14, color: 'rgba(255,255,255,0.38)', lineHeight: 22 },
  card: {
    backgroundColor: '#F3EFE8',
    borderRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    padding: 28,
    paddingBottom: 48,
    gap: 14,
  },
  field: { gap: 7 },
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: '#6B6864' },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E8E4DC',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 15,
    color: '#0D0F17',
  },
  pwRow: { position: 'relative' },
  eyeBtn: { position: 'absolute', right: 14, top: 14 },
  eyeTxt: { fontSize: 18 },
  submitBtn: {
    backgroundColor: '#FF5533',
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
    marginTop: 6,
  },
  submitTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
