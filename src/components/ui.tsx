import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { Radius, Space, useColors, type ColorName } from '@/constants/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

const SIZES = {
  title: { fontSize: 28, fontWeight: '800' },
  h2: { fontSize: 20, fontWeight: '700' },
  h3: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 15, fontWeight: '400' },
  small: { fontSize: 13, fontWeight: '400' },
  tiny: { fontSize: 11, fontWeight: '600' },
} as const;

interface TxtProps extends TextProps {
  variant?: keyof typeof SIZES;
  color?: ColorName;
  bold?: boolean;
  center?: boolean;
}

export function Txt({ variant = 'body', color = 'text', bold, center, style, ...rest }: TxtProps) {
  const c = useColors();
  const size = SIZES[variant];
  return (
    <Text
      {...rest}
      style={[
        // Devanagari needs more line height than Latin text.
        { color: c[color], fontSize: size.fontSize, fontWeight: size.fontWeight, lineHeight: size.fontSize * 1.45 },
        bold && { fontWeight: '700' },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}

interface ScreenProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  onBack?: () => void;
  scroll?: boolean;
  footer?: ReactNode;
}

export function Screen({ children, title, subtitle, right, onBack, scroll = true, footer }: ScreenProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const header = (title || onBack) && (
    <View style={styles.header}>
      {onBack && <IconButton icon="chevron-back" onPress={onBack} />}
      <View style={{ flex: 1 }}>
        {title && <Txt variant={onBack ? 'h2' : 'title'}>{title}</Txt>}
        {subtitle && (
          <Txt variant="small" color="dim">
            {subtitle}
          </Txt>
        )}
      </View>
      {right}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: Space.xxl + (footer ? 0 : insets.bottom) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1 }]}>
          {header}
          {children}
        </View>
      )}
      {footer && (
        <View
          style={[
            styles.footer,
            { backgroundColor: c.bg, borderTopColor: c.border, paddingBottom: insets.bottom + Space.md },
          ]}>
          {footer}
        </View>
      )}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const c = useColors();
  const base = [styles.card, { backgroundColor: c.card, borderColor: c.border }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

export function Section({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.section}>
      <Txt variant="h3">{title}</Txt>
      {action && (
        <Pressable onPress={onAction} hitSlop={10}>
          <Txt variant="small" color="primary" bold>
            {action}
          </Txt>
        </Pressable>
      )}
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  big?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, variant = 'primary', icon, disabled, big, style }: ButtonProps) {
  const c = useColors();
  const bg = { primary: c.primary, secondary: c.cardAlt, ghost: 'transparent', danger: c.danger }[variant];
  const fg = variant === 'primary' || variant === 'danger' ? c.onPrimary : variant === 'ghost' ? c.primary : c.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, minHeight: big ? 60 : 48 },
        pressed && styles.pressed,
        disabled && { opacity: 0.4 },
        style,
      ]}>
      {icon && <Ionicons name={icon} size={big ? 22 : 18} color={fg} />}
      <Text style={{ color: fg, fontSize: big ? 18 : 15, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, color = 'text' }: { icon: IconName; onPress: () => void; color?: ColorName }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      style={({ pressed }) => [styles.iconButton, { backgroundColor: c.cardAlt }, pressed && styles.pressed]}>
      <Ionicons name={icon} size={20} color={c[color]} />
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName }) {
  const c = useColors();
  const fg = selected ? c.onPrimary : c.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[
        styles.chip,
        { backgroundColor: selected ? c.primary : c.cardAlt, borderColor: selected ? c.primary : c.border },
      ]}>
      {icon && <Ionicons name={icon} size={14} color={fg} />}
      <Text style={{ color: fg, fontSize: 13, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ label, color = 'dim' }: { label: string; color?: ColorName }) {
  const c = useColors();
  return (
    <View style={[styles.tag, { borderColor: c[color] }]}>
      <Text style={{ color: c[color], fontSize: 11, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

interface ChoiceProps {
  title: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
}

/** Large tappable option used in the plan setup. */
export function Choice({ title, description, selected, onPress, icon }: ChoiceProps) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.choice,
        { backgroundColor: selected ? c.primarySoft : c.card, borderColor: selected ? c.primary : c.border },
      ]}>
      {icon && <Ionicons name={icon} size={24} color={selected ? c.primary : c.dim} />}
      <View style={{ flex: 1 }}>
        <Txt variant="h3">{title}</Txt>
        {description && (
          <Txt variant="small" color="dim">
            {description}
          </Txt>
        )}
      </View>
      <Ionicons
        name={selected ? 'checkmark-circle' : 'ellipse-outline'}
        size={22}
        color={selected ? c.primary : c.border}
      />
    </Pressable>
  );
}

interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  label?: string;
  big?: boolean;
}

