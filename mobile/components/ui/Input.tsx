import React from 'react';
import {
  TextInput,
  View,
  Text,
  StyleSheet,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@/hooks/use-theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  mono?: boolean;
}

export default function Input({ label, error, containerStyle, mono, style, ...props }: InputProps) {
  const { colors, spacing, radius, fonts } = useTheme();

  return (
    <View style={[styles.container, { gap: spacing.xs }, containerStyle]}>
      {label && (
        <Text style={[styles.label, { fontFamily: fonts.mono, color: colors.mutedForeground }]}>
          {label}
        </Text>
      )}
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.input,
            borderColor: colors.border,
            borderRadius: radius.md,
            color: colors.foreground,
            fontFamily: fonts.sans,
            paddingHorizontal: spacing.base,
            paddingVertical: spacing.sm,
          },
          mono && { fontFamily: fonts.mono, fontSize: 12 },
          error && { borderColor: colors.destructive },
          style as any,
        ]}
        placeholderTextColor={colors.mutedForeground}
        selectionColor={colors.primary}
        {...props}
      />
      {error && (
        <Text style={[styles.error, { fontFamily: fonts.mono, color: colors.destructive }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

interface TextareaProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  rows?: number;
}

export function Textarea({ label, error, containerStyle, rows = 4, style, ...props }: TextareaProps) {
  const { colors, spacing, radius, fonts } = useTheme();

  return (
    <View style={[styles.container, { gap: spacing.xs }, containerStyle]}>
      {label && (
        <Text style={[styles.label, { fontFamily: fonts.mono, color: colors.mutedForeground }]}>
          {label}
        </Text>
      )}
      <TextInput
        style={[
          styles.input,
          styles.textarea,
          {
            backgroundColor: colors.input,
            borderColor: colors.border,
            borderRadius: radius.md,
            color: colors.foreground,
            fontFamily: fonts.sans,
            paddingHorizontal: spacing.base,
            paddingVertical: spacing.md,
            minHeight: rows * 22,
          },
          error && { borderColor: colors.destructive },
          style as any,
        ]}
        placeholderTextColor={colors.mutedForeground}
        selectionColor={colors.primary}
        multiline
        textAlignVertical="top"
        {...props}
      />
      {error && (
        <Text style={[styles.error, { fontFamily: fonts.mono, color: colors.destructive }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  label: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    height: 44,
    fontSize: 14,
  },
  textarea: {
    height: 'auto',
  },
  error: {
    fontSize: 10,
    marginTop: 2,
  },
});
