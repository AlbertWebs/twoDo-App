import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Platform, StatusBar, StyleSheet, Text as NativeText, View as NativeView, useWindowDimensions } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LinearGradient as NativeLinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { ThemeImage as Image, ThemeLinearGradient as LinearGradient, ThemeProvider, ThemeSafeAreaView as SafeAreaView, ThemeScrollView as ScrollView, ThemeStatusBar, ThemeSwitch as Switch, ThemeTouchableOpacity as TouchableOpacity, ThemeView as View, useAppTheme } from './src/theme';
import CalendarScreen from './src/CalendarScreen';
import HomeFinanceTile from './src/HomeFinanceTile';
import SexPlannerScreen from './src/SexPlannerScreen';
import TaskScreen, { type SharedTask } from './src/TaskScreen';
import ShoppingPlannerScreen from './src/ShoppingPlannerScreen';
import MealPlannerScreen from './src/MealPlannerScreen';
import DebtTrackerScreen from './src/DebtTrackerScreen';
import RequestsScreen from './src/RequestsScreen';
import SpiritualScreen from './src/SpiritualScreen';
import PageHeader from './src/PageHeader';
import * as Notifications from 'expo-notifications';
import { clearShoppingReminders, syncShoppingReminders } from './src/shoppingReminders';
import { AppText as Text, AppTextInput as TextInput } from './src/typography';
import { Nunito_200ExtraLight, Nunito_300Light, Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black, Nunito_400Regular_Italic } from '@expo-google-fonts/nunito';
import { ApiError, ApiProfile, ApiTask, ApiUser, createTask, getAccount, getShoppingLists, getShoppingSummary, getTasks, restoreToken, setTaskCompleted, signIn, signOut, signUp, uploadProfilePhoto } from './src/api';

type Task = SharedTask;
const modules = [
  { name: 'Tasks', label: 'Tasks', icon: '☷', art: require('./assets/sharp-icons/tasks.png'), color: '#E8A36E' }, { name: 'Calendar', label: 'Calendar', icon: '▦', art: require('./assets/sharp-icons/calendar.png'), color: '#68BDE8' }, { name: 'Budget', label: 'Budget', icon: '◉', art: require('./assets/sharp-icons/budget.png'), color: '#F4C45E' },
  { name: 'Debt Tracker', label: 'Debt Tracker', icon: '◉', art: require('./assets/sharp-icons/debt.png'), color: '#55C9A4' }, { name: 'Spiritual', label: 'Spiritual', icon: '✧', art: require('./assets/sharp-icons/spiritual.png'), color: '#B99AE8' }, { name: 'Meal Planner', label: 'Meal Planner', icon: '♨', art: require('./assets/sharp-icons/meals.png'), color: '#F19150' },
  { name: 'Wellness', label: 'Wellness & Health', icon: '♡', art: require('./assets/sharp-icons/wellness.png'), color: '#75D3A7' }, { name: 'Travel', label: 'Travel Planner', icon: '➤', art: require('./assets/sharp-icons/travel.png'), color: '#65BCEB' }, { name: 'Intimacy', label: 'Sex Planner', icon: '♡', art: require('./assets/sharp-icons/intimacy.png'), color: '#EC659A' },
  { name: 'Investments', label: 'Investments', icon: '↗', art: undefined, color: '#6CC7A2' }, { name: 'Assets', label: 'Assets', icon: '⌂', art: undefined, color: '#78B9D1' }, { name: 'Trusts', label: 'Trusts', icon: '♧', art: undefined, color: '#C19BDD' },
];
const bottomNav = [
  { label: 'Home', icon: require('./assets/navigation/home.png') },
  { label: 'Goals' },
  { label: 'Add' },
  { label: 'Requests', icon: require('./assets/navigation/messages.png') },
  { label: 'Profile', icon: require('./assets/navigation/profile.png') },
];
const initialTasks: Task[] = [
  { title: 'Plan meals for the week', done: true, due: 'Today' },
  { title: 'Make debt payment', done: false, due: 'Tomorrow' },
  { title: 'Gym together', done: false, due: 'Fri' },
];

