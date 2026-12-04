import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeKeyboardAvoidingView as KeyboardAvoidingView, ThemeScrollView as ScrollView, ThemeSwitch as Switch, ThemeTouchableOpacity as TouchableOpacity, ThemeView as View } from './theme';
import { AppText as Text, AppTextInput as TextInput } from './typography';
import PageHeader from './PageHeader';
import { getShoppingLists } from './api';

type CalendarEvent = { id: string; title: string; date: string; time: string; note: string; saved: boolean; shoppingListId?: string };
const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const timezone = 'Africa/Nairobi';
export function todayKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)?.value).join('-');
}
export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
function parseDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month-1, day, 12);
}
export function monthDays(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1, 12);
  const offset = (first.getDay()+6)%7;
  const count = Math.ceil((offset+new Date(month.getFullYear(), month.getMonth()+1, 0).getDate())/7)*7;
  return Array.from({length:count}, (_, index) => new Date(month.getFullYear(),month.getMonth(),index-offset+1,12));
}
function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && dateKey(parseDate(value)) === value;
}
function isEvent(value: unknown): value is CalendarEvent {
  const event = value as CalendarEvent | null;
  return !!event && typeof event.id === 'string' && typeof event.title === 'string' && typeof event.date === 'string' && validDate(event.date) && typeof event.time === 'string' && typeof event.note === 'string' && typeof event.saved === 'boolean';
}

