import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

type CardProps = ViewProps & { padded?: boolean };

export function Card({ children, style, padded = true, ...props }: CardProps) {
  const { theme } = useTheme();
  const elevated = theme.mode !== 'highContrast';
  return (
    <View
      {...props}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          padding: padded ? theme.spacing.md : 0,
          shadowColor: elevated ? '#102A43' : 'transparent',
          shadowOpacity: elevated ? 0.055 : 0,
          shadowRadius: elevated ? 14 : 0,
          shadowOffset: { width: 0, height: elevated ? 5 : 0 },
          elevation: elevated ? 1 : 0,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ card: { borderWidth: 1, borderRadius: 18 } });
