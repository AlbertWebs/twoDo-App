import React from 'react';
import { StyleSheet, Text, TextInput, type TextProps, type TextInputProps } from 'react-native';
import { themedStyle, useAppTheme, themedColor } from './theme';

const weights: Record<string, string> = {
  '200': 'Nunito_200ExtraLight', '300': 'Nunito_300Light', '400': 'Nunito_400Regular',
  '500': 'Nunito_500Medium', '600': 'Nunito_600SemiBold', '700': 'Nunito_700Bold',
  '800': 'Nunito_800ExtraBold', '900': 'Nunito_900Black', bold: 'Nunito_700Bold',
};
export function AppText({ style, ...props }: TextProps) {
  const { theme } = useAppTheme();
  const resolved = StyleSheet.flatten(style);
  const fontFamily = resolved?.fontFamily ?? (resolved?.fontStyle === 'italic' ? 'Nunito_400Regular_Italic' : weights[String(resolved?.fontWeight ?? '400')] ?? 'Nunito_400Regular');
  return <Text {...props} style={[{ fontFamily }, themedStyle(style, theme)]} />;
}
export function AppTextInput({ style, ...props }: TextInputProps) {
  const { theme } = useAppTheme();
  return <TextInput {...props} placeholderTextColor={themedColor(props.placeholderTextColor, 'color', theme) as TextInputProps['placeholderTextColor']} style={[{ fontFamily: 'Nunito_400Regular' }, themedStyle(style, theme)]} />;
}