/** Plus and minus buttons around a number, so logging needs no keyboard. */
export function Stepper({ value, onChange, step = 1, min = 0, max = 9999, unit, label, big }: StepperProps) {
  const c = useColors();
  const set = (next: number) => onChange(Math.min(max, Math.max(min, Math.round(next * 100) / 100)));
  const size = big ? 56 : 44;
  const button = (icon: IconName, delta: number) => (
    <Pressable
      onPress={() => set(value + delta)}
      hitSlop={6}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.stepButton,
        { width: size, height: size, backgroundColor: c.cardAlt },
        pressed && styles.pressed,
      ]}>
      <Ionicons name={icon} size={big ? 26 : 20} color={c.text} />
    </Pressable>
  );
  return (
    <View style={{ gap: Space.xs }}>
      {label && (
        <Txt variant="tiny" color="dim">
          {label.toUpperCase()}
        </Txt>
      )}
      <View style={styles.stepper}>
        {button('remove', -step)}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ color: c.text, fontSize: big ? 34 : 22, fontWeight: '800' }}>
            {Number.isInteger(value) ? value : value.toFixed(1)}
            {unit && <Text style={{ fontSize: big ? 16 : 13, fontWeight: '600', color: c.dim }}> {unit}</Text>}
          </Text>
        </View>
        {button('add', step)}
      </View>
    </View>
  );
}

export function Bar({ value, color = 'primary', height = 8 }: { value: number; color?: ColorName; height?: number }) {
  const c = useColors();
  const pct = Math.min(1, Math.max(0, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: c.cardAlt, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height, borderRadius: height, backgroundColor: c[color] }} />
    </View>
  );
}

interface RingProps {
  value: number;
  size?: number;
  color?: ColorName;
  children?: ReactNode;
}

export function Ring({ value, size = 64, color = 'primary', children }: RingProps) {
  const c = useColors();
  const stroke = Math.max(5, size * 0.11);
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const pct = Math.min(1, Math.max(0, value));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={c.cardAlt} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={c[color]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${length * pct} ${length}`}
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

export function Field({ label, style, ...rest }: TextInputProps & { label: string }) {
  const c = useColors();
  return (
    <View style={{ gap: Space.xs }}>
      <Txt variant="tiny" color="dim">
        {label.toUpperCase()}
      </Txt>
      <TextInput
        placeholderTextColor={c.dim}
        {...rest}
        style={[styles.input, { backgroundColor: c.cardAlt, color: c.text, borderColor: c.border }, style]}
      />
    </View>
  );
}

interface RowItemProps {
  icon: IconName;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: ReactNode;
  tint?: ColorName;
}

export function RowItem({ icon, title, subtitle, onPress, right, tint = 'primary' }: RowItemProps) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.rowItem, pressed && styles.pressed]}>
      <View style={[styles.rowIcon, { backgroundColor: c.cardAlt }]}>
        <Ionicons name={icon} size={18} color={c[tint]} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt bold>{title}</Txt>
        {subtitle && (
          <Txt variant="small" color="dim">
            {subtitle}
          </Txt>
        )}
      </View>
      {right ?? (onPress && <Ionicons name="chevron-forward" size={18} color={c.dim} />)}
    </Pressable>
  );
}

export function Divider() {
  const c = useColors();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }} />;
}

export function Empty({ icon, text }: { icon: IconName; text: string }) {
  const c = useColors();
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={28} color={c.dim} />
      <Txt variant="small" color="dim" center>
        {text}
      </Txt>
    </View>
  );
}

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function Sheet({ visible, onClose, title, subtitle, children }: SheetProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: c.bg, paddingBottom: insets.bottom + Space.lg }]}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Txt variant="h2">{title}</Txt>
            {subtitle && (
              <Txt variant="small" color="dim">
                {subtitle}
              </Txt>
            )}
          </View>
          <IconButton icon="close" onPress={onClose} />
        </View>
        <ScrollView
          contentContainerStyle={{ gap: Space.md, paddingBottom: Space.lg }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  content: { padding: Space.lg, gap: Space.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: Space.md, marginBottom: Space.xs },
  footer: { paddingHorizontal: Space.lg, paddingTop: Space.md, borderTopWidth: StyleSheet.hairlineWidth, gap: Space.sm },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Space.sm },
  card: { borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: Space.lg, gap: Space.md },
  pressed: { opacity: 0.7 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    borderRadius: Radius.md,
    paddingHorizontal: Space.lg,
  },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.pill, borderWidth: 1, alignSelf: 'flex-start' },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.lg,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  stepButton: { borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  input: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Space.md,
    minHeight: 48,
    fontSize: 16,
  },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingVertical: Space.sm },
  rowIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: Space.sm, paddingVertical: Space.xl },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Space.lg,
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
});