export default function CalendarScreen({onBack,onOpenShopping,accountId,addRequest=0}:{onBack:()=>void;onOpenShopping:()=>void;accountId?:string;addRequest?:number}) {
  const today = todayKey();
  const [month,setMonth] = useState(()=>parseDate(today));
  const [selected,setSelected] = useState(today);
  const [dayFilter,setDayFilter] = useState(false);
  const [tab,setTab] = useState('Overview');
  const [events,setEvents] = useState<CalendarEvent[]>([]);
  const [shoppingEvents,setShoppingEvents] = useState<CalendarEvent[]>([]);
  const [ready,setReady] = useState(false);
  const [error,setError] = useState('');
  const [sheet,setSheet] = useState<'event'|'settings'|null>(null);
  const [detail,setDetail] = useState<CalendarEvent|null>(null);
  const [title,setTitle] = useState('');
  const [eventDate,setEventDate] = useState(selected);
  const [time,setTime] = useState('19:00');
  const [note,setNote] = useState('');
  const [formError,setFormError] = useState('');
  const [saving,setSaving] = useState(false);
  const [showMarkers,setShowMarkers] = useState(true);
  const previousRequest = useRef(0);
  const storageKey = `twodo.calendar.${accountId ?? 'guest'}`;

  useEffect(()=>{
    let active = true;
    AsyncStorage.getItem(storageKey).then(raw=>{
      if (!active) return;
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed) || !parsed.every(isEvent)) throw new Error('Invalid calendar data');
      setEvents(parsed);
      setReady(true);
    }).catch(()=>{if(active) setError('Could not load your calendar. Reopen this page to try again.');});
    return ()=>{active=false;};
  },[storageKey]);
  useEffect(()=>{
    if(!accountId)return;
    let active=true;
    getShoppingLists().then(lists=>{
      if(active)setShoppingEvents(lists.filter(list=>list.next_shopping_on).map(list=>({id:`shopping-${list.id}`,title:`Shopping · ${list.name}`,date:list.next_shopping_on!.slice(0,10),time:'09:00',note:'Shared shopping list',saved:false,shoppingListId:list.id})));
    }).catch(()=>{});
    return()=>{active=false};
  },[accountId]);

  const openAdd = () => { setTitle('');setEventDate(selected);setTime('19:00');setNote('');setFormError('');setDetail(null);setSheet('event'); };
  useEffect(()=>{
    if(addRequest>previousRequest.current){ previousRequest.current=addRequest;openAdd(); }
  },[addRequest]);

  const changeMonth = (delta:number) => {
    const next = new Date(month.getFullYear(),month.getMonth()+delta,1,12);
    setMonth(next);setSelected(dateKey(next));setDayFilter(false);
  };
  const persist = async (next:CalendarEvent[]) => {
    await AsyncStorage.setItem(storageKey,JSON.stringify(next));
    setEvents(next);
  };
  const saveEvent = async () => {
    if(!title.trim()) {setFormError('Enter an event name.');return;}
    if(!validDate(eventDate)){setFormError('Enter a valid date as YYYY-MM-DD.');return;}
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)){setFormError('Enter the time as HH:MM, for example 19:00.');return;}
    setSaving(true);setFormError('');
    const next = [...events,{id:`${Date.now()}-${Math.random().toString(36).slice(2)}`,title:title.trim(),date:eventDate,time,note:note.trim(),saved:false}];
    try {await persist(next);setMonth(parseDate(eventDate));setSelected(eventDate);setDayFilter(true);setSheet(null);setTab('Overview');}
    catch {setFormError('Could not save your event. Please try again.');}
    finally {setSaving(false);}
  };
  const toggleSaved = async (event:CalendarEvent) => {
    try {await persist(events.map(item=>item.id===event.id?{...item,saved:!item.saved}:item));setDetail({...event,saved:!event.saved});}
    catch {setError('Could not update your saved event. Please try again.');}
  };
  const removeEvent = async (event:CalendarEvent) => {
    setSaving(true);
    try {await persist(events.filter(item=>item.id!==event.id));setDetail(null);}
    catch {setError('Could not remove your event. Please try again.');}
    finally {setSaving(false);}
  };
  const ordered = [...events,...shoppingEvents].sort((a,b)=>`${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  const visible = tab==='Saved' ? ordered.filter(event=>event.saved) : tab==='Plans' ? ordered.filter(event=>event.date>=today) : ordered.filter(event=>dayFilter ? event.date===selected : event.date>=today && event.date.slice(0,7)===dateKey(month).slice(0,7));
  const days = monthDays(month);
  const selectedLabel = parseDate(selected).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
  const close = () => {if(!saving){setSheet(null);setDetail(null);}};

  return <View style={c.screen}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={c.content}>
      <PageHeader title="Calendar" onBack={onBack} backLabel="Back to home" action={{label:'Calendar settings',icon:'settings',onPress:()=>setSheet('settings')}}/>
      <View accessibilityRole="tablist" style={c.tabs}>{['Overview','Plans','Saved'].map(item=><TouchableOpacity key={item} accessibilityRole="tab" accessibilityState={{selected:tab===item}} style={[c.tab,tab===item&&c.activeTab]} onPress={()=>setTab(item)}><Text style={[c.tabText,tab===item&&c.activeTabText]}>{item}</Text></TouchableOpacity>)}</View>
      {tab==='Overview'&&<>
        <View style={c.monthBar}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Previous month" style={c.monthArrow} onPress={()=>changeMonth(-1)}><Text style={c.arrow}>‹</Text></TouchableOpacity>
          <Text style={c.monthTitle}>{month.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Next month" style={c.monthArrow} onPress={()=>changeMonth(1)}><Text style={c.arrow}>›</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={c.todayButton} onPress={()=>{const now=todayKey();setMonth(parseDate(now));setSelected(now);setDayFilter(false);}}><Text style={c.todayText}>Today</Text></TouchableOpacity>
        </View>
        <View style={c.calendar}>
          <View style={c.week}>{weekdays.map(day=><View style={c.cell} key={day}><Text style={c.weekday}>{day}</Text></View>)}</View>
          {Array.from({length:days.length/7},(_,week)=><View key={week} style={c.week}>{days.slice(week*7,week*7+7).map(day=>{
            const key=dateKey(day);const active=key===selected;const current=day.getMonth()===month.getMonth();
            return <TouchableOpacity key={key} accessibilityRole="button" accessibilityLabel={day.toLocaleDateString('en-GB',{weekday:'long',year:'numeric',month:'long',day:'numeric'})} accessibilityState={{selected:active}} style={c.dayCell} onPress={()=>{setSelected(key);setDayFilter(true);if(!current)setMonth(day);}}><View style={[c.dayCircle,key===today&&!active&&c.todayCircle,active&&c.selectedCircle]}><Text style={[c.dayText,!current&&c.outsideDay,active&&c.selectedText]}>{day.getDate()}</Text></View>{showMarkers&&ordered.some(event=>event.date===key)&&<View style={c.dot}/>}</TouchableOpacity>;
          })}</View>)}
        </View>
      </>}
      <Text style={c.sectionTitle}>{tab==='Saved'?'Saved events':tab==='Plans'||!dayFilter?'Coming up':`Plans · ${selectedLabel}`}</Text>
      {error?<Text accessibilityRole="alert" style={c.error}>{error}</Text>:null}
      {!ready&&!error?<Text style={c.muted}>Loading your calendar…</Text>:null}
      {ready&&visible.length===0?<View style={c.empty}><Text style={c.emptyTitle}>{tab==='Saved'?'No saved events yet':tab==='Plans'?'Your next plan starts here':'A little room for something together'}</Text><Text style={c.muted}>{tab==='Saved'?'Open an event and save it to find it here.':tab==='Plans'?'Add a date night, a reminder, or a shared plan.':dayFilter?'No events for this day. Tap Add event to make a plan.':'No upcoming events this month. Add your first plan.'}</Text></View>:null}
      {visible.map(event=><TouchableOpacity key={event.id} accessibilityRole="button" accessibilityLabel={`${event.title}, ${event.date} at ${event.time}`} style={c.eventCard} onPress={()=>{setDetail(event);setSheet(null);}}><Text style={c.eventGlyph}>✧</Text><View style={c.eventDivider}/><View style={c.eventCopy}><Text style={c.eventTitle}>{event.title}</Text><Text style={c.eventMeta}>{parseDate(event.date).toLocaleDateString('en-GB',{weekday:'short',month:'short',day:'numeric'})} · {event.time}</Text></View><Text style={c.eventChevron}>›</Text></TouchableOpacity>)}
      <TouchableOpacity accessibilityRole="button" style={[c.addButton,!ready&&c.disabled]} disabled={!ready} onPress={openAdd}><Text style={c.addText}>＋  Add event</Text></TouchableOpacity>
      <Text style={c.localNote}>Saved on this device · Nairobi time</Text>
    </ScrollView>
    <Modal visible={sheet!==null||detail!==null} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView style={c.modal} behavior={Platform.OS==='ios'?'padding':undefined}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close calendar dialog" style={c.scrim} onPress={close}/>
        <View style={c.sheet}><View style={c.handle}/><View style={c.sheetHeader}><Text style={c.sheetTitle}>{detail?'Event details':sheet==='settings'?'Calendar settings':'Add event'}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" style={c.headerButton} onPress={close}><Text style={c.close}>×</Text></TouchableOpacity></View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {detail?<><Text style={c.detailTitle}>{detail.title}</Text><Text style={c.eventMeta}>{parseDate(detail.date).toLocaleDateString('en-GB',{weekday:'long',month:'long',day:'numeric',year:'numeric'})} · {detail.time}</Text>{detail.note?<Text style={c.detailNote}>{detail.note}</Text>:null}{detail.shoppingListId?<TouchableOpacity accessibilityRole="button" style={c.addButton} onPress={()=>{setDetail(null);onOpenShopping();}}><Text style={c.addText}>Open Shopping Planner</Text></TouchableOpacity>:<><TouchableOpacity accessibilityRole="button" style={c.addButton} onPress={()=>toggleSaved(detail)}><Text style={c.addText}>{detail.saved?'Remove from Saved':'☆  Save event'}</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" disabled={saving} style={c.addButton} onPress={()=>removeEvent(detail)}><Text style={c.deleteText}>{saving?'Removing…':'Delete event'}</Text></TouchableOpacity></>}</>:sheet==='settings'?<><View style={c.settingRow}><Text style={c.eventTitle}>Show event markers</Text><Switch accessibilityLabel="Show event markers" value={showMarkers} onValueChange={setShowMarkers} trackColor={{false:'#56444A',true:'#D6AF61'}} thumbColor="#FFF1CF"/></View><Text style={c.detailNote}>Week starts on Monday{ '\n' }Time zone: Africa/Nairobi{ '\n' }Events are saved on this device.</Text></>:<>
              <Text style={c.label}>Event name</Text><TextInput accessibilityLabel="Event name" maxLength={100} style={c.input} placeholder="Date night" placeholderTextColor="#96878B" value={title} onChangeText={setTitle}/>
              <View style={c.fields}><View style={c.field}><Text style={c.label}>Date · YYYY-MM-DD</Text><TextInput accessibilityLabel="Event date" style={c.input} placeholder="2026-12-05" placeholderTextColor="#96878B" value={eventDate} onChangeText={setEventDate} autoCapitalize="none" maxLength={10}/></View><View style={c.field}><Text style={c.label}>Time · HH:MM</Text><TextInput accessibilityLabel="Event time" style={c.input} placeholder="19:00" placeholderTextColor="#96878B" value={time} onChangeText={setTime} maxLength={5}/></View></View>
              <Text style={c.label}>Note · optional</Text><TextInput accessibilityLabel="Event note" style={[c.input,c.noteInput]} placeholder="A little detail for your plan" placeholderTextColor="#96878B" value={note} onChangeText={setNote} multiline maxLength={500}/>
              {formError?<Text accessibilityRole="alert" style={c.error}>{formError}</Text>:null}<TouchableOpacity accessibilityRole="button" style={[c.saveButton,(!ready||saving)&&c.disabled]} disabled={!ready||saving} onPress={saveEvent}><Text style={c.saveText}>{saving?'Saving…':'Save event'}</Text></TouchableOpacity><Text style={c.localNote}>Saved on this device · Nairobi time</Text>
            </>}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  </View>;
}

const c=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#100D0F'},content:{paddingHorizontal:19,paddingTop:7,paddingBottom:24},
  header:{height:57,flexDirection:'row',alignItems:'center'},headerButton:{width:40,height:44,alignItems:'center',justifyContent:'center'},backButton:{width:39,height:39,borderRadius:20,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#73513D',backgroundColor:'#2E211E'},title:{flex:1,marginLeft:12,color:'#FFF2E6',fontSize:21,fontWeight:'800'},back:{color:'#FFF7E9',fontSize:38,lineHeight:42},settingsButton:{width:37,height:37,borderRadius:19,alignItems:'center',justifyContent:'center',backgroundColor:'#F3C675',borderWidth:1,borderColor:'#FFE5A8'},settings:{color:'#332012',fontSize:19},
  tabs:{height:42,backgroundColor:'#302027',borderRadius:24,padding:4,flexDirection:'row',marginTop:4},tab:{flex:1,alignItems:'center',justifyContent:'center',borderRadius:21},activeTab:{backgroundColor:'#F5CD77'},tabText:{color:'#DED1D3',fontSize:14,fontWeight:'600'},activeTabText:{color:'#241912',fontWeight:'800'},
  monthBar:{flexDirection:'row',alignItems:'center',marginTop:19,marginBottom:15,gap:3},monthArrow:{width:32,height:42,alignItems:'center',justifyContent:'center'},arrow:{fontSize:33,color:'#F8EFE2',lineHeight:38},monthTitle:{flex:1,color:'#FFF6E7',fontSize:18,fontWeight:'800',textAlign:'center'},todayButton:{borderWidth:1,borderColor:'#ECC76F',borderRadius:18,paddingHorizontal:13,paddingVertical:5,marginLeft:8},todayText:{color:'#F4CC78',fontSize:13,fontWeight:'800'},
  calendar:{backgroundColor:'#2B1F25',borderRadius:22,paddingHorizontal:8,paddingTop:12,paddingBottom:10},week:{flexDirection:'row'},cell:{width:'14.285714%',alignItems:'center',justifyContent:'center',height:27},weekday:{fontSize:10,color:'#BCB0B4',fontWeight:'700'},dayCell:{width:'14.285714%',height:43,alignItems:'center',justifyContent:'center'},dayCircle:{width:31,height:31,borderRadius:16,alignItems:'center',justifyContent:'center'},selectedCircle:{backgroundColor:'#F5CD77'},todayCircle:{borderWidth:1,borderColor:'#F5CD77'},dayText:{fontSize:15,color:'#FFF5E9',fontWeight:'600'},outsideDay:{color:'#796D73'},selectedText:{color:'#241912',fontWeight:'800'},dot:{position:'absolute',bottom:1,width:4,height:4,borderRadius:2,backgroundColor:'#57D4EF'},
  sectionTitle:{fontSize:19,fontWeight:'800',color:'#F3C96F',marginTop:20,marginBottom:13},eventCard:{minHeight:70,borderRadius:18,borderWidth:1,borderColor:'#594049',backgroundColor:'#2B1E25',flexDirection:'row',alignItems:'center',paddingHorizontal:15,paddingVertical:12,marginBottom:10,gap:12},eventGlyph:{color:'#63D9F0',fontSize:29},eventDivider:{width:1,height:35,backgroundColor:'#51323F'},eventCopy:{flex:1},eventTitle:{fontSize:15,fontWeight:'800',color:'#FFF5E9'},eventMeta:{fontSize:12,color:'#C2B2B7',marginTop:4,lineHeight:19},eventChevron:{fontSize:28,color:'#FFF5E9'},
  deleteText:{fontSize:14,color:'#F0A5B0',fontWeight:'700'},
  empty:{backgroundColor:'#21191E',borderRadius:18,padding:17,gap:6},emptyTitle:{color:'#EEE0D3',fontSize:14,fontWeight:'700'},muted:{color:'#B8A7AE',fontSize:12,lineHeight:19},addButton:{minHeight:45,borderRadius:25,borderWidth:1.3,borderColor:'#EDCA77',alignItems:'center',justifyContent:'center',marginTop:14,paddingHorizontal:12},addText:{fontSize:16,fontWeight:'800',color:'#F3CE7C'},localNote:{textAlign:'center',fontSize:10,color:'#95848C',marginTop:12},disabled:{opacity:0.45},error:{fontSize:12,color:'#F4A4AA',lineHeight:18,marginVertical:8},
  modal:{flex:1,justifyContent:'flex-end'},scrim:{...StyleSheet.absoluteFill,backgroundColor:'#0009'},sheet:{backgroundColor:'#21181E',borderTopLeftRadius:26,borderTopRightRadius:26,borderWidth:1,borderColor:'#5C414A',padding:20,paddingBottom:28,maxHeight:'88%'},handle:{width:38,height:4,borderRadius:2,backgroundColor:'#725562',alignSelf:'center',marginBottom:8},sheetHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10},sheetTitle:{color:'#FFF2E0',fontSize:20,fontWeight:'800'},close:{color:'#DDC9CC',fontSize:27},label:{color:'#D9C6CC',fontSize:12,fontWeight:'600',marginBottom:7,marginTop:12},input:{height:46,backgroundColor:'#151015',borderWidth:1,borderColor:'#503642',borderRadius:12,paddingHorizontal:12,color:'#FFF2E0'},fields:{flexDirection:'row',gap:12},field:{flex:1},noteInput:{height:76,textAlignVertical:'top',paddingTop:12},saveButton:{height:46,borderRadius:24,backgroundColor:'#F2CA77',alignItems:'center',justifyContent:'center',marginTop:20},saveText:{color:'#2E2114',fontSize:15,fontWeight:'800'},detailTitle:{color:'#FFF3E3',fontSize:22,fontWeight:'800',marginBottom:8},detailNote:{color:'#C6B4BC',fontSize:14,lineHeight:24,marginTop:15},settingRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:12},
});
