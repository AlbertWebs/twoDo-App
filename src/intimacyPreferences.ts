import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type IntimacyPreferences = {
  explicit: boolean;
  safeWord: string;
  mood: 'gentle' | 'playful' | 'adventurous';
  paused: boolean;
  discreet: boolean;
  reminders: boolean;
  checkIn: boolean;
  boundaries: string;
};
export const defaultPreferences: IntimacyPreferences = {
  explicit: true, safeWord: 'Pause', mood: 'gentle', paused: false,
  discreet: true, reminders: true, checkIn: true, boundaries: '',
};
function decode(raw: string | null): IntimacyPreferences {
  if (!raw) return {...defaultPreferences};
  const value = JSON.parse(raw);
  const next = {...defaultPreferences};
  for (const key of ['explicit','paused','discreet','reminders','checkIn'] as const) {
    if (typeof value?.[key] === 'boolean') next[key] = value[key];
  }
  if (typeof value?.safeWord === 'string' && value.safeWord.trim()) next.safeWord = value.safeWord.trim().slice(0,40);
  if (typeof value?.boundaries === 'string') next.boundaries = value.boundaries.slice(0,600);
  if (['gentle','playful','adventurous'].includes(value?.mood)) next.mood = value.mood;
  return next;
}
export function useIntimacyPreferences(ownerId?: string) {
  const key = `twodo.intimacy.preferences:${ownerId ?? 'guest'}`;
  const [preferences,setPreferences] = useState({...defaultPreferences});
  const [ready,setReady] = useState(false);
  const [error,setError] = useState('');
  const currentKey = useRef(key); currentKey.current = key;
  useEffect(()=>{
    let active = true; setReady(false); setError('');
    (async()=>{
      let raw = await AsyncStorage.getItem(key);
      // Only migrate the old unscoped preference record into the guest profile.
      if (!raw && !ownerId) raw = await AsyncStorage.getItem('twodo.intimacy.preferences');
      if (active) { setPreferences(decode(raw)); setReady(true); }
    })().catch(()=>{ if(active) {setError('Could not load your settings. Reopen this page to try again.');setReady(false);} });
    return ()=>{active=false;};
  },[key,ownerId]);
  const save = async (next: IntimacyPreferences) => {
    try {
      await AsyncStorage.setItem(key,JSON.stringify(next));
      if(currentKey.current===key) {setPreferences(next);setError('');}
      return true;
    } catch {if(currentKey.current===key)setError('Could not save your settings. Please try again.');return false;}
  };
  return {preferences,ready,error,save};
}
