import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { themedStyle, ThemePressable, ThemeView, useAppTheme } from './theme';
import { AppText } from './typography';

type HeaderAction = {
  label: string;
  icon: 'plus' | 'settings';
  onPress: () => void;
};

type Props = {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  action?: HeaderAction;
};

export default function PageHeader({ title, onBack, backLabel = 'Go back', action }: Props) {
  const { theme } = useAppTheme();
  const backColor = (themedStyle({ color: '#F9EFE7' }, theme) as { color: string }).color;

  return <ThemeView style={styles.header}>
    {onBack ? <ThemePressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} style={styles.backButton}>
      <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={backColor} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><Path d="M15 4 7 12l8 8"/></Svg>
    </ThemePressable> : <ThemeView style={styles.spacer}/>}
    <AppText numberOfLines={1} style={styles.title}>{title}</AppText>
    {action ? <ThemePressable accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress} style={styles.actionButton}>
      {action.icon === 'plus'
        ? <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#332012" strokeWidth={2} strokeLinecap="round"><Path d="M12 4v16M4 12h16"/></Svg>
        : <AppText style={styles.actionGlyph}>⚙</AppText>}
    </ThemePressable> : <ThemeView style={styles.spacer}/>}
  </ThemeView>;
}

const styles = StyleSheet.create({
  header: { height: 57, flexDirection: 'row', alignItems: 'center' },
  backButton: { width: 39, height: 39, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#73513D', backgroundColor: '#2E211E' },
  spacer: { width: 39, height: 39 },
  title: { flex: 1, marginLeft: 12, color: '#FFF2E6', fontSize: 21, fontWeight: '800' },
  actionButton: { width: 37, height: 37, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3C675', borderWidth: 1, borderColor: '#FFE5A8' },
  actionGlyph: { color: '#332012', fontSize: 19, lineHeight: 23 },
});
