import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image as NativeImage, KeyboardAvoidingView as NativeKeyboardAvoidingView, Modal as NativeModal, Platform, Pressable as NativePressable, ScrollView as NativeScrollView, StatusBar as NativeStatusBar, Switch as NativeSwitch, TextInput as NativeTextInput, TouchableOpacity as NativeTouchableOpacity, View as NativeView, StyleSheet, type ImageProps, type KeyboardAvoidingViewProps, type ModalProps, type PressableProps, type PressableStateCallbackType, type ScrollViewProps, type SwitchProps, type TextInputProps, type TouchableOpacityProps, type ViewProps, type ViewStyle, type StyleProp } from 'react-native';
import { SafeAreaView as NativeSafeAreaView, type Edge } from 'react-native-safe-area-context';
import { LinearGradient as NativeLinearGradient } from 'expo-linear-gradient';
import type { LinearGradientProps } from 'expo-linear-gradient';

export type AppTheme = 'dark' | 'light';
const THEME_STORAGE_KEY = 'twodo.appearance';
const ThemeContext = createContext<{ theme: AppTheme; setTheme: (theme: AppTheme) => void }>({ theme: 'dark', setTheme: () => {} });

export function ThemeProvider({ children }: React.PropsWithChildren) {
  const [theme, setThemeState] = useState<AppTheme>('dark');

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY).then(value => {
      if (value === 'dark' || value === 'light') {
        setThemeState(value);
      }
    }).catch(() => {});
  }, []);

  const setTheme = useCallback((nextTheme: AppTheme) => {
    setThemeState(nextTheme);
    AsyncStorage.setItem(THEME_STORAGE_KEY, nextTheme).catch(() => {});
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(ThemeContext);
}

function colorChannels(color: string): [number, number, number, number] | null {
  const match = color.match(/^#([\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i);

  if (!match) {
    return null;
  }

  let hex = match[1];
  if (hex.length === 3) {
    hex = hex.split('').map(channel => channel + channel).join('');
  }

  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
    hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) : 255,
  ];
}

function hueToRgb(p: number, q: number, t: number): number {
  let value = t;
  if (value < 0) value += 1;
  if (value > 1) value -= 1;
  if (value < 1 / 6) return p + (q - p) * 6 * value;
  if (value < 1 / 2) return q;
  if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6;
  return p;
}

