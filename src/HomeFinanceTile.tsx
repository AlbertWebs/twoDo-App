import React from 'react';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

type Kind = 'Investments' | 'Assets' | 'Trusts';

export default function HomeFinanceTile({kind}: {kind: Kind}) {
  const palette = kind === 'Investments'
    ? {dark:'#05221C',mid:'#086848',light:'#53FF9C',edge:'#E4FFEA',metal:'#0CCA72'}
    : kind === 'Assets'
    ? {dark:'#071A35',mid:'#0B5594',light:'#50DAFF',edge:'#E4FAFF',metal:'#0786DE'}
    : {dark:'#1D0A2B',mid:'#6D1894',light:'#E277FF',edge:'#FFE5FF',metal:'#A941D4'};
  const id = kind.toLowerCase();
  const growth = 'M54 177L104 141L154 150L224 62';
  const roof = 'M48 142L150 57L252 142';
  const shield = 'M150 47C176 68 207 77 237 85V154C237 194 201 226 150 251C99 226 63 194 63 154V85C93 77 124 68 150 47Z';
  const heart = 'M150 128C134 101 97 111 97 140C97 163 125 183 150 204C175 183 203 163 203 140C203 111 166 101 150 128Z';
  return <Svg width="100%" height="100%" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">
    <Defs>
      <RadialGradient id={`${id}-bg`} cx="50%" cy="36%" rx="76%" ry="75%"><Stop stopColor={palette.mid}/><Stop offset={0.55} stopColor={palette.dark}/><Stop offset={1} stopColor="#080B10"/></RadialGradient>
      <RadialGradient id={`${id}-halo`} cx="50%" cy="50%" rx="50%" ry="50%"><Stop stopColor={palette.light} stopOpacity=".54"/><Stop offset={0.58} stopColor={palette.light} stopOpacity=".14"/><Stop offset={1} stopColor={palette.light} stopOpacity="0"/></RadialGradient>
      <LinearGradient id={`${id}-metal`} x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor={palette.edge}/><Stop offset={0.28} stopColor={palette.light}/><Stop offset={0.53} stopColor={palette.metal}/><Stop offset={0.78} stopColor={palette.light}/><Stop offset={1} stopColor={palette.edge}/></LinearGradient>
      <LinearGradient id={`${id}-glass`} x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor={palette.edge} stopOpacity=".88"/><Stop offset={0.24} stopColor={palette.light} stopOpacity=".72"/><Stop offset={0.57} stopColor={palette.metal} stopOpacity=".45"/><Stop offset={1} stopColor={palette.dark} stopOpacity=".85"/></LinearGradient>
      <LinearGradient id={`${id}-label`} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor={palette.dark} stopOpacity="0"/><Stop offset={0.48} stopColor={palette.dark} stopOpacity=".7"/><Stop offset={1} stopColor="#080B10" stopOpacity=".94"/></LinearGradient>
    </Defs>
    <Rect width="300" height="300" fill={`url(#${id}-bg)`}/>
    <Ellipse cx="150" cy="132" rx="143" ry="139" fill={`url(#${id}-halo)`}/>
    <G transform="translate(30 -8) scale(0.8)">
    <Path d="M25 243Q150 265 275 243" fill="none" stroke={palette.light} strokeWidth="2" opacity=".16"/>
    {kind === 'Investments' && <G>
      <Path d="M55 211H245" stroke={palette.light} strokeWidth="22" strokeLinecap="round" opacity=".12"/>
      <Path d="M55 211H245" stroke={palette.edge} strokeWidth="7" strokeLinecap="round" opacity=".85"/>
      {[{x:67,y:165,h:46},{x:112,y:137,h:74},{x:157,y:111,h:100},{x:202,y:82,h:129}].map(({x,y,h})=><G key={x}>
        <Rect x={x-4} y={y-4} width="40" height={h+8} rx="12" fill={palette.light} opacity=".12"/>
        <Rect x={x} y={y} width="32" height={h} rx="9" fill={`url(#${id}-glass)`} stroke={palette.edge} strokeWidth="3"/>
        <Path d={`M${x+5} ${y+9}h22`} stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity=".85"/>
        <Path d={`M${x+7} ${y+15}v${h-26}`} stroke={palette.edge} strokeWidth="2" strokeLinecap="round" opacity=".48"/>
      </G>)}
      <Path d={growth} fill="none" stroke={palette.light} strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" opacity=".12"/>
      <Path d={growth} fill="none" stroke={`url(#${id}-metal)`} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"/>
      <Path d={growth} fill="none" stroke={palette.edge} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity=".9"/>
      <Path d="M194 68L225 61L220 92" fill="none" stroke={palette.light} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" opacity=".17"/>
      <Path d="M194 68L225 61L220 92" fill="none" stroke={palette.edge} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"/>
    </G>}
    {kind === 'Assets' && <G>
      <Path d={roof} fill="none" stroke={palette.light} strokeWidth="31" strokeLinejoin="round" opacity=".13"/>
      <Path d="M75 137V216Q75 225 84 225H216Q225 225 225 216V137L150 76Z" fill={`url(#${id}-glass)`} stroke={palette.light} strokeWidth="18" strokeLinejoin="round" opacity=".18"/>
      <Path d="M75 137V216Q75 225 84 225H216Q225 225 225 216V137L150 76Z" fill={`url(#${id}-glass)`} stroke={`url(#${id}-metal)`} strokeWidth="7" strokeLinejoin="round"/>
      <Path d={roof} fill="none" stroke={`url(#${id}-metal)`} strokeWidth="16" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d={roof} fill="none" stroke={palette.edge} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"/>
      <Rect x="128" y="150" width="44" height="75" rx="7" fill={palette.dark} stroke={palette.edge} strokeWidth="5"/>
      <Rect x="88" y="149" width="31" height="32" rx="5" fill={palette.dark} stroke={palette.edge} strokeWidth="5"/>
      <Rect x="181" y="149" width="31" height="32" rx="5" fill={palette.dark} stroke={palette.edge} strokeWidth="5"/>
      <Path d="M87 119L150 67L213 119" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity=".8"/>
      <Path d="M143 190H151" stroke={palette.edge} strokeWidth="4" strokeLinecap="round"/>
    </G>}
    {kind === 'Trusts' && <G>
      <Path d={shield} fill="none" stroke={palette.light} strokeWidth="29" opacity=".13" strokeLinejoin="round"/>
      <Path d={shield} fill={`url(#${id}-glass)`} stroke={`url(#${id}-metal)`} strokeWidth="13" strokeLinejoin="round"/>
      <Path d={shield} fill="none" stroke={palette.edge} strokeWidth="3" strokeLinejoin="round" opacity=".8"/>
      <Path d="M150 67C174 87 194 92 216 98V153C216 181 189 206 150 226C111 206 84 181 84 153V98C106 92 126 87 150 67Z" fill="none" stroke={palette.edge} strokeWidth="2" opacity=".65"/>
      <Path d={heart} fill="none" stroke={palette.light} strokeWidth="25" opacity=".16"/>
      <Path d={heart} fill={`url(#${id}-glass)`} stroke={`url(#${id}-metal)`} strokeWidth="10" strokeLinejoin="round"/>
      <Path d={heart} fill="none" stroke={palette.edge} strokeWidth="3" strokeLinejoin="round"/>
      <Path d="M120 143L144 166L183 124" fill="none" stroke={palette.light} strokeWidth="17" opacity=".2" strokeLinecap="round" strokeLinejoin="round"/>
      <Path d="M120 143L144 166L183 124" fill="none" stroke={palette.edge} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
    </G>}
    <Ellipse cx="150" cy="228" rx="93" ry="9" fill={palette.light} opacity=".07"/>
    </G>
    <Rect x="0" y="216" width="300" height="84" fill={`url(#${id}-label)`}/>
  </Svg>;
}