export default function App() {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const tileSize = ((screenWidth - 36 - 20) / 3) * 0.92;
  const homePagesRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const [fontsLoaded] = useFonts({ Nunito_200ExtraLight, Nunito_300Light, Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black, Nunito_400Regular_Italic });
  const [tab, setTab] = useState('Home');
  const [profileTarget, setProfileTarget] = useState<'self'|'partner'>('self');
  const [section, setSection] = useState('');
  const [tasks, setTasks] = useState(initialTasks);
  const [newTask, setNewTask] = useState('');
  const [showComposer, setShowComposer] = useState(false);
  const [showTaskComposer, setShowTaskComposer] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'none'|'daily'|'custom'>('none');
  const [repeatDays, setRepeatDays] = useState<number[]>([]);
  const [calendarAddRequest, setCalendarAddRequest] = useState(0);
  const [mealAddRequest, setMealAddRequest] = useState(0);
  const [homePage,setHomePage] = useState(0);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [account, setAccount] = useState<ApiUser | null>(null);
  const [apiMessage, setApiMessage] = useState('');
  const [booting, setBooting] = useState(true);
  const done = useMemo(() => tasks.filter(t => t.done).length, [tasks]);
  const progress = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const selected = modules.find(m => m.name === section);
  useEffect(() => {
    let mounted = true;
    restoreToken().then(async token => {
      if (!mounted) return;
      setSessionToken(token);
      if (token) {
        try { const [user, remoteTasks] = await Promise.all([getAccount(), getTasks()]); setAccount(user); setTasks(remoteTasks.map(fromApiTask)); }
        catch (error) { setApiMessage(error instanceof ApiError ? error.message : 'Could not refresh shared tasks.'); }
      }
    }).catch(() => setApiMessage('Secure sign-in storage is unavailable.')).finally(() => { if (mounted) setBooting(false); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    if (!sessionToken) return;
    let mounted = true;
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') getAccount().then(user => { if (mounted) setAccount(user); }).catch(() => {});
    });
    return () => { mounted = false; subscription.remove(); };
  }, [sessionToken]);
  useEffect(() => {
    if (!account?.id) return;
    getShoppingLists().then(lists => syncShoppingReminders(lists, account.id)).catch(() => {});
  }, [account?.id]);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const openShopping = (response: Notifications.NotificationResponse | null) => {
      const kind=response?.notification.request.content.data?.kind;
      if (kind === 'shopping') { setTab('Home'); setSection('Shopping'); }
      if (kind === 'debt_approval') { setTab('Requests'); setSection(''); }
    };
    const subscription = Notifications.addNotificationResponseReceivedListener(openShopping);
    Notifications.getLastNotificationResponseAsync().then(openShopping).catch(() => {});
    return () => subscription.remove();
  }, []);
  const openProfile = (target: 'self'|'partner') => { setProfileTarget(target); setTab('Profile'); setSection(''); };
  const handleAuth = async (mode: 'login'|'register', name: string, email: string, password: string) => {
    const result = mode === 'login' ? await signIn(email, password) : await signUp(name, email, password);
    setSessionToken(result.token); setAccount(result.user); setApiMessage('');
    try { setTasks((await getTasks()).map(fromApiTask)); }
    catch (error) { setApiMessage(error instanceof ApiError ? error.message : 'Signed in, but tasks could not be refreshed.'); }
  };
  const handleSignOut = async () => {
    try { await signOut(); } finally { if (account?.id) await clearShoppingReminders(account.id).catch(() => {}); setSessionToken(null); setAccount(null); setTasks(initialTasks); setApiMessage(''); }
  };
  const addTask = async () => {
    if (!newTask.trim()) return;
    const title = newTask.trim();
    if (sessionToken) {
      try { const task = await createTask(title, repeatMode==='daily'?[1,2,3,4,5,6,7]:repeatMode==='custom'?repeatDays:[]); setTasks(current => [...current, fromApiTask(task)]); }
      catch (error) { Alert.alert('Could not save task', error instanceof ApiError ? error.message : 'Check your connection and try again.'); return; }
    } else {
      setTasks(current => [...current, { title, done: false, due: 'Today',repeatDays:repeatMode==='daily'?[1,2,3,4,5,6,7]:repeatMode==='custom'?repeatDays:[] }]);
    }
    setNewTask(''); setRepeatMode('none');setRepeatDays([]);setShowComposer(false); setShowTaskComposer(false); setSection('Tasks');
  };
  const toggleTask = async (index: number) => {
    const task = tasks[index];
    const nextDone = !task.done;
    setTasks(current => current.map((item, i) => i === index ? { ...item, done: nextDone } : item));
    if (sessionToken && task.id) {
      try { await setTaskCompleted(task.id, nextDone); }
      catch (error) { setTasks(current => current.map(item => item.id === task.id ? { ...item, done: !nextDone } : item)); Alert.alert('Could not update task', error instanceof ApiError ? error.message : 'Check your connection and try again.'); }
    }
  };
  const submitAuth = async (mode: 'login'|'register', name: string, email: string, password: string) => {
    try { await handleAuth(mode, name, email, password); }
    catch (error) { throw new Error(error instanceof ApiError ? error.message : 'TwoDo could not reach the API.'); }
  };
  const openModule = (name: string) => { setTab('Home'); setSection(name); };

  if (!fontsLoaded) return null;
  return <SafeAreaProvider><ThemeProvider><SafeAreaView style={[s.safe,tab==='Profile'&&!!account&&accountStyles.profileSafe]}><ThemeStatusBar />
    {booting ? <View style={accountStyles.loading}><Text style={s.sub}>Bringing your shared space into sync…</Text></View> : tab === 'Home' && !section ? <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={[s.hero,{minHeight:screenHeight < 780 ? 210 : 232}]}>
        <Image source={require('./assets/romantic-sunset-hero.png')} style={[s.heroPhoto,{position:'absolute',top:0,left:0,width:'100%',height:'100%'}]} resizeMode="cover" accessible={false} />
        <NativeLinearGradient pointerEvents="none" colors={['#15121755','#100D0F18','#100D0F']} locations={[0,0.5,1]} style={StyleSheet.absoluteFill}/>
        <View style={s.heroContent}>
        <View style={s.brandRow}><Image source={require('./assets/wordmark.png')} style={s.brandLogo} resizeMode="contain" accessibilityLabel="TwoDo"/><View style={{flex:1}}/><View style={s.coupleAvatars}><TouchableOpacity accessibilityRole="button" accessibilityLabel={account ? `Your profile, ${account.name}` : 'Sign in to your profile'} style={s.avatarTap} onPress={()=>openProfile('self')}><ProfileAvatar profile={account} token={sessionToken}/></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel={account?.partner ? `Partner profile, ${account.partner.name}` : 'Partner profile, not connected'} style={[s.avatarTap,s.partnerAvatarTap]} onPress={()=>openProfile('partner')}><ProfileAvatar profile={account?.partner} partner token={sessionToken}/></TouchableOpacity></View></View>
        <NativeText style={[s.greeting,s.imageOverlayText,{fontFamily:'Nunito_400Regular_Italic'}]}>Good evening! <NativeText style={s.imageOverlayHeart}>♡</NativeText></NativeText><NativeText style={[s.tagline,s.imageOverlayText,{fontFamily:'Nunito_400Regular'}]}>You & Me, in Sync.</NativeText>
        <TouchableOpacity activeOpacity={0.85} style={s.weekCard} onPress={() => openModule('Calendar')}><LinearGradient colors={['#49392DDF','#2B2421F0']} style={StyleSheet.absoluteFill}/><Text style={s.weekIcon}>▦</Text><View style={{flex:1}}><Text style={s.weekTitle}>Our Week</Text><Text style={s.sub}>4 tasks  ·  2 reminders  ·  1 date night</Text></View><Text style={s.chev}>›</Text></TouchableOpacity>
        </View>
      </View>
      <ScrollView ref={homePagesRef} horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{width:screenWidth-36}} onMomentumScrollEnd={event=>setHomePage(Math.round(event.nativeEvent.contentOffset.x/(screenWidth-36)))}>
        {[0,1].map(page=><View key={page} style={{width:screenWidth-36}}><View style={s.grid}>{[0,3,6].map(row=><View key={row} style={s.tileRow}>{modules.slice(page*9+row,page*9+row+3).map((m,i)=><TouchableOpacity key={`${m.label}-${i}`} accessibilityRole="button" accessibilityLabel={m.label} style={[s.tileFull,{width:tileSize,height:tileSize,borderColor:m.color}]} onPress={()=>openModule(m.name)}>{m.art?<Image source={m.art} style={s.fullTileImage} resizeMode="contain" accessible={false}/>:<View style={s.fullTileImage} pointerEvents="none"><HomeFinanceTile kind={m.name as 'Investments'|'Assets'|'Trusts'}/></View>}<NativeText numberOfLines={2} style={[s.tileLabel,s.imageOverlayText]}>{m.label === 'Wellness & Health' ? 'Wellness &\nHealth' : m.label === 'Travel Planner' ? 'Travel\nPlanner' : m.label}</NativeText></TouchableOpacity>)}</View>)}</View></View>)}
      </ScrollView>
      <View style={s.pageDots}>{[0,1].map(page=><TouchableOpacity key={page} accessibilityRole="button" accessibilityLabel={`Show homepage page ${page+1}`} accessibilityState={{selected:homePage===page}} onPress={()=>{setHomePage(page);homePagesRef.current?.scrollTo({x:page*(screenWidth-36),animated:true})}} style={[s.pageDot,homePage===page&&s.pageDotActive]}/>)}</View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`This Week Together, ${progress}% complete. View weekly tasks.`} activeOpacity={0.85} style={s.together} onPress={()=>setSection('Weekly Tasks')}><LinearGradient colors={['#362B25','#211B19']} style={StyleSheet.absoluteFill}/><View style={s.row}><Text style={s.sectionTitle}>◎  This Week Together</Text><Text style={s.percent}>{progress}%</Text></View><View style={s.track}><View style={[s.fill,{width:`${progress}%`}]} /></View><Text style={s.weeklyCardHint}>Tap to view your shared tasks  ›</Text></TouchableOpacity>
    </ScrollView> : tab === 'Home' && section === 'Weekly Tasks' ? <WeeklyTasksScreen tasks={tasks} progress={progress} onToggle={toggleTask} onBack={()=>setSection('')}/> : tab === 'Home' && section === 'Calendar' ? <CalendarScreen key={account?.id ?? 'guest'} accountId={account?.id} onBack={()=>setSection('')} onOpenShopping={()=>setSection('Shopping')} addRequest={calendarAddRequest}/> : tab === 'Home' && section === 'Shopping' ? <ShoppingPlannerScreen key={account?.id ?? 'guest'} accountId={account?.id} onBack={()=>setSection('Budget')}/> : tab === 'Home' ? <ModuleScreen ownerId={account?.id} name={section} accent={selected?.color ?? '#F5C66D'} tasks={tasks} onToggle={toggleTask} onBack={()=>setSection('')} onOpenShopping={()=>setSection('Shopping')} addRequest={mealAddRequest} onAdd={()=>section==='Tasks'?(setNewTask(''),setShowTaskComposer(true)):section==='Budget'?setSection('Shopping'):setShowComposer(true)} /> : tab === 'Profile' && profileTarget === 'partner' && account ? <PartnerProfileScreen partner={account.partner} token={sessionToken ?? undefined} onBack={()=>setTab('Home')} /> : tab === 'Profile' ? <AccountScreen account={account} tasks={tasks} progress={progress} token={sessionToken ?? undefined} message={apiMessage} onOpenTasks={()=>{setTab('Home');setSection('Tasks')}} onSignIn={submitAuth} onSignOut={handleSignOut} onProfilePhotoUpdate={async asset=>setAccount(await uploadProfilePhoto(asset))} /> : <OtherScreen tab={tab} ownerId={account?.id} onAdd={()=>setShowComposer(true)} onBack={()=>setTab('Home')} />}
    {!(tab==='Home'&&(section==='Intimacy'||section==='Debt Tracker'))&&<View style={s.nav}>
      <View pointerEvents="none" style={s.navBump}/>
      {bottomNav.map(item=><TouchableOpacity key={item.label} style={s.navItem} accessibilityRole="button" accessibilityLabel={item.label} onPress={()=>item.label==='Add'?(tab==='Home'&&section==='Calendar'?setCalendarAddRequest(value=>value+1):tab==='Home'&&section==='Tasks'?(setNewTask(''),setRepeatMode('none'),setRepeatDays([]),setShowTaskComposer(true)):tab==='Home'&&section==='Meal Planner'?setMealAddRequest(value=>value+1):setShowComposer(true)):item.label==='Profile'?openProfile('self'):(setTab(item.label),setSection(''))}>
        {item.label==='Add'?<NativeView style={s.addIcon}><View pointerEvents="none" style={s.addGlyph}><View style={s.addHorizontal}/><View style={s.addVertical}/></View></NativeView>:item.label==='Profile'&&account?<ProfileAvatar profile={account} token={sessionToken}/>:item.label==='Requests'?<Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke={item.label===tab?'#F5C66D':'#E7DDD6'} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><Path d="M8 4h8l1.2 2H20v14H4V6h2.8L8 4Z"/><Path d="m8 13 2.3 2.3L16 9.5"/></Svg>:item.label==='Goals'?<Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke={item.label===tab?'#F5C66D':'#E7DDD6'} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><Circle cx={10.5} cy={13.5} r={8}/><Circle cx={10.5} cy={13.5} r={4}/><Path d="m10.5 13.5 10-10m0 0h-5m5 0v5"/></Svg>:<Image source={item.icon} style={[s.navIcon,{tintColor:item.label===tab?'#F5C66D':'#E7DDD6'}]} resizeMode="contain" accessible={false}/>}
        <Text style={[s.navLabel,item.label===tab&&s.active]}>{item.label==='Profile'?'You':item.label}</Text>
      </TouchableOpacity>)}
    </View>}
    {showTaskComposer&&<View style={s.modal}><TouchableOpacity style={s.scrim} onPress={()=>setShowTaskComposer(false)}/><View style={s.sheet}><View style={s.handle}/><View style={s.sheetHeader}><Text style={s.sheetTitle}>Add a shared task</Text><TouchableOpacity accessibilityRole="button" onPress={()=>setShowTaskComposer(false)}><Text style={s.close}>×</Text></TouchableOpacity></View><Text style={s.sub}>Choose one small thing to do together.</Text><Text style={s.label}>Task</Text><TextInput autoFocus value={newTask} onChangeText={setNewTask} placeholder="What needs doing?" placeholderTextColor="#96878B" style={s.taskComposerInput} multiline textAlignVertical="top" maxLength={240}/><Text style={s.label}>Repeat</Text><View style={s.repeatModes}>{(['none','daily','custom'] as const).map(mode=><TouchableOpacity key={mode} onPress={()=>setRepeatMode(mode)} style={[s.repeatMode,repeatMode===mode&&s.repeatModeActive]}><Text style={[s.repeatModeText,repeatMode===mode&&s.repeatModeTextActive]}>{mode==='none'?'Does not repeat':mode==='daily'?'Every day':'Choose days'}</Text></TouchableOpacity>)}</View>{repeatMode==='custom'&&<View style={s.weekdayChoices}>{['M','T','W','T','F','S','S'].map((day,index)=>{const value=index+1,active=repeatDays.includes(value);return <TouchableOpacity key={`${day}-${index}`} accessibilityRole="button" accessibilityState={{selected:active}} accessibilityLabel={['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][index]} onPress={()=>setRepeatDays(current=>active?current.filter(d=>d!==value):[...current,value].sort())} style={[s.weekdayChoice,active&&s.weekdayChoiceActive]}><Text style={[s.weekdayChoiceText,active&&s.weekdayChoiceTextActive]}>{day}</Text></TouchableOpacity>})}</View>}{repeatMode==='custom'&&repeatDays.length===0&&<Text style={s.repeatError}>Select at least one day.</Text>}<TouchableOpacity disabled={repeatMode==='custom'&&repeatDays.length===0} style={[s.goldButton,{marginTop:18,opacity:repeatMode==='custom'&&repeatDays.length===0?0.5:1}]} onPress={addTask}><Text style={s.goldText}>Add task</Text></TouchableOpacity></View></View>}
    {showComposer&&<View style={s.modal}><TouchableOpacity style={s.scrim} onPress={()=>setShowComposer(false)}/><View style={s.sheet}><View style={s.handle}/><Text style={s.sectionTitle}>Make something happen</Text><Text style={s.sub}>A little planning goes a long way.</Text><View style={s.quickGrid}>{['Task','Event','Expense','Shopping','Meal','Reminder'].map((x,i)=><TouchableOpacity key={x} style={s.quick} onPress={()=>{if(x==='Event'){setTab('Home');setSection('Calendar');setCalendarAddRequest(value=>value+1);setShowComposer(false);return;}if(x==='Shopping'){setTab('Home');setSection('Shopping');setShowComposer(false);return;}if(x==='Task'){setSection('Tasks');setNewTask('');setShowTaskComposer(true)}else{setSection(x==='Expense'?'Budget':x==='Shopping'?'Shopping':'Meal Planner')}setShowComposer(false);if(x!=='Task')Alert.alert(x,'This space is ready for you to add details.')}}><Text style={s.quickIcon}>{['☷','▦','◉','⌑','♨','♧'][i]}</Text><Text style={s.sub}>{x}</Text></TouchableOpacity>)}</View></View></View>}
  </SafeAreaView></ThemeProvider></SafeAreaProvider>;
}

function profileInitials(profile?: ApiProfile | null) {
  return profile?.name.trim().split(/\s+/).slice(0,2).map(part => Array.from(part)[0] ?? '').join('').toUpperCase() || '?';
}

function WeeklyTasksScreen({tasks,progress,onToggle,onBack}:{tasks:Task[];progress:number;onToggle:(index:number)=>void;onBack:()=>void}) {
  const doneCount=tasks.filter(task=>task.done).length;
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.modulePage}>
    <PageHeader title="This Week Together" onBack={onBack} backLabel="Back to home"/>
    <Text style={s.weeklyIntro}>Small steps, shared together.</Text>
    <View style={s.weeklyProgress}><View style={s.row}><Text style={s.weeklyProgressLabel}>Weekly progress</Text><Text style={s.percent}>{progress}%</Text></View><View style={s.track}><View style={[s.fill,{width:`${progress}%`}]}/></View><Text style={s.sub}>{doneCount} of {tasks.length} tasks complete</Text></View>
    <Text style={s.weeklyListTitle}>Your shared tasks</Text>
    {tasks.length ? tasks.map((task,index)=><TouchableOpacity key={`${task.title}-${index}`} accessibilityRole="checkbox" accessibilityState={{checked:task.done}} onPress={()=>onToggle(index)} style={s.weeklyTask}>
      <View style={[s.check,s.weeklyCheck,task.done&&s.checked]}>{task.done&&<Text style={s.weeklyTick}>✓</Text>}</View><View style={s.weeklyTaskCopy}><Text style={[s.taskText,task.done&&s.strike]}>{task.title}</Text><Text style={s.weeklyDue}>{task.due}{task.repeatDays?.length?` · ${recurrenceLabel(task.repeatDays)}`:''}</Text></View><Text style={s.weeklyTaskAction}>{task.done?'Done':'Mark done'}</Text>
    </TouchableOpacity>):<View style={s.weeklyEmpty}><Text style={s.weeklyEmptyTitle}>No shared tasks yet</Text><Text style={s.sub}>Add a task and it will appear here.</Text></View>}
  </ScrollView>;
}
function ProfileAvatar({profile,partner=false,large=false,extraLarge=false,token}:{profile?:ApiProfile|null;partner?:boolean;large?:boolean;extraLarge?:boolean;token?:string|null}) {
  return <View style={[s.profileAvatar,partner&&s.partnerAvatar,large&&s.profileAvatarLarge,extraLarge&&accountStyles.profileAvatarXL]}>{profile?.profile_photo_url?<Image source={{uri:profile.profile_photo_url,...(token?{headers:{Authorization:`Bearer ${token}`}}:{})}} style={s.avatarPhoto} resizeMode="cover" accessibilityLabel={`${profile.name}'s profile photo`}/>:<Text style={[s.profileInitials,large&&s.profileInitialsLarge,extraLarge&&accountStyles.profileInitialsXL]}>{profile ? profileInitials(profile) : partner ? '♡' : '?'}</Text>}</View>;
}
function PartnerProfileScreen({partner,onBack,token}:{partner?:ApiProfile|null;onBack:()=>void;token?:string}) {
  return <ScrollView contentContainerStyle={s.modulePage}><PageHeader title="Your partner" onBack={onBack} backLabel="Back to home"/><View style={accountStyles.accountHero}><ProfileAvatar profile={partner} partner large token={token}/><Text style={[accountStyles.accountName,{marginTop:14}]}>{partner?.name ?? 'No partner connected yet'}</Text><Text style={[s.sub,{textAlign:'center'}]}>{partner ? 'Sharing your TwoDo workspace' : 'Your partner’s profile will appear here once they join your shared workspace.'}</Text></View></ScrollView>;
}

function ModuleScreen({name,accent,tasks,onToggle,onBack,onAdd,onOpenShopping,ownerId,addRequest=0}:{ownerId?:string;name:string;accent:string;tasks:Task[];onToggle:(i:number)=>void;onBack:()=>void;onAdd:()=>void;onOpenShopping:()=>void;addRequest?:number}) {
  const isTask=name==='Tasks';
  const tabs = isTask ? ['Today','Upcoming','Completed'] : name==='Debt Tracker' ? ['Overview','Debts','Reminders'] : name==='Spiritual' ? ['Today','Verses','Journal'] : name==='Meal Planner' ? ['This Week','Recipes','Grocery List'] : name==='Intimacy' ? ['Play','Schedule','Ideas'] : ['Overview','Plans','Saved'];
  const [filter,setFilter]=useState(tabs[0]);
  const [shoppingBudget,setShoppingBudget]=useState<{budget_cents:number;spent_cents:number;remaining_cents:number}|null>(null);
  useEffect(()=>setFilter(tabs[0]),[name]);
  useEffect(()=>{if(name!=='Budget'||!ownerId)return;let active=true;getShoppingSummary().then(value=>{if(active)setShoppingBudget(value)}).catch(()=>{if(active)setShoppingBudget(null)});return()=>{active=false};},[name,ownerId]);
  if(name==='Tasks') return <TaskScreen tasks={tasks} onToggle={onToggle} onBack={onBack} onAdd={onAdd}/>;
  if(name==='Intimacy') return <SexPlannerScreen key={ownerId ?? 'guest'} ownerId={ownerId} filter={filter} setFilter={setFilter} onBack={onBack} onAdd={onAdd}/>;
  if(name==='Debt Tracker') return <DebtTrackerScreen key={ownerId??'guest'} ownerId={ownerId} onBack={onBack}/>;
  if(name==='Spiritual') return <SpiritualScreen key={ownerId??'guest'} ownerId={ownerId} onBack={onBack}/>;
  if(name==='Meal Planner') return <MealPlannerScreen key={ownerId??'guest'} accountId={ownerId} onBack={onBack} addRequest={addRequest}/>;
  return <ScrollView contentContainerStyle={s.modulePage}>
    <PageHeader title={name==='Intimacy'?'Sex Planner':name==='Wellness'?'Wellness & Health':name} onBack={onBack} backLabel="Back to home" action={{label:`Add to ${name}`,icon:'plus',onPress:onAdd}}/>
    <View style={s.segment}>{tabs.map(f=><TouchableOpacity onPress={()=>setFilter(f)} key={f} style={[s.segmentItem,filter===f&&s.segmentActive]}><Text style={[s.segmentText,filter===f&&s.segmentTextActive]}>{f}</Text></TouchableOpacity>)}</View>
    {isTask?<><Text style={s.largeTitle}>Our tasks</Text><Text style={s.sub}>Small steps, taken together.</Text>{tasks.map((t,i)=><TouchableOpacity key={`${t.title}-${i}`} style={s.detailCard} onPress={()=>onToggle(i)}><Text style={[s.check,t.done&&s.checked]}>{t.done?'✓':''}</Text><View style={{flex:1}}><Text style={[s.taskText,t.done&&s.strike]}>{t.title}</Text><Text style={s.sub}>Shared · {t.due}{t.repeatDays?.length?` · ${recurrenceLabel(t.repeatDays)}`:''}</Text></View><Text style={{color:accent}}>›</Text></TouchableOpacity>)}</>:<>
      {name==='Debt Tracker'?<><View style={s.debtOverview}><View style={s.debtRing}><Text style={s.debtPercent}>42%</Text><Text style={s.sub}>Paid off</Text></View><View style={{gap:14}}><View><Text style={s.sub}>Total debt</Text><Text style={s.debtValue}>KES 96,000</Text></View><View><Text style={s.sub}>Paid</Text><Text style={s.debtValue}>KES 40,320</Text></View><View><Text style={s.sub}>Remaining</Text><Text style={s.debtValue}>KES 55,680</Text></View></View></View><Detail label="Next payment" note="Car loan · Reminder on" accent={accent}/><TouchableOpacity style={[s.goldButton,{marginTop:16}]} onPress={onAdd}><Text style={s.goldText}>＋  Make a payment</Text></TouchableOpacity><View style={s.moneyCard}><Text style={s.sectionTitle}>Our progress</Text><Text style={s.sub}>Every payment brings us closer.</Text><View style={s.track}><View style={[s.fill,{width:'42%'}]}/></View></View></>:name==='Budget'?<><Text style={s.largeTitle}>Our money, in sync</Text><View style={s.moneyCard}><Text style={s.sub}>SHOPPING THIS MONTH</Text><Text style={s.money}>{shoppingBudget ? `KES ${(shoppingBudget.spent_cents/100).toLocaleString()}` : ownerId ? 'Loading…' : 'Sign in to see spending'}</Text><Text style={s.sub}>{shoppingBudget ? `of KES ${(shoppingBudget.budget_cents/100).toLocaleString()} planned across shopping lists` : 'Shared shopping expenses appear here after a trip.'}</Text><View style={s.track}><View style={[s.fill,{width:`${shoppingBudget?.budget_cents ? Math.min(100,Math.max(0,shoppingBudget.spent_cents/shoppingBudget.budget_cents*100)) : 0}%`}]}/></View><Text style={[s.sub,{marginTop:10}]}>{shoppingBudget ? `Remaining KES ${(shoppingBudget.remaining_cents/100).toLocaleString()}` : ''}</Text></View><TouchableOpacity accessibilityRole="button" onPress={onOpenShopping} style={s.detailCard}><Text style={[s.moduleGlyph,{color:"#F5C66D"}]}>▤</Text><View style={{flex:1}}><Text style={s.taskText}>Shopping Planner</Text><Text style={s.sub}>Lists, monthly shopping & future purchases</Text></View><Text style={{color:accent}}>›</Text></TouchableOpacity><Text style={[s.sectionTitle,{marginTop:20}]}>More money tools</Text><Text style={s.sub}>Debt and savings tracking are being built.</Text></>:name==='Intimacy'?<><Text style={s.largeTitle}>Ready to turn up the connection?</Text><Text style={s.sub}>A gentle invitation. Always on your terms.</Text><TouchableOpacity style={[s.goldButton,{marginTop:24}]} onPress={()=>Alert.alert('Ping your partner','Choose a message: Thinking about you · Can we make time for us tonight? · Surprise me',[{text:'Cancel',style:'cancel'},{text:'Thinking about you',onPress:()=>Alert.alert('Sent','Your partner will see your message when they’re ready.') }])}><Text style={s.goldText}>♡  Ping Partner</Text></TouchableOpacity><View style={s.stats}><Detail label="Flirty ping" note="A playful nudge" accent={accent}/><Detail label="Plan a night" note="Choose another time" accent={accent}/></View><View style={s.moneyCard}><Text style={s.taskText}>Privacy comes first</Text><Text style={s.sub}>Pings are discreet. Your partner can respond whenever they feel comfortable.</Text></View></>:<><Text style={s.largeTitle}>{sectionTitle(name)}</Text><Text style={s.sub}>Build your rhythm, one shared moment at a time.</Text><View style={s.moneyCard}><Text style={s.taskText}>{name==='Spiritual'?'A moment to reflect':name==='Meal Planner'?'Today’s meals':name==='Shopping'?'Shared shopping list':name==='Travel'?'Your next adventure':'Your shared rhythm'}</Text><Text style={s.sub}>{name==='Spiritual'?'“A cord of three strands is not quickly broken.”  ·  Ecclesiastes 4:12':name==='Meal Planner'?'Breakfast · Lunch · Dinner':name==='Travel'?'Plan a trip you’ll remember together.':'Add something and keep each other in the loop.'}</Text><TouchableOpacity onPress={()=>Alert.alert('Saved','Your shared plan has been updated.')} style={[s.goldButton,{marginTop:18}]}><Text style={s.goldText}>＋  Add to {name}</Text></TouchableOpacity></View><Detail label="This week together" note="A little progress, every day" accent={accent}/><Detail label="Share with your partner" note="Keep the good things in sync" accent={accent}/></>}
      <TouchableOpacity style={s.outlineButton} onPress={onAdd}><Text style={{color:accent,fontWeight:'700'}}>＋  Add a new {name==='Tasks'?'task':name==='Budget'?'item':name==='Calendar'?'event':'plan'}</Text></TouchableOpacity>
    </>}
  </ScrollView>
}
function ProfileRow({icon,title,note}:{icon:string;title:string;note:string}){return <View style={accountStyles.profileRow}><View style={accountStyles.profileRowIcon}><Text style={accountStyles.profileRowGlyph}>{icon}</Text></View><View style={{flex:1}}><Text style={accountStyles.profileRowTitle}>{title}</Text><Text style={accountStyles.profileRowNote}>{note}</Text></View><Text style={accountStyles.rowChevron}>›</Text></View>}
function Detail({label,note,accent}:{label:string;note:string;accent:string}){return <View style={s.detailCard}><Text style={[s.moduleGlyph,{color:accent}]}>✧</Text><View style={{flex:1}}><Text style={s.taskText}>{label}</Text><Text style={s.sub}>{note}</Text></View><Text style={{color:accent}}>›</Text></View>}
const accountStyles = StyleSheet.create({
  profileSafe:{backgroundColor:'#100D0F'},profileSurface:{backgroundColor:'#100D0F'},profilePage:{paddingHorizontal:20,paddingTop:12,paddingBottom:36,flexGrow:1,backgroundColor:'#100D0F'},
  profileTopBar:{height:58,flexDirection:'row',alignItems:'center',gap:10,marginBottom:26},topIcon:{width:35,height:42,alignItems:'center',justifyContent:'center'},topPill:{height:50,flex:1,backgroundColor:'#211B1C',borderRadius:28,flexDirection:'row',alignItems:'center',paddingHorizontal:17,gap:8},topPillMark:{color:'#F5C66D',fontSize:27,fontWeight:'800'},topPillText:{color:'#FFF2E6',fontSize:13,fontWeight:'800',flexShrink:1},topModeIcon:{color:'#FFF2E6',fontSize:27,fontWeight:'800'},topSearchInput:{flex:1,color:'#FFF2E6',fontSize:14,paddingVertical:0},searchResults:{backgroundColor:'#211B1C',borderRadius:18,padding:12,marginTop:-15,marginBottom:18},searchResult:{paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#493B34'},
  profileHeader:{alignItems:'center',marginBottom:22},photoWrap:{width:102,height:102,alignItems:'center',justifyContent:'center',marginBottom:13},
  profileAvatarXL:{width:90,height:90,borderRadius:45,borderWidth:2,backgroundColor:'#5A352C',borderColor:'#F5C66D'},profileInitialsXL:{fontSize:32,color:'#FFF8ED'},
  photoCamera:{position:'absolute',right:0,bottom:0,width:34,height:34,borderRadius:18,backgroundColor:'#F5C66D',borderWidth:2,borderColor:'#100D0F',alignItems:'center',justifyContent:'center'},
  profileName:{color:'#FFF8ED',fontSize:22,fontWeight:'900'},profileEmail:{color:'#C7B7AE',fontSize:13,marginTop:3},profileHint:{color:'#A9988F',fontSize:11,marginTop:4},
  profileStats:{minHeight:88,flexDirection:'row',alignItems:'center',backgroundColor:'#211B1C',borderWidth:1,borderColor:'#554237',borderRadius:20,paddingVertical:13,marginBottom:25},
  profileStat:{flex:1,alignItems:'center',justifyContent:'center',gap:5},profileStatValue:{color:'#FFF5E8',fontSize:20,fontWeight:'900'},partnerStatValue:{fontSize:14},profileStatLabel:{color:'#F5C66D',fontSize:9,fontWeight:'800',letterSpacing:.7},profileStatDivider:{width:1,height:42,backgroundColor:'#554237'},
  groupHeading:{color:'#D6B77F',fontSize:10,fontWeight:'900',letterSpacing:1.3,marginBottom:9,marginTop:3},
  profileGroup:{backgroundColor:'#211B1C',borderWidth:1,borderColor:'#514039',borderRadius:18,paddingHorizontal:12,marginBottom:20,overflow:'hidden'},profileAppearance:{minHeight:70,backgroundColor:'#211B1C',borderColor:'#514039',borderWidth:1,borderRadius:18,paddingHorizontal:12,marginBottom:20,flexDirection:'row',alignItems:'center',gap:12},
  profileRow:{minHeight:70,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10},profileRowIcon:{width:39,height:39,borderRadius:13,backgroundColor:'#49372B',alignItems:'center',justifyContent:'center'},profileRowGlyph:{color:'#F0C777',fontSize:19,fontWeight:'700'},profileRowTitle:{color:'#FFF2E6',fontSize:14,fontWeight:'800'},profileRowNote:{color:'#BAAAA1',fontSize:11,marginTop:3},rowChevron:{color:'#D4B67A',fontSize:25,lineHeight:28,paddingHorizontal:3},profileDivider:{height:1,backgroundColor:'#493B34',marginLeft:51},
  signOutRow:{minHeight:70,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10},signOutIcon:{width:39,height:39,borderRadius:13,backgroundColor:'#482C2B',color:'#F0998F',fontSize:22,textAlign:'center',textAlignVertical:'center',overflow:'hidden'},
  changePhoto:{marginTop:8,borderWidth:1,borderColor:'#8C6A3F',borderRadius:18,paddingHorizontal:14,paddingVertical:8,backgroundColor:'#34291F'},changePhotoText:{color:'#F3CD85',fontSize:12,fontWeight:'800'},
  accountHero:{alignItems:'center',backgroundColor:'#211B1C',borderColor:'#554237',borderWidth:1,borderRadius:22,padding:20,marginBottom:20},
  avatarLarge:{width:60,height:60,borderRadius:30,backgroundColor:'#5A352C',color:'#F5C66D',textAlign:'center',textAlignVertical:'center',fontSize:27,fontWeight:'700',overflow:'hidden',marginBottom:12},
  accountMark:{fontSize:30,color:'#FFF0D8',fontWeight:'700',marginBottom:10},accountName:{fontSize:20,color:'#FFF8ED',fontWeight:'700'},
  connected:{flexDirection:'row',alignItems:'center',gap:7,marginTop:15,backgroundColor:'#16382E',paddingHorizontal:11,paddingVertical:7,borderRadius:14},
  connectedDot:{width:7,height:7,borderRadius:4,backgroundColor:'#48D0A4'},connectedText:{color:'#C7ECDD',fontSize:11},
  authSegment:{height:45,backgroundColor:'#2B2323',borderRadius:23,flexDirection:'row',padding:4,marginBottom:16},
  authTab:{flex:1,alignItems:'center',justifyContent:'center',borderRadius:19},authTabActive:{backgroundColor:'#F5C66D'},
  authTabText:{color:'#E7DCD5',fontSize:12,fontWeight:'600'},authTabTextActive:{color:'#211812'},
  formLabel:{color:'#F5EADF',fontSize:12,fontWeight:'600',marginTop:11,marginBottom:6},
  authInput:{height:46,borderRadius:13,borderWidth:1,borderColor:'#554237',backgroundColor:'#1A1617',paddingHorizontal:13,color:'#FFF8ED'},
  passwordField:{minHeight:48,borderRadius:13,borderWidth:1,borderColor:'#554237',backgroundColor:'#1A1617',flexDirection:'row',alignItems:'center',paddingRight:12},
  passwordInput:{height:46,flex:1,paddingHorizontal:13,color:'#FFF8ED'},revealButton:{paddingHorizontal:5,paddingVertical:8},revealText:{color:'#F2C777',fontSize:12,fontWeight:'800'},
  passwordHints:{flexDirection:'row',flexWrap:'wrap',columnGap:18,rowGap:4,marginTop:9},passwordHint:{color:'#9C8D84',fontSize:11},passwordHintValid:{color:'#39805F',fontWeight:'800'},
  inviteNote:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:'#352A24',borderColor:'#785A3B',borderWidth:1,borderRadius:14,padding:12,marginTop:16},inviteIcon:{fontSize:20,color:'#E6B867'},inviteCopy:{flex:1,color:'#D8C5B0',fontSize:11,lineHeight:16},
  errorText:{color:'#9B2E2E',fontSize:12,marginTop:10,lineHeight:18},authNote:{color:'#918681',fontSize:11,lineHeight:17,textAlign:'center',marginTop:15},
  signOutText:{color:'#E99B91',fontSize:13,fontWeight:'800'},loading:{flex:1,alignItems:'center',justifyContent:'center'},
});
function fromApiTask(task: ApiTask): Task { return { id: task.id, title: task.title, done: task.status === 'completed', due: task.due_at ? new Date(task.due_at).toLocaleDateString() : 'No date', dueAt: task.due_at, repeatDays: task.repeat_days ?? [] }; }
function recurrenceLabel(days:number[]){return days.length===7?'Every day':`Every ${days.map(d=>['','Mon','Tue','Wed','Thu','Fri','Sat','Sun'][d]).join(', ')}`}
function sectionTitle(name:string){return name==='Wellness'?'Feel good together':name==='Meal Planner'?'Meals for the week':name==='Shopping'?'Our shopping':name==='Spiritual'?'Grow together in faith':name==='Travel'?'Make room for adventure':name}
function AppearanceSetting({profile=false}:{profile?:boolean}){const {theme,setTheme}=useAppTheme();return <View style={profile?accountStyles.profileAppearance:[s.detailCard,{marginTop:0,marginBottom:18}]}><View style={profile?accountStyles.profileRowIcon:undefined}><Text style={profile?accountStyles.profileRowGlyph:s.moduleGlyph}>◐</Text></View><View style={{flex:1}}><Text style={profile?accountStyles.profileRowTitle:s.taskText}>Dark appearance</Text><Text style={profile?accountStyles.profileRowNote:s.sub}>{theme==='dark'?'Easy on the eyes, day or night':'Use the warm light palette'}</Text></View><Switch value={theme==='dark'} onValueChange={enabled=>setTheme(enabled?'dark':'light')} trackColor={{false:'#D8D0C5',true:'#9A713A'}} thumbColor={theme==='dark'?'#C05021':'#FFFFFF'} accessibilityLabel="Dark appearance"/></View>}
function AccountScreen({account,tasks,progress,token,message,onOpenTasks,onSignIn,onSignOut,onProfilePhotoUpdate}:{account:ApiUser|null;tasks:Task[];progress:number;token?:string;message:string;onOpenTasks:()=>void;onSignIn:(mode:'login'|'register',name:string,email:string,password:string)=>Promise<void>;onSignOut:()=>Promise<void>;onProfilePhotoUpdate:(asset:{uri:string;name:string;mimeType?:string;file?:File})=>Promise<void>}){
  const {theme,setTheme}=useAppTheme();
  const [mode,setMode]=useState<'login'|'register'>('login');const [name,setName]=useState('');const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [passwordConfirmation,setPasswordConfirmation]=useState('');const [showPassword,setShowPassword]=useState(false);const [error,setError]=useState(message);const [busy,setBusy]=useState(false);const [photoBusy,setPhotoBusy]=useState(false);
  const [searchOpen,setSearchOpen]=useState(false);const [searchQuery,setSearchQuery]=useState('');
  useEffect(()=>setError(message),[message]);
  const chooseProfilePhoto=async()=>{setError('');try{const result=await DocumentPicker.getDocumentAsync({type:'image/*',copyToCacheDirectory:true,multiple:false});if(result.canceled)return;const photo=result.assets[0];if(photo.size&&photo.size>5*1024*1024){setError('Choose a photo smaller than 5 MB.');return}setPhotoBusy(true);await onProfilePhotoUpdate({uri:photo.uri,name:photo.name,mimeType:photo.mimeType,file:photo.file});}catch(e){setError(e instanceof Error?e.message:'Could not update your profile photo.')}finally{setPhotoBusy(false)}};
  if(account)return <ScrollView style={accountStyles.profileSurface} contentContainerStyle={accountStyles.profilePage}>
    <StatusBar barStyle={theme==='dark'?'light-content':'dark-content'}/>
    <View style={accountStyles.profileTopBar}><TouchableOpacity accessibilityRole="button" accessibilityLabel={searchOpen?'Close task search':'Search shared tasks'} onPress={()=>{setSearchOpen(value=>!value);setSearchQuery('')}} style={accountStyles.topIcon}><Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#26201D" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">{searchOpen?<Path d="M5 5l14 14M19 5 5 19"/>:<><Circle cx="10.5" cy="10.5" r="6.5"/><Path d="m15.5 15.5 5 5"/></>}</Svg></TouchableOpacity><View style={accountStyles.topPill}>{searchOpen?<TextInput autoFocus value={searchQuery} onChangeText={setSearchQuery} placeholder="Search shared tasks" placeholderTextColor="#746159" style={accountStyles.topSearchInput}/>:<><Text style={accountStyles.topPillMark}>♡</Text><Text numberOfLines={1} style={accountStyles.topPillText}>TwoDo · {tasks.length} shared tasks</Text></>}</View><TouchableOpacity accessibilityRole="button" accessibilityLabel={theme==='dark'?'Switch to light appearance':'Switch to dark appearance'} onPress={()=>setTheme(theme==='dark'?'light':'dark')} style={accountStyles.topIcon}><Text style={accountStyles.topModeIcon}>{theme==='dark'?'☾':'☀'}</Text></TouchableOpacity></View>
    {searchOpen&&searchQuery.trim()?<View style={accountStyles.searchResults}>{tasks.filter(task=>task.title.toLowerCase().includes(searchQuery.trim().toLowerCase())).slice(0,5).map((task,index)=><TouchableOpacity key={`${task.id??task.title}-${index}`} accessibilityRole="button" onPress={onOpenTasks} style={accountStyles.searchResult}><Text style={accountStyles.profileRowTitle} numberOfLines={1}>{task.title}</Text><Text style={accountStyles.profileRowNote}>{task.done?'Done':'Open'}  ›</Text></TouchableOpacity>)}{!tasks.some(task=>task.title.toLowerCase().includes(searchQuery.trim().toLowerCase()))&&<Text style={accountStyles.profileRowNote}>No matching tasks</Text>}</View>:null}
    <View style={accountStyles.profileHeader}><View style={accountStyles.photoWrap}><ProfileAvatar profile={account} large extraLarge token={token}/><TouchableOpacity accessibilityRole="button" accessibilityLabel={photoBusy?'Saving profile photo':'Change profile photo'} disabled={photoBusy} onPress={chooseProfilePhoto} style={accountStyles.photoCamera}><Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#2B1D12" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><Path d="M4 7h3l1.7-2h7L17.5 7H20v12H4z"/><Circle cx="12" cy="13" r="3.5"/></Svg></TouchableOpacity></View><Text style={accountStyles.profileName}>{account.name}</Text><Text style={accountStyles.profileEmail}>{account.email}</Text><Text style={accountStyles.profileHint}>{photoBusy?'Saving your photo…':'Your plans and people, in sync'}</Text></View>
    <View style={accountStyles.profileStats}><View style={accountStyles.profileStat}><Text style={accountStyles.profileStatValue}>{tasks.filter(task=>task.done).length}</Text><Text style={accountStyles.profileStatLabel}>TASKS DONE</Text></View><View style={accountStyles.profileStatDivider}/><View style={accountStyles.profileStat}><Text style={accountStyles.profileStatValue}>{progress}%</Text><Text style={accountStyles.profileStatLabel}>THIS WEEK</Text></View><View style={accountStyles.profileStatDivider}/><View style={accountStyles.profileStat}><Text style={[accountStyles.profileStatValue,accountStyles.partnerStatValue]}>{account.partner?'Paired':'Solo'}</Text><Text style={accountStyles.profileStatLabel}>PARTNER</Text></View></View>
    <Text style={accountStyles.groupHeading}>YOUR SHARED SPACE</Text><View style={accountStyles.profileGroup}><ProfileRow icon="♡" title="Partner" note={account.partner?.name ?? 'Not connected yet'}/><View style={accountStyles.profileDivider}/><ProfileRow icon="▦" title="Shared workspace" note={account.couple_id?`ID · ${account.couple_id.slice(0,8)}…`:'Your couple space'}/><View style={accountStyles.profileDivider}/><ProfileRow icon="✓" title="Shared tasks" note={`${tasks.length} ${tasks.length===1?'task':'tasks'} · ${tasks.filter(task=>task.done).length} complete`}/></View>
    <Text style={accountStyles.groupHeading}>PREFERENCES</Text><AppearanceSetting profile/>
    <Text style={accountStyles.groupHeading}>ACCOUNT</Text><View style={accountStyles.profileGroup}><TouchableOpacity accessibilityRole="button" disabled={busy} onPress={async()=>{setBusy(true);try{await onSignOut()}finally{setBusy(false)}}} style={accountStyles.signOutRow}><Text style={accountStyles.signOutIcon}>↪</Text><View style={{flex:1}}><Text style={accountStyles.signOutText}>{busy?'Signing out…':'Sign out'}</Text><Text style={accountStyles.profileHint}>Sign out of this device</Text></View><Text style={accountStyles.rowChevron}>›</Text></TouchableOpacity></View>
    {error?<Text accessibilityRole="alert" style={accountStyles.errorText}>{error}</Text>:null}
  </ScrollView>;
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.modulePage}>
    <View style={accountStyles.accountHero}>
      <Image source={require('./assets/wordmark.png')} style={s.accountLogo} resizeMode="contain" accessibilityLabel="TwoDo"/>
      <Text style={accountStyles.accountName}>{mode==='register'?'Start your shared space':'Your plans, in sync.'}</Text>
      <Text style={[s.sub,{textAlign:'center'}]}>{mode==='register'?'Create your account, then invite your partner to join you.':'Sign in to keep your shared plans in sync across devices.'}</Text>
    </View>
    <AppearanceSetting/>
    <View style={accountStyles.authSegment}>{(['login','register'] as const).map(item=><TouchableOpacity key={item} accessibilityRole="tab" accessibilityState={{selected:mode===item}} style={[accountStyles.authTab,mode===item&&accountStyles.authTabActive]} onPress={()=>{setMode(item);setError('')}}><Text style={[accountStyles.authTabText,mode===item&&accountStyles.authTabTextActive]}>{item==='login'?'Sign in':'Create account'}</Text></TouchableOpacity>)}</View>
    {mode==='register'&&<><Text style={accountStyles.formLabel}>Your name</Text><TextInput value={name} onChangeText={setName} placeholder="How should we call you?" placeholderTextColor="#8F8380" style={accountStyles.authInput} autoCapitalize="words" autoComplete="name" returnKeyType="next"/></>}
    <Text style={accountStyles.formLabel}>Email address</Text><TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#8F8380" style={accountStyles.authInput} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" returnKeyType="next"/>
    <Text style={accountStyles.formLabel}>{mode==='register'?'Create a password':'Password'}</Text><View style={accountStyles.passwordField}><TextInput value={password} onChangeText={setPassword} placeholder={mode==='register'?'At least 10 characters':'Your password'} placeholderTextColor="#8F8380" style={accountStyles.passwordInput} secureTextEntry={!showPassword} autoComplete={mode==='register'?'new-password':'current-password'} textContentType={mode==='register'?'newPassword':'password'} returnKeyType={mode==='register'?'next':'go'}/><TouchableOpacity accessibilityRole="button" accessibilityLabel={showPassword?'Hide password':'Show password'} onPress={()=>setShowPassword(value=>!value)} style={accountStyles.revealButton}><Text style={accountStyles.revealText}>{showPassword?'Hide':'Show'}</Text></TouchableOpacity></View>
    {mode==='register'&&<><Text style={accountStyles.formLabel}>Confirm password</Text><TextInput value={passwordConfirmation} onChangeText={setPasswordConfirmation} placeholder="Enter your password again" placeholderTextColor="#8F8380" style={accountStyles.authInput} secureTextEntry={!showPassword} autoComplete="new-password" textContentType="newPassword" returnKeyType="done"/><View style={accountStyles.passwordHints}><Text style={[accountStyles.passwordHint,password.length>=10&&accountStyles.passwordHintValid]}>{password.length>=10?'✓':'•'}  At least 10 characters</Text><Text style={[accountStyles.passwordHint,passwordConfirmation.length>0&&password===passwordConfirmation&&accountStyles.passwordHintValid]}>{passwordConfirmation.length>0&&password===passwordConfirmation?'✓':'•'}  Passwords match</Text></View><View style={accountStyles.inviteNote}><Text style={accountStyles.inviteIcon}>♡</Text><Text style={accountStyles.inviteCopy}>Your partner can join your shared space after you create your account.</Text></View></>}
    {error?<Text accessibilityRole="alert" style={accountStyles.errorText}>{error}</Text>:null}
    <TouchableOpacity style={[s.goldButton,{marginTop:18,opacity:busy?0.65:1}]} disabled={busy} onPress={async()=>{setError('');if(mode==='register'&&!name.trim()){setError('Please enter your name.');return}if(!email.trim()||!password){setError('Enter your email and password.');return}if(mode==='register'&&password.length<10){setError('Use at least 10 characters for your password.');return}if(mode==='register'&&password!==passwordConfirmation){setError('Your passwords do not match yet.');return}setBusy(true);try{await onSignIn(mode,name.trim(),email.trim(),password)}catch(e){setError(e instanceof Error?e.message:'Could not connect.')}finally{setBusy(false)}}}><Text style={s.goldText}>{busy?'Connecting…':mode==='login'?'Sign in securely':'Create my account'}</Text></TouchableOpacity>
    <Text style={accountStyles.authNote}>Your password is sent securely to TwoDo and stored using your device’s secure storage.</Text>
  </ScrollView>;
}
function OtherScreen({tab,onAdd,onBack,ownerId}:{tab:string;onAdd:()=>void;onBack:()=>void;ownerId?:string}){if(tab==='Requests')return <RequestsScreen key={ownerId??'guest'} ownerId={ownerId} onBack={onBack}/>;return <View style={s.modulePage}><PageHeader title={tab==='Goals'?'Our shared goals':'Your profile'} onBack={onBack} backLabel="Back to home"/><Text style={s.largeTitle}>{tab==='Goals'?'Grow toward something together':'You & Me, in Sync.'}</Text><Text style={s.sub}>{tab==='Goals'?'Dream it, plan it, celebrate every step.':'Your shared life, just the way you like it.'}</Text>{(tab==='Goals'?['Save for our holiday','Move our bodies 3 times a week','Make time for date night']:['Couple profile','Notifications','Privacy & security','Appearance','Currency · KES']).map((x,i)=><Detail key={x} label={x} note={tab==='Goals'?`${i===0?'32%':i===1?'2 of 3':'This Friday'} · Shared goal`:'Manage your shared preferences'} accent="#F5C66D"/>)}<TouchableOpacity style={[s.goldButton,{marginTop:24}]} onPress={onAdd}><Text style={s.goldText}>＋  Add new</Text></TouchableOpacity></View>}

const baseStyles=StyleSheet.create({safe:{flex:1,backgroundColor:'#100D0F',paddingTop:Platform.OS==='android'?(StatusBar.currentHeight??24):0},topline:{height:32,paddingHorizontal:25,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},time:{color:'#FFF8ED',fontSize:13,fontWeight:'600'},status:{color:'#FFF8ED',fontSize:12},content:{paddingHorizontal:18,paddingBottom:24},hero:{marginHorizontal:-18,paddingHorizontal:22,paddingTop:12,paddingBottom:22,minHeight:220,borderBottomLeftRadius:28,borderBottomRightRadius:28,backgroundColor:'#211719',overflow:'hidden'},heroPhoto:{opacity:0.94},heroShade:{...StyleSheet.absoluteFill,backgroundColor:'rgba(16,13,15,0.18)'},brandRow:{flexDirection:'row',alignItems:'center',gap:14},brandLogo:{width:132,height:38},accountLogo:{width:210,height:62,alignSelf:'center',marginBottom:10},brand:{fontSize:35,fontWeight:'700',color:'#FFF0D8',letterSpacing:-1,flex:1},heart:{color:'#F5C66D'},avatar:{width:62,height:40,overflow:'hidden'},avatarPhoto:{width:'100%',height:'100%'},bellIcon:{width:27,height:30,resizeMode:'contain'},greeting:{marginTop:20,fontSize:27,color:'#FFF4EA',fontStyle:'italic'},tagline:{color:'#DED2CB',fontSize:17,marginTop:3,marginBottom:14},weekCard:{minHeight:64,borderRadius:20,borderColor:'#B89670',borderWidth:1,backgroundColor:'#332522',flexDirection:'row',alignItems:'center',paddingHorizontal:15,gap:12},weekIcon:{fontSize:30,color:'#F5C66D'},weekTitle:{color:'#FFF8ED',fontWeight:'700',fontSize:16},sub:{color:'#BDB3AD',fontSize:12,marginTop:4},chev:{color:'#F5C66D',fontSize:28},grid:{paddingTop:12,paddingBottom:2,flexShrink:0},tileRow:{flexDirection:'row',justifyContent:'space-evenly',marginBottom:10,flexShrink:0},tile:{width:'31.8%',aspectRatio:1.06,borderRadius:23,borderWidth:1,alignItems:'center',justifyContent:'center',gap:3,marginBottom:11},tileFull:{flexShrink:0,borderRadius:18,borderWidth:1,overflow:'hidden',alignItems:'center',justifyContent:'center',backgroundColor:'#211B1C'},tileArt:{width:'74%',height:'74%',borderRadius:14,overflow:'hidden'},fullTileImage:{position:'absolute',top:0,left:0,width:'100%',height:'100%'},moduleIcon:{fontSize:43,fontWeight:'500',marginBottom:9},tileLabel:{position:'absolute',bottom:7,left:3,right:3,color:'#FFF8ED',fontSize:12,lineHeight:14,fontWeight:'700',textAlign:'center'},together:{backgroundColor:'#241C1B',borderColor:'#684B3D',borderWidth:1,borderRadius:22,padding:15,marginTop:8},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},sectionTitle:{color:'#F5C66D',fontSize:16,fontWeight:'700'},percent:{color:'#FFF8ED',fontSize:18,fontWeight:'700'},track:{height:8,backgroundColor:'#514039',borderRadius:9,marginTop:12,marginBottom:9,overflow:'hidden'},fill:{height:'100%',backgroundColor:'#F5C66D',borderRadius:9},taskRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:6},check:{width:20,height:20,borderRadius:10,borderWidth:1.5,borderColor:'#9A827A',color:'#100D0F',textAlign:'center',overflow:'hidden'},checked:{backgroundColor:'#F5C66D',borderColor:'#F5C66D',fontWeight:'800'},taskText:{color:'#FFF1DF',fontSize:14,flex:1},strike:{textDecorationLine:'line-through',color:'#BDB3AD'},due:{color:'#BDB3AD',fontSize:12},footnote:{textAlign:'center',color:'#8F8380',fontSize:11,marginVertical:18},nav:{height:68,borderTopWidth:1,borderColor:'#342B2A',backgroundColor:'#130F10',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingBottom:3},navItem:{flex:1,alignItems:'center',justifyContent:'center'},navIcon:{width:25,height:25,marginTop:2},navLabel:{color:'#BDB3AD',fontSize:10,marginTop:4},active:{color:'#F5C66D'},addIcon:{width:45,height:45,marginTop:-23,backgroundColor:'#F5C66D',borderRadius:24,alignItems:'center',justifyContent:'center',elevation:5,shadowColor:'#000',shadowOffset:{width:0,height:3},shadowOpacity:0.3,shadowRadius:5},addPlus:{color:'#271D15',fontSize:34,fontWeight:'300',lineHeight:40,marginTop:-3},modulePage:{paddingHorizontal:20,paddingTop:10,paddingBottom:30,flexGrow:1},moduleHead:{flexDirection:'row',alignItems:'center',height:76},back:{color:'#FFF8ED',fontSize:36,width:36},gear:{color:'#FFF8ED',fontSize:28,width:36,textAlign:'right'},moduleGlyph:{fontSize:28,color:'#F5C66D'},moduleHeading:{color:'#FFF8ED',fontSize:21,fontWeight:'700'},segment:{height:42,backgroundColor:'#2B2323',borderRadius:22,flexDirection:'row',alignItems:'center',padding:3,marginBottom:26},segmentItem:{flex:1,alignItems:'center',justifyContent:'center',height:35,borderRadius:18},segmentActive:{backgroundColor:'#F5C66D'},segmentText:{color:'#EEE3DB',fontSize:12},segmentTextActive:{color:'#211812',fontWeight:'700'},largeTitle:{fontSize:25,color:'#FFF8ED',fontWeight:'700',marginTop:6},detailCard:{backgroundColor:'#211B1C',borderWidth:1,borderColor:'#443735',borderRadius:18,padding:15,marginTop:12,flexDirection:'row',alignItems:'center',gap:12,minHeight:66},moneyCard:{backgroundColor:'#241D1D',borderWidth:1,borderColor:'#73553B',borderRadius:20,padding:20,marginTop:20},money:{color:'#FFF8ED',fontSize:32,fontWeight:'700',marginTop:8},stats:{flexDirection:'row',gap:10,marginTop:12},statCard:{flex:1,backgroundColor:'#211B1C',borderRadius:16,padding:15,borderWidth:1,borderColor:'#403333'},statValue:{color:'#FFF8ED',fontSize:16,fontWeight:'700',marginTop:9},calendar:{backgroundColor:'#211B1C',padding:18,borderRadius:19,marginTop:20,gap:19},dates:{color:'#FFF1DF',fontSize:14,lineHeight:25},goldButton:{height:48,borderRadius:24,backgroundColor:'#F5C66D',alignItems:'center',justifyContent:'center'},goldText:{color:'#211812',fontSize:16,fontWeight:'700'},outlineButton:{height:48,borderRadius:24,borderWidth:1,borderColor:'#68503D',alignItems:'center',justifyContent:'center',marginTop:18},modal:{...StyleSheet.absoluteFill,justifyContent:'flex-end'},scrim:{...StyleSheet.absoluteFill,backgroundColor:'#0009'},sheet:{backgroundColor:'#211B1C',borderTopLeftRadius:27,borderTopRightRadius:27,padding:22,paddingBottom:30,borderWidth:1,borderColor:'#594337'},handle:{width:42,height:4,borderRadius:3,backgroundColor:'#72605A',alignSelf:'center',marginBottom:20},quickGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginTop:15},quick:{width:'31%',height:78,borderRadius:15,backgroundColor:'#2D2424',alignItems:'center',justifyContent:'center',marginBottom:8},quickIcon:{fontSize:25,color:'#F5C66D'},label:{color:'#FFF8ED',fontSize:13,marginTop:12,marginBottom:7},inputRow:{flexDirection:'row',gap:8},input:{flex:1,height:46,borderRadius:13,backgroundColor:'#171314',paddingHorizontal:12,color:'#FFF8ED'},save:{backgroundColor:'#F5C66D',borderRadius:13,justifyContent:'center',paddingHorizontal:18},saveText:{color:'#211812',fontWeight:'700'}});


const polish = StyleSheet.create({
  content:{paddingHorizontal:18,paddingBottom:20},
  hero:{marginHorizontal:-18,overflow:'hidden',backgroundColor:'#1C1516'},
  heroContent:{paddingHorizontal:22,paddingTop:10,paddingBottom:4},
  heroPhoto:{opacity:0.9},
  brandRow:{flexDirection:'row',alignItems:'center',gap:12,height:44},
  brandLogo:{width:142,height:40},
  coupleAvatars:{flexDirection:'row',alignItems:'center'},
  avatarTap:{width:38,height:44,alignItems:'center',justifyContent:'center'},
  partnerAvatarTap:{marginLeft:-8},
  profileAvatar:{width:34,height:34,borderRadius:17,borderWidth:1.2,borderColor:'#ECC879',backgroundColor:'#53372A',alignItems:'center',justifyContent:'center'},
  partnerAvatar:{backgroundColor:'#542D40',borderColor:'#E8A6B6'},
  profileInitials:{color:'#FFF3DC',fontSize:12,fontWeight:'800'},
  profileAvatarLarge:{width:64,height:64,borderRadius:32,marginBottom:8},
  profileInitialsLarge:{fontSize:23},
  avatar:{width:56,height:36,overflow:'hidden',borderRadius:18},
  greeting:{marginTop:24,fontSize:26,lineHeight:34,color:'#FFF5E7',fontStyle:'italic'},
  imageOverlayText:{color:'#FFF7EB',textShadowColor:'#1A0E09D9',textShadowOffset:{width:0,height:1},textShadowRadius:4},imageOverlayHeart:{color:'#F5C66D'},
  tagline:{color:'#E8DAD0',fontSize:16,lineHeight:23,marginTop:2,marginBottom:22},
  weekCard:{marginTop:52,minHeight:62,borderRadius:18,borderColor:'#AD8755',borderWidth:1,overflow:'hidden',flexDirection:'row',alignItems:'center',paddingHorizontal:14,gap:12},
  weekTitle:{color:'#FFF6E9',fontWeight:'800',fontSize:16},
  weekIcon:{fontSize:28,color:'#EFC877'},
  grid:{paddingTop:34,paddingBottom:0,flexShrink:0},
  tileRow:{flexDirection:'row',justifyContent:'space-between',gap:10,marginBottom:10,flexShrink:0},
  extraTile:{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center'},extraTileIcon:{fontSize:54,fontWeight:'800',marginTop:-12},
  pageDots:{height:22,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},pageDot:{width:8,height:8,borderRadius:5,backgroundColor:'#685B50'},pageDotActive:{width:20,backgroundColor:'#F5CC78'},
  tileFull:{flexShrink:0,borderRadius:19,borderWidth:0.8,overflow:'hidden',backgroundColor:'#211B1C'},
  fullTileImage:{position:'absolute',top:0,left:0,width:'100%',height:'100%'},
  tileLabel:{position:'absolute',bottom:5,left:3,right:3,minHeight:28,textAlignVertical:'center',color:'#FFF7EA',fontSize:12,lineHeight:14,fontWeight:'800',textAlign:'center'},
  together:{borderColor:'#795C40',borderWidth:0.8,borderRadius:20,padding:14,marginTop:4,overflow:'hidden'},
  weeklyCardHint:{color:'#BBAFA5',fontSize:11,fontWeight:'700',textAlign:'right',marginTop:2},
  weeklyIntro:{color:'#DCCBC0',fontSize:15,fontWeight:'700',marginTop:8,marginBottom:14},
  weeklyProgress:{backgroundColor:'#2B231F',borderWidth:0.8,borderColor:'#705139',borderRadius:18,padding:16,marginBottom:22},
  weeklyProgressLabel:{color:'#F4CC7E',fontSize:14,fontWeight:'800'},
  weeklyListTitle:{color:'#FFF5E8',fontSize:18,fontWeight:'800',marginBottom:8},
  weeklyTask:{minHeight:70,backgroundColor:'#2B231F',borderWidth:0.8,borderColor:'#705139',borderRadius:16,paddingHorizontal:14,paddingVertical:11,marginTop:9,flexDirection:'row',alignItems:'center',gap:12},
  weeklyCheck:{width:25,height:25,borderRadius:13,justifyContent:'center',alignItems:'center'},
  weeklyTick:{color:'#24190F',fontSize:16,fontWeight:'900',lineHeight:20},
  weeklyTaskCopy:{flex:1},
  weeklyDue:{color:'#C4AC9D',fontSize:11,marginTop:4},
  weeklyTaskAction:{color:'#EBC477',fontSize:10,fontWeight:'800'},
  weeklyEmpty:{padding:18,borderRadius:16,backgroundColor:'#2B231F',marginTop:8},
  weeklyEmptyTitle:{color:'#FFF5E8',fontSize:15,fontWeight:'800'},
  sectionTitle:{color:'#F4CC7E',fontSize:15,fontWeight:'800'},
  percent:{color:'#FFF7ED',fontSize:17,fontWeight:'800'},
  track:{height:7,backgroundColor:'#514138',borderRadius:6,marginTop:10,marginBottom:7,overflow:'hidden'},
  taskRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:5},
  taskText:{color:'#FFF1DF',fontSize:13,lineHeight:19,flex:1},
  strike:{color:'#E7C77F',textDecorationLine:'none'},
  due:{color:'#BBAFA5',fontSize:11},
  nav:{height:70,borderTopWidth:1,borderColor:'#342B2A',backgroundColor:'#171210',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingBottom:2,overflow:'visible'},
  navBump:{position:'absolute',top:-20,left:'50%',marginLeft:-47,width:94,height:56,borderTopLeftRadius:47,borderTopRightRadius:47,backgroundColor:'#171210',borderTopWidth:1,borderColor:'#342B2A'},
  navIcon:{width:24,height:24,marginTop:2},navLabel:{color:'#E7DDD6',fontSize:11,fontWeight:'700',marginTop:4},active:{color:'#F5C66D'},
  addIcon:{width:62,height:62,marginTop:-37,marginBottom:-3,backgroundColor:'#292522',borderRadius:31,borderWidth:4,borderColor:'#FFF9F5',alignItems:'center',justifyContent:'center',shadowColor:'#342B24',shadowOffset:{width:0,height:3},shadowOpacity:0.24,shadowRadius:6,elevation:5},
  addGlyph:{width:22,height:22,alignItems:'center',justifyContent:'center'},
  addHorizontal:{position:'absolute',width:22,height:2.5,borderRadius:2,backgroundColor:'#FFFFFF'},
  addVertical:{position:'absolute',width:2.5,height:22,borderRadius:2,backgroundColor:'#FFFFFF'},
  moduleHead:{flexDirection:'row',alignItems:'center',minHeight:88,paddingBottom:14},
  moduleHeading:{color:'#FFF5E8',fontSize:22,fontWeight:'800'},
  segment:{height:38,backgroundColor:'#302620',borderWidth:0.8,borderColor:'#4E3D32',borderRadius:20,flexDirection:'row',alignItems:'center',padding:3,marginBottom:20},
  segmentItem:{flex:1,alignItems:'center',justifyContent:'center',height:30,borderRadius:16},
  segmentActive:{backgroundColor:'#F0C777'},
  detailCard:{backgroundColor:'#2B231F',borderWidth:0.8,borderColor:'#705139',borderRadius:16,padding:14,marginTop:12,flexDirection:'row',alignItems:'center',gap:12,minHeight:66},
  moneyCard:{backgroundColor:'#2B231F',borderWidth:0.8,borderColor:'#705139',borderRadius:18,padding:18,marginTop:18},
  goldButton:{height:46,borderRadius:24,borderWidth:1,borderColor:'#FFE4A5',backgroundColor:'#F0C475',alignItems:'center',justifyContent:'center'},
  goldText:{color:'#2A1D10',fontSize:15,fontWeight:'800'},
  debtOverview:{flexDirection:'row',alignItems:'center',justifyContent:'space-evenly',paddingVertical:16,marginBottom:8},
  debtRing:{width:150,height:150,borderRadius:75,borderWidth:10,borderColor:'#57463B',borderTopColor:'#F0C777',borderRightColor:'#F0C777',alignItems:'center',justifyContent:'center'},
  debtPercent:{fontSize:30,fontWeight:'800',color:'#FFF5E8'},
  debtValue:{fontSize:16,fontWeight:'800',color:'#FFF5E8',marginTop:2},
  sheetHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:8},
  sheetTitle:{color:'#FFF2E0',fontSize:20,fontWeight:'800'},
  taskComposerInput:{height:112,minHeight:112,backgroundColor:'#171314',borderWidth:1,borderColor:'#705139',borderRadius:14,paddingHorizontal:14,paddingTop:12,color:'#FFF8ED',fontSize:15,lineHeight:21},
  repeatModes:{flexDirection:'row',gap:7},repeatMode:{flex:1,minHeight:38,paddingHorizontal:5,borderRadius:12,borderWidth:1,borderColor:'#68503D',alignItems:'center',justifyContent:'center'},repeatModeActive:{backgroundColor:'#F0C777',borderColor:'#FFE4A5'},repeatModeText:{fontSize:11,color:'#E7DCD5',fontWeight:'700',textAlign:'center'},repeatModeTextActive:{color:'#2A1D10'},weekdayChoices:{flexDirection:'row',justifyContent:'space-between',marginTop:12},weekdayChoice:{width:36,height:36,borderRadius:18,borderWidth:1,borderColor:'#68503D',alignItems:'center',justifyContent:'center'},weekdayChoiceActive:{backgroundColor:'#F0C777',borderColor:'#FFE4A5'},weekdayChoiceText:{color:'#E7DCD5',fontSize:12,fontWeight:'700'},weekdayChoiceTextActive:{color:'#2A1D10'},
  repeatError:{color:'#F4A4AA',fontSize:12,marginTop:8},
  close:{color:'#DDC9CC',fontSize:27},
});
const s = {...baseStyles,...polish};