function hueColor(r: number, g: number, b: number, lightness: number, saturationScale: number): string {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  let hue = 0;
  let saturation = 0;

  if (delta > 0) {
    saturation = delta / (1 - Math.abs(2 * ((maximum + minimum) / 2) - 1));
    if (maximum === red) hue = ((green - blue) / delta) % 6;
    else if (maximum === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
    hue /= 6;
    if (hue < 0) hue += 1;
  }

  saturation *= saturationScale;
  const q = lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation;
  const p = 2 * lightness - q;
  const channels = [hueToRgb(p, q, hue + 1 / 3), hueToRgb(p, q, hue), hueToRgb(p, q, hue - 1 / 3)];

  return `#${channels.map(channel => Math.round(channel * 255).toString(16).padStart(2, '0')).join('')}`;
}

export function themedColor(color: unknown, property: string, theme: AppTheme): unknown {
  if (theme === 'dark' || typeof color !== 'string') return color;
  const channels = colorChannels(color);
  if (!channels || channels[3] < 190) return color;
  const [red, green, blue] = channels;
  const lightness = (Math.max(red, green, blue) + Math.min(red, green, blue)) / 510;
  const saturation = Math.max(red, green, blue) === Math.min(red, green, blue)
    ? 0
    : (Math.max(red, green, blue) - Math.min(red, green, blue)) / (255 - Math.abs(2 * ((Math.max(red, green, blue) + Math.min(red, green, blue)) / 2) - 255));

  if (property === 'backgroundColor' && lightness < 0.52) {
    if (saturation < 0.16) return lightness < 0.13 ? '#FBE4D3' : lightness < 0.24 ? '#FFF9F5' : '#F2DCCB';
    return hueColor(red, green, blue, lightness < 0.22 ? 0.94 : 0.90, 0.35);
  }

  if (property === 'borderColor' && lightness < 0.68) {
    if (saturation < 0.2) return '#e5ddd2';
    return hueColor(red, green, blue, 0.76, 0.42);
  }

  if ((property === 'color' || property === 'tintColor') && lightness > 0.56) {
    // Light mode uses pale surfaces, so bring all light foreground colors down
    // to a readable shade while preserving their warm/gold/pink hue.
    return saturation < 0.12 ? '#29241f' : hueColor(red, green, blue, 0.34, 0.62);
  }

  return color;
}

export function themedStyle<T>(style: T, theme: AppTheme): T {
  if (theme === 'dark' || !style) return style;
  const flattened = StyleSheet.flatten(style as StyleProp<ViewStyle>) as Record<string, unknown> | undefined;
  if (!flattened) return style;

  const updated = { ...flattened };
  for (const property of ['backgroundColor', 'borderColor', 'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'borderRightColor', 'color', 'tintColor']) {
    if (property in updated) updated[property] = themedColor(updated[property], property === 'color' || property === 'tintColor' ? 'color' : property === 'backgroundColor' ? 'backgroundColor' : 'borderColor', theme);
  }

  return updated as T;
}

export function ThemeView(props: ViewProps) {
  const { theme } = useAppTheme();
  return <NativeView {...props} style={themedStyle(props.style, theme)} />;
}

export function ThemeImage(props: ImageProps) {
  const { theme } = useAppTheme();
  return <NativeImage {...props} style={themedStyle(props.style, theme)} />;
}

export function ThemeSafeAreaView(props: ViewProps) {
  const { theme } = useAppTheme();
  const edges: Edge[] = Platform.OS === 'android' ? ['bottom'] : ['top', 'right', 'bottom', 'left'];
  return <NativeSafeAreaView edges={edges} {...props} style={themedStyle(props.style, theme)} />;
}

export const ThemeScrollView = React.forwardRef<React.ComponentRef<typeof NativeScrollView>, ScrollViewProps>((props, ref) => {
  const { theme } = useAppTheme();
  return <NativeScrollView {...props} ref={ref} style={themedStyle(props.style, theme)} contentContainerStyle={themedStyle(props.contentContainerStyle, theme)} />;
});

export function ThemeTouchableOpacity(props: TouchableOpacityProps) {
  const { theme } = useAppTheme();
  return <NativeTouchableOpacity {...props} style={themedStyle(props.style, theme)} />;
}

export function ThemePressable(props: PressableProps) {
  const { theme } = useAppTheme();
  const pressableStyle = props.style;
  const style = typeof pressableStyle === 'function'
    ? (state: PressableStateCallbackType) => themedStyle(pressableStyle(state), theme)
    : themedStyle(pressableStyle, theme);
  return <NativePressable {...props} style={style} />;
}

export function ThemeKeyboardAvoidingView(props: KeyboardAvoidingViewProps) {
  const { theme } = useAppTheme();
  return <NativeKeyboardAvoidingView {...props} style={themedStyle(props.style, theme)} />;
}

export function ThemeSwitch(props: SwitchProps) {
  const { theme } = useAppTheme();
  return <NativeSwitch {...props} trackColor={props.trackColor ? { false: themedColor(props.trackColor.false, 'backgroundColor', theme) as string, true: themedColor(props.trackColor.true, 'backgroundColor', theme) as string } : undefined} thumbColor={themedColor(props.thumbColor, 'color', theme) as string | undefined} />;
}

export function ThemeModal(props: ModalProps) {
  return <NativeModal {...props} />;
}

export function ThemeLinearGradient(props: LinearGradientProps) {
  const { theme } = useAppTheme();
  const colors = props.colors.map(color => themedColor(color, 'backgroundColor', theme) as string) as unknown as LinearGradientProps['colors'];
  return <NativeLinearGradient {...props} colors={colors} style={themedStyle(props.style, theme)} />;
}

export function ThemeTextInput(props: TextInputProps) {
  const { theme } = useAppTheme();
  return <NativeTextInput {...props} placeholderTextColor={themedColor(props.placeholderTextColor, 'color', theme) as TextInputProps['placeholderTextColor']} style={themedStyle(props.style, theme)} />;
}

export function ThemeStatusBar() {
  const { theme } = useAppTheme();
  return <NativeStatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />;
}
