import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient as SvgGradient, RadialGradient, Ellipse, Path, Rect, Stop } from 'react-native-svg';
import { themedStyle, ThemeView as View, useAppTheme } from './theme';

type IconName = 'hearts' | 'back' | 'gear' | 'bell' | 'flame' | 'calendar' | 'gift' | 'shield' | 'chevron';
export function Icon({ name, size = 28, color = '#FFF2ED', glow = false }: { name: IconName; size?: number; color?: string; glow?: boolean }) {
  const { theme } = useAppTheme();
  const iconColor = (themedStyle({ color }, theme) as { color: string }).color;
  const drawing = name === 'hearts' ? <><Path d="M31 15C23 2 5 6 6 21c0 11 15 22 25 31 9-9 25-21 25-33C55 5 38 2 31 15Z"/><Path d="M58 24c-5-8-17-5-17 4 0 7 10 15 17 21 7-7 17-15 17-23 0-9-12-12-17-2Z"/></> : name === 'back' ? <Path d="m16 4-8 8 8 8"/> : name === 'chevron' ? <Path d="m9 5 7 7-7 7"/> : name === 'bell' ? <><Path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3ZM10 20a2 2 0 0 0 4 0M12 2v2"/></> : name === 'gear' ? <><Path d="m10 2-.8 2.5-2 .9-2.4-.8L2.8 8l1.6 2v3L2.8 15l2 3.4 2.4-.8 2 .9.8 2.5h4l.8-2.5 2-.9 2.4.8 2-3.4-1.6-2v-3l1.6-2-2-3.4-2.4.8-2-.9L14 2Z"/><Circle cx="12" cy="11.5" r="3.2"/></> : name === 'flame' ? <Path d="M13 2c1 6-5 7-3 12-3-1-4-3-4-5-4 5-5 12 3 13 10 2 13-7 9-13 0 3-2 5-3 5 2-5 0-9-2-12Z"/> : name === 'calendar' ? <><Rect x="3" y="5" width="18" height="17" rx="3"/><Path d="M7 2v6m10-6v6M3 11h18m-9 4c-3-4-6 0 0 4 6-4 3-8 0-4Z"/></> : name === 'gift' ? <><Rect x="3" y="10" width="18" height="4" rx="1"/><Path d="M5 14v8h14v-8M12 10v12m0-12C0 9 8-3 12 10Zm0 0c12-1 4-13 0 0Z"/></> : <><Path d="M12 2c-3 3-6 3-9 4v6c0 5 5 9 9 11 4-2 9-6 9-11V6c-3-1-6-1-9-4Z"/><Path d="m8 12 3 3 5-6"/></>;
  return <Svg width={size} height={name === 'hearts' ? size * .7 : size} viewBox={name === 'hearts' ? '0 0 82 58' : '0 0 24 24'} fill="none">
    {glow && <><G stroke={iconColor} strokeWidth="9" opacity=".07" strokeLinecap="round" strokeLinejoin="round">{drawing}</G><G stroke={iconColor} strokeWidth="5" opacity=".19" strokeLinecap="round" strokeLinejoin="round">{drawing}</G></>}
    <G stroke={iconColor} strokeWidth={name === 'hearts' ? 2.5 : 1.7} strokeLinecap="round" strokeLinejoin="round">{drawing}</G>
  </Svg>;
}

export function SatinBackdrop() {
  const { theme } = useAppTheme();
  if (theme === 'light') {
    return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#FFF7F5' }]}><Svg width="100%" height="100%" viewBox="0 0 360 560" preserveAspectRatio="none">
      <Defs>
        <SvgGradient id="lightBase" x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor="#FFF8F5"/><Stop offset={0.55} stopColor="#F9E9E8"/><Stop offset={1} stopColor="#F7F1EA"/></SvgGradient>
        <SvgGradient id="lightFold" x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor="#F4DADD"/><Stop offset={0.5} stopColor="#EBC8D0"/><Stop offset={1} stopColor="#FAE8E2"/></SvgGradient>
        <RadialGradient id="lightGlow" cx="50%" cy="40%" rx="55%" ry="45%"><Stop stopColor="#F5C9C8" stopOpacity=".54"/><Stop offset={1} stopColor="#F5C9C8" stopOpacity="0"/></RadialGradient>
      </Defs>
      <Rect width="360" height="560" fill="url(#lightBase)"/>
      <Path d="M-35 128c70 22 85 38 147 19 75-23 137-25 201 22s42 82-25 91c-91 13-197-36-323 6Z" fill="url(#lightFold)" opacity=".7"/>
      <Path d="M360 274c-67-29-99-11-151 20-67 40-112 39-174 8l-35 111c104-29 165 22 251-4s155-76 109-135Z" fill="url(#lightFold)" opacity=".55"/>
      <Ellipse cx="180" cy="170" rx="165" ry="145" fill="url(#lightGlow)"/>
    </Svg></View>;
  }

  return <View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg width="100%" height="100%" viewBox="0 0 360 560" preserveAspectRatio="none">
    <Defs>
      <SvgGradient id="base" x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor="#24121C"/><Stop offset={0.45} stopColor="#421C2D"/><Stop offset={0.8} stopColor="#180E16"/><Stop offset={1} stopColor="#100D12"/></SvgGradient>
      <SvgGradient id="fold" x1="0%" y1="0%" x2="20%" y2="100%"><Stop stopColor="#27101D"/><Stop offset={0.38} stopColor="#522238"/><Stop offset={0.49} stopColor="#853D58"/><Stop offset={0.55} stopColor="#5B2941"/><Stop offset={0.72} stopColor="#321627"/><Stop offset={1} stopColor="#1D101B"/></SvgGradient>
      <SvgGradient id="rightFold" x1="0%" y1="0%" x2="100%" y2="40%"><Stop stopColor="#24101E"/><Stop offset={0.5} stopColor="#63243C"/><Stop offset={0.63} stopColor="#8A3750"/><Stop offset={0.76} stopColor="#3A1222"/><Stop offset={1} stopColor="#23101B"/></SvgGradient>
      <SvgGradient id="fade" x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#100D12" stopOpacity="0"/><Stop offset={0.38} stopColor="#100D12" stopOpacity="0"/><Stop offset={0.8} stopColor="#100D12" stopOpacity=".94"/><Stop offset={1} stopColor="#100D12"/></SvgGradient>
      <RadialGradient id="warmGlow" cx="50%" cy="50%" rx="50%" ry="50%"><Stop stopColor="#EE8B9D" stopOpacity=".22"/><Stop offset={0.5} stopColor="#B65F80" stopOpacity=".09"/><Stop offset={1} stopColor="#B65F80" stopOpacity="0"/></RadialGradient>
    </Defs>
    <Rect width="360" height="560" fill="url(#base)"/>
    <Path d="M-40 118C25 140 18 153 97 159s159-49 228-14 84 90 35 137C282 321 43 271-30 294Z" fill="url(#fold)"/>
    <Path d="M-25 163c26 42 90 29 98 57S-8 230-25 255Z" fill="url(#fold)"/>
    <Path d="M360 75c-42 12-48 57-90 86-51 35-75 25-73 55s78 16 92 53l71 38Z" fill="url(#rightFold)" opacity=".75"/>
    <Ellipse cx="180" cy="177" rx="155" ry="130" fill="url(#warmGlow)"/>
    <Rect width="360" height="560" fill="url(#fade)"/>
  </Svg></View>;
}
