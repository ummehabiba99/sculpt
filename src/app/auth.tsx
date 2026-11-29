import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Card, Chip, Field, Screen, styles, Txt } from '@/components/ui';
import { Space, useColors } from '@/constants/theme';
import { LANGUAGES, useI18n, type StringKey } from '@/i18n';
import { useApp } from '@/state/app';

export default function AuthScreen() {
  const c = useColors();
  const { t, lang, setLang } = useI18n();
  const { signIn, signUp } = useApp();
  const [creating, setCreating] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<StringKey | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password || (creating && !name.trim())) return setError('err_fill_all');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('err_email');
    if (creating && password.length < 6) return setError('err_password_short');
    setBusy(true);
    setError(await (creating ? signUp(name, email, password) : signIn(email, password)));
    setBusy(false);
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: Space.sm, marginVertical: Space.xl }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 22,
            backgroundColor: c.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Ionicons name="barbell" size={38} color={c.onPrimary} />
        </View>
        <Txt variant="title">Sculpt</Txt>
        <Txt color="dim">{t('app_tagline')}</Txt>
      </View>

      <View style={[styles.wrap, { justifyContent: 'center' }]}>
        {LANGUAGES.map((l) => (
          <Chip key={l.id} label={l.label} selected={lang === l.id} onPress={() => setLang(l.id)} />
        ))}
      </View>

      <Card>
        <Txt variant="h2">{t(creating ? 'sign_up' : 'sign_in')}</Txt>
        {creating && <Field label={t('name')} value={name} onChangeText={setName} autoCapitalize="words" />}
        <Field
          label={t('email')}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
        />
        <Field label={t('password')} value={password} onChangeText={setPassword} secureTextEntry />
        {error && (
          <Txt variant="small" color="danger">
            {t(error)}
          </Txt>
        )}
        <Button label={t(creating ? 'sign_up' : 'sign_in')} onPress={submit} disabled={busy} big />
        <Pressable
          onPress={() => {
            setCreating(!creating);
            setError(null);
          }}
          hitSlop={10}>
          <Txt variant="small" color="primary" bold center>
            {t(creating ? 'have_account' : 'no_account')}
          </Txt>
        </Pressable>
      </Card>

      <View style={[styles.row, { justifyContent: 'center' }]}>
        <Ionicons name="lock-closed" size={14} color={c.dim} />
        <Txt variant="small" color="dim">
          {t('local_note')}
        </Txt>
      </View>
    </Screen>
  );
}
