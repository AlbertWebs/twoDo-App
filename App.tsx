import React, { useEffect, useMemo, useState } from 'react';
import { Alert, AppState, Image, ImageBackground, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import CalendarScreen from './src/CalendarScreen';
import { AppText as Text, AppTextInput as TextInput } from './src/typography';
import { Nunito_200ExtraLight, Nunito_300Light, Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black, Nunito_400Regular_Italic } from '@expo-google-fonts/nunito';
import { ApiError, ApiProfile, ApiTask, ApiUser, createTask, getAccount, getTasks, restoreToken, setTaskCompleted, signIn, signOut, signUp } from './src/api';

type Task = { id?: string; title: string; done: boolean; due: string };
const modules = [
  { name: 'Tasks', label: 'Tasks', icon: '☷', art: require('./assets/sharp-icons/tasks.png'), color: '#E8A36E' }, { name: 'Calendar', label: 'Calendar', icon: '▦', art: require('./assets/sharp-icons/calendar.png'), color: '#68BDE8' }, { name: 'Budget', label: 'Budget', icon: '◉', art: require('./assets/sharp-icons/budget.png'), color: '#F4C45E' },
  { name: 'Debt Tracker', label: 'Debt Tracker', icon: '◉', art: require('./assets/sharp-icons/debt.png'), color: '#55C9A4' }, { name: 'Spiritual', label: 'Spiritual', icon: '✧', art: require('./assets/sharp-icons/spiritual.png'), color: '#B99AE8' }, { name: 'Meal Planner', label: 'Meal Planner', icon: '♨', art: require('./assets/sharp-icons/meals.png'), color: '#F19150' },
  { name: 'Wellness', label: 'Wellness & Health', icon: '♡', art: require('./assets/sharp-icons/wellness.png'), color: '#75D3A7' }, { name: 'Travel', label: 'Travel Planner', icon: '➤', art: require('./assets/sharp-icons/travel.png'), color: '#65BCEB' }, { name: 'Intimacy', label: 'Sex Planner', icon: '♡', art: require('./assets/sharp-icons/intimacy.png'), color: '#EC659A' },
];
const bottomNav = [
  { label: 'Home', icon: require('./assets/navigation/home.png') },
  { label: 'Goals', icon: require('./assets/navigation/goals.png') },
  { label: 'Add' },
  { label: 'Messages', icon: require('./assets/navigation/messages.png') },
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
  const [fontsLoaded] = useFonts({ Nunito_200ExtraLight, Nunito_300Light, Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black, Nunito_400Regular_Italic });
  const [tab, setTab] = useState('Home');
  const [profileTarget, setProfileTarget] = useState<'self'|'partner'>('self');
  const [section, setSection] = useState('');
  const [tasks, setTasks] = useState(initialTasks);
  const [newTask, setNewTask] = useState('');
  const [showComposer, setShowComposer] = useState(false);
  const [calendarAddRequest, setCalendarAddRequest] = useState(0);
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
  const openProfile = (target: 'self'|'partner') => { setProfileTarget(target); setTab('Profile'); setSection(''); };
  const handleAuth = async (mode: 'login'|'register', name: string, email: string, password: string) => {
    const result = mode === 'login' ? await signIn(email, password) : await signUp(name, email, password);
    setSessionToken(result.token); setAccount(result.user); setApiMessage('');
    try { setTasks((await getTasks()).map(fromApiTask)); }
    catch (error) { setApiMessage(error instanceof ApiError ? error.message : 'Signed in, but tasks could not be refreshed.'); }
  };
  const handleSignOut = async () => {
    try { await signOut(); } finally { setSessionToken(null); setAccount(null); setTasks(initialTasks); setApiMessage(''); }
  };
  const addTask = async () => {
    if (!newTask.trim()) return;
    const title = newTask.trim();
    if (sessionToken) {
      try { const task = await createTask(title); setTasks(current => [...current, fromApiTask(task)]); }
      catch (error) { Alert.alert('Could not save task', error instanceof ApiError ? error.message : 'Check your connection and try again.'); return; }
    } else {
      setTasks(current => [...current, { title, done: false, due: 'Today' }]);
    }
    setNewTask(''); setShowComposer(false); setSection('Tasks');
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
  return <SafeAreaView style={s.safe}><StatusBar barStyle="light-content" />
    {booting ? <View style={accountStyles.loading}><Text style={s.sub}>Bringing your shared space into sync…</Text></View> : tab === 'Home' && !section ? <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={[s.hero,{minHeight:screenHeight < 780 ? 210 : 232}]}>
        <Image source={require('./assets/romantic-sunset-hero.png')} style={[s.heroPhoto,{position:'absolute',top:0,left:0,width:'100%',height:'100%'}]} resizeMode="cover" accessible={false} />
        <LinearGradient pointerEvents="none" colors={['#15121755','#100D0F18','#100D0F']} locations={[0,0.5,1]} style={StyleSheet.absoluteFill}/>
        <View style={s.heroContent}>
        <View style={s.brandRow}><Image source={require('./assets/wordmark.png')} style={s.brandLogo} resizeMode="contain" accessibilityLabel="TwoDo"/><View style={{flex:1}}/><View style={s.coupleAvatars}><TouchableOpacity accessibilityRole="button" accessibilityLabel={account ? `Your profile, ${account.name}` : 'Sign in to your profile'} style={s.avatarTap} onPress={()=>openProfile('self')}><ProfileAvatar profile={account} /></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel={account?.partner ? `Partner profile, ${account.partner.name}` : 'Partner profile, not connected'} style={[s.avatarTap,s.partnerAvatarTap]} onPress={()=>openProfile('partner')}><ProfileAvatar profile={account?.partner} partner /></TouchableOpacity></View><TouchableOpacity onPress={() => Alert.alert('You’re all caught up', 'New updates from your partner will appear here.')}><Image source={require('./assets/bell-outline.png')} style={s.bellIcon} accessibilityLabel="Notifications"/></TouchableOpacity></View>
        <Text style={s.greeting}>Good evening! <Text style={s.heart}>♡</Text></Text><Text style={s.tagline}>You & Me, in Sync.</Text>
        <TouchableOpacity activeOpacity={0.85} style={s.weekCard} onPress={() => openModule('Calendar')}><LinearGradient colors={['#49392DDF','#2B2421F0']} style={StyleSheet.absoluteFill}/><Text style={s.weekIcon}>▦</Text><View style={{flex:1}}><Text style={s.weekTitle}>Our Week</Text><Text style={s.sub}>4 tasks  ·  2 reminders  ·  1 date night</Text></View><Text style={s.chev}>›</Text></TouchableOpacity>
        </View>
      </View>
      <View style={s.grid}>{[0, 3, 6].map(start => <View key={start} style={s.tileRow}>{modules.slice(start, start + 3).map((m,i) => <TouchableOpacity key={`${m.label}-${i}`} accessibilityRole="button" accessibilityLabel={m.label} style={[s.tileFull,{width:tileSize,height:tileSize,borderColor:'#B99561'}]} onPress={()=>openModule(m.name)}><Image source={m.art} style={s.fullTileImage} resizeMode="contain" accessible={false}/><Text numberOfLines={2} style={s.tileLabel}>{m.label === 'Wellness & Health' ? 'Wellness &\nHealth' : m.label === 'Travel Planner' ? 'Travel\nPlanner' : m.label}</Text></TouchableOpacity>)}</View>)}</View>
      <View style={s.together}><LinearGradient colors={['#362B25','#211B19']} style={StyleSheet.absoluteFill}/><View style={s.row}><Text style={s.sectionTitle}>◎  This Week Together</Text><Text style={s.percent}>{progress}%</Text></View><View style={s.track}><View style={[s.fill,{width:`${progress}%`}]} /></View>{tasks.slice(0,3).map((t,i)=><TouchableOpacity key={`${t.title}-${i}`} onPress={()=>toggleTask(i)} style={s.taskRow}><Text style={[s.check,t.done&&s.checked]}>{t.done?'✓':''}</Text><Text style={[s.taskText,t.done&&s.strike]}>{t.title}</Text><Text style={s.due}>{t.due}</Text></TouchableOpacity>)}</View>
    </ScrollView> : tab === 'Home' && section === 'Calendar' ? <CalendarScreen key={account?.id ?? 'guest'} accountId={account?.id} onBack={()=>setSection('')} addRequest={calendarAddRequest}/> : tab === 'Home' ? <ModuleScreen name={section} accent={selected?.color ?? '#F5C66D'} tasks={tasks} onToggle={toggleTask} onBack={()=>setSection('')} onAdd={()=>setShowComposer(true)} /> : tab === 'Profile' && profileTarget === 'partner' && account ? <PartnerProfileScreen partner={account.partner} onBack={()=>setTab('Home')} /> : tab === 'Profile' ? <AccountScreen account={account} message={apiMessage} onSignIn={submitAuth} onSignOut={handleSignOut} /> : <OtherScreen tab={tab} onAdd={()=>setShowComposer(true)} onBack={()=>setTab('Home')} />}
    <View style={s.nav}>{bottomNav.map(item=><TouchableOpacity key={item.label} style={s.navItem} accessibilityRole="button" accessibilityLabel={item.label} onPress={()=>item.label==='Add'?(tab==='Home'&&section==='Calendar'?setCalendarAddRequest(value=>value+1):setShowComposer(true)):item.label==='Profile'?openProfile('self'):(setTab(item.label),setSection(''))}>{item.label==='Add'?<View style={s.addIcon}><LinearGradient colors={['#FFE4A0','#F2C56F','#DCA64D']} locations={[0,0.55,1]} start={{x:0.2,y:0}} end={{x:0.8,y:1}} style={s.addFace}><View pointerEvents="none" style={s.addGlyph}><View style={s.addHorizontal}/><View style={s.addVertical}/></View></LinearGradient></View>:<Image source={item.icon} style={[s.navIcon,{tintColor:item.label===tab?'#F5C66D':'#E7DDD6'}]} resizeMode="contain" accessible={false}/>}<Text style={[s.navLabel,item.label===tab&&s.active]}>{item.label}</Text></TouchableOpacity>)}</View>
    {showComposer&&<View style={s.modal}><TouchableOpacity style={s.scrim} onPress={()=>setShowComposer(false)}/><View style={s.sheet}><View style={s.handle}/><Text style={s.sectionTitle}>Make something happen</Text><Text style={s.sub}>A little planning goes a long way.</Text><View style={s.quickGrid}>{['Task','Event','Expense','Shopping','Meal','Reminder'].map((x,i)=><TouchableOpacity key={x} style={s.quick} onPress={()=>{if(x==='Event'){setTab('Home');setSection('Calendar');setCalendarAddRequest(value=>value+1);setShowComposer(false);return;}if(x==='Task'){setSection('Tasks')}else{setSection(x==='Expense'?'Budget':x==='Event'?'Calendar':x==='Shopping'?'Shopping':'Meal Planner')}setShowComposer(false);if(x!=='Task')Alert.alert(x,'This space is ready for you to add details.')}}><Text style={s.quickIcon}>{['☷','▦','◉','⌑','♨','♧'][i]}</Text><Text style={s.sub}>{x}</Text></TouchableOpacity>)}</View><Text style={s.label}>Quick task</Text><View style={s.inputRow}><TextInput value={newTask} onChangeText={setNewTask} placeholder="What should you do together?" placeholderTextColor="#8F8380" style={s.input}/><TouchableOpacity onPress={addTask} style={s.save}><Text style={s.saveText}>Add</Text></TouchableOpacity></View></View></View>}
  </SafeAreaView>;
}

function profileInitials(profile?: ApiProfile | null) {
  return profile?.name.trim().split(/\s+/).slice(0,2).map(part => Array.from(part)[0] ?? '').join('').toUpperCase() || '?';
}
function ProfileAvatar({profile,partner=false,large=false}:{profile?:ApiProfile|null;partner?:boolean;large?:boolean}) {
  return <View style={[s.profileAvatar,partner&&s.partnerAvatar,large&&s.profileAvatarLarge]}><Text style={[s.profileInitials,large&&s.profileInitialsLarge]}>{profile ? profileInitials(profile) : partner ? '♡' : '?'}</Text></View>;
}
function PartnerProfileScreen({partner,onBack}:{partner?:ApiProfile|null;onBack:()=>void}) {
  return <ScrollView contentContainerStyle={s.modulePage}><View style={s.moduleHead}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to home" onPress={onBack}><Text style={s.back}>‹</Text></TouchableOpacity><Text style={[s.moduleHeading,{flex:1,textAlign:'center'}]}>Your partner</Text><View style={{width:36}}/></View><View style={accountStyles.accountHero}><ProfileAvatar profile={partner} partner large/><Text style={[accountStyles.accountName,{marginTop:14}]}>{partner?.name ?? 'No partner connected yet'}</Text><Text style={[s.sub,{textAlign:'center'}]}>{partner ? 'Sharing your TwoDo workspace' : 'Your partner’s profile will appear here once they join your shared workspace.'}</Text></View></ScrollView>;
}

function ModuleScreen({name,accent,tasks,onToggle,onBack,onAdd}:{name:string;accent:string;tasks:Task[];onToggle:(i:number)=>void;onBack:()=>void;onAdd:()=>void}) {
  const isTask=name==='Tasks';
  const tabs = isTask ? ['Today','Upcoming','Completed'] : name==='Debt Tracker' ? ['Overview','Debts','Reminders'] : name==='Spiritual' ? ['Today','Verses','Journal'] : name==='Meal Planner' ? ['This Week','Recipes','Grocery List'] : name==='Intimacy' ? ['Play','Schedule','Ideas'] : ['Overview','Plans','Saved'];
  const [filter,setFilter]=useState(tabs[0]);
  useEffect(()=>setFilter(tabs[0]),[name]);
  return <ScrollView contentContainerStyle={s.modulePage}>
    <View style={s.moduleHead}><TouchableOpacity onPress={onBack}><Text style={s.back}>‹</Text></TouchableOpacity><View style={{flex:1,alignItems:'center'}}><Text style={[s.moduleGlyph,{color:accent}]}>{modules.find(m=>m.name===name)?.icon??'◎'}</Text><Text style={s.moduleHeading}>{name==='Intimacy'?'Sex Planner':name}</Text></View><TouchableOpacity onPress={onAdd}><Text style={s.gear}>＋</Text></TouchableOpacity></View>
    <View style={s.segment}>{tabs.map(f=><TouchableOpacity onPress={()=>setFilter(f)} key={f} style={[s.segmentItem,filter===f&&s.segmentActive]}><Text style={[s.segmentText,filter===f&&s.segmentTextActive]}>{f}</Text></TouchableOpacity>)}</View>
    {isTask?<><Text style={s.largeTitle}>Our tasks</Text><Text style={s.sub}>Small steps, taken together.</Text>{tasks.map((t,i)=><TouchableOpacity key={`${t.title}-${i}`} style={s.detailCard} onPress={()=>onToggle(i)}><Text style={[s.check,t.done&&s.checked]}>{t.done?'✓':''}</Text><View style={{flex:1}}><Text style={[s.taskText,t.done&&s.strike]}>{t.title}</Text><Text style={s.sub}>Shared · {t.due}</Text></View><Text style={{color:accent}}>›</Text></TouchableOpacity>)}</>:<>
      {name==='Debt Tracker'?<><View style={s.debtOverview}><View style={s.debtRing}><Text style={s.debtPercent}>42%</Text><Text style={s.sub}>Paid off</Text></View><View style={{gap:14}}><View><Text style={s.sub}>Total debt</Text><Text style={s.debtValue}>KES 96,000</Text></View><View><Text style={s.sub}>Paid</Text><Text style={s.debtValue}>KES 40,320</Text></View><View><Text style={s.sub}>Remaining</Text><Text style={s.debtValue}>KES 55,680</Text></View></View></View><Detail label="Next payment" note="Car loan · Reminder on" accent={accent}/><TouchableOpacity style={[s.goldButton,{marginTop:16}]} onPress={onAdd}><Text style={s.goldText}>＋  Make a payment</Text></TouchableOpacity><View style={s.moneyCard}><Text style={s.sectionTitle}>Our progress</Text><Text style={s.sub}>Every payment brings us closer.</Text><View style={s.track}><View style={[s.fill,{width:'42%'}]}/></View></View></>:name==='Budget'?<><Text style={s.largeTitle}>Our money, in sync</Text><View style={s.moneyCard}><Text style={s.sub}>MONTHLY SPENDING</Text><Text style={s.money}>KES 48,250</Text><Text style={s.sub}>of KES 80,000 planned</Text><View style={s.track}><View style={[s.fill,{width:'60%'}]}/></View></View><View style={s.stats}><View style={s.statCard}><Text style={s.sub}>SAVINGS</Text><Text style={s.statValue}>KES 12,400</Text></View><View style={s.statCard}><Text style={s.sub}>DEBT LEFT</Text><Text style={s.statValue}>KES 96,000</Text></View></View><Text style={s.sectionTitle}>Debt Tracker</Text><View style={s.detailCard}><Text style={s.moduleGlyph}>◉</Text><View style={{flex:1}}><Text style={s.taskText}>Car loan</Text><Text style={s.sub}>KES 24,000 paid · 42% complete</Text></View><Text style={{color:accent}}>›</Text></View></>:name==='Intimacy'?<><Text style={s.largeTitle}>Ready to turn up the connection?</Text><Text style={s.sub}>A gentle invitation. Always on your terms.</Text><TouchableOpacity style={[s.goldButton,{marginTop:24}]} onPress={()=>Alert.alert('Ping your partner','Choose a message: Thinking about you · Can we make time for us tonight? · Surprise me',[{text:'Cancel',style:'cancel'},{text:'Thinking about you',onPress:()=>Alert.alert('Sent','Your partner will see your message when they’re ready.') }])}><Text style={s.goldText}>♡  Ping Partner</Text></TouchableOpacity><View style={s.stats}><Detail label="Flirty ping" note="A playful nudge" accent={accent}/><Detail label="Plan a night" note="Choose another time" accent={accent}/></View><View style={s.moneyCard}><Text style={s.taskText}>Privacy comes first</Text><Text style={s.sub}>Pings are discreet. Your partner can respond whenever they feel comfortable.</Text></View></>:<><Text style={s.largeTitle}>{sectionTitle(name)}</Text><Text style={s.sub}>Build your rhythm, one shared moment at a time.</Text><View style={s.moneyCard}><Text style={s.taskText}>{name==='Spiritual'?'A moment to reflect':name==='Meal Planner'?'Today’s meals':name==='Shopping'?'Shared shopping list':name==='Travel'?'Your next adventure':'Your shared rhythm'}</Text><Text style={s.sub}>{name==='Spiritual'?'“A cord of three strands is not quickly broken.”  ·  Ecclesiastes 4:12':name==='Meal Planner'?'Breakfast · Lunch · Dinner':name==='Travel'?'Plan a trip you’ll remember together.':'Add something and keep each other in the loop.'}</Text><TouchableOpacity onPress={()=>Alert.alert('Saved','Your shared plan has been updated.')} style={[s.goldButton,{marginTop:18}]}><Text style={s.goldText}>＋  Add to {name}</Text></TouchableOpacity></View><Detail label="This week together" note="A little progress, every day" accent={accent}/><Detail label="Share with your partner" note="Keep the good things in sync" accent={accent}/></>}
      <TouchableOpacity style={s.outlineButton} onPress={onAdd}><Text style={{color:accent,fontWeight:'700'}}>＋  Add a new {name==='Budget'?'item':name==='Calendar'?'event':'plan'}</Text></TouchableOpacity>
    </>}
  </ScrollView>
}
function Detail({label,note,accent}:{label:string;note:string;accent:string}){return <View style={s.detailCard}><Text style={[s.moduleGlyph,{color:accent}]}>✧</Text><View style={{flex:1}}><Text style={s.taskText}>{label}</Text><Text style={s.sub}>{note}</Text></View><Text style={{color:accent}}>›</Text></View>}
const accountStyles = StyleSheet.create({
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
  errorText:{color:'#FF9C9F',fontSize:12,marginTop:10,lineHeight:18},authNote:{color:'#918681',fontSize:11,lineHeight:17,textAlign:'center',marginTop:15},
  signOutText:{color:'#E99B91',fontSize:13,fontWeight:'700'},loading:{flex:1,alignItems:'center',justifyContent:'center'},
});
function fromApiTask(task: ApiTask): Task { return { id: task.id, title: task.title, done: task.status === 'completed', due: task.due_at ? new Date(task.due_at).toLocaleDateString() : 'No date' }; }
function sectionTitle(name:string){return name==='Wellness'?'Feel good together':name==='Meal Planner'?'Meals for the week':name==='Shopping'?'Our shopping':name==='Spiritual'?'Grow together in faith':name==='Travel'?'Make room for adventure':name}
function AccountScreen({account,message,onSignIn,onSignOut}:{account:ApiUser|null;message:string;onSignIn:(mode:'login'|'register',name:string,email:string,password:string)=>Promise<void>;onSignOut:()=>Promise<void>}){
  const [mode,setMode]=useState<'login'|'register'>('login');const [name,setName]=useState('');const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [error,setError]=useState(message);const [busy,setBusy]=useState(false);
  useEffect(()=>setError(message),[message]);
  if(account)return <ScrollView contentContainerStyle={s.modulePage}><View style={s.moduleHead}><View style={{width:36}}/><Text style={[s.moduleHeading,{flex:1,textAlign:'center'}]}>Your profile</Text><View style={{width:36}}/></View><View style={accountStyles.accountHero}><ProfileAvatar profile={account} large/><Text style={accountStyles.accountName}>{account.name}</Text><Text style={s.sub}>{account.email}</Text><View style={accountStyles.connected}><View style={accountStyles.connectedDot}/><Text style={accountStyles.connectedText}>Connected to your TwoDo account</Text></View></View><Text style={s.sectionTitle}>Account & workspace</Text><Detail label="Shared workspace" note={account.couple_id ? `ID · ${account.couple_id.slice(0,8)}…` : 'Your couple space'} accent="#F5C66D"/><Detail label="Shared tasks" note="Your tasks sync with your account" accent="#F5C66D"/>{error?<Text style={accountStyles.errorText}>{error}</Text>:null}<TouchableOpacity style={s.outlineButton} onPress={async()=>{setBusy(true);try{await onSignOut()}finally{setBusy(false)}}} disabled={busy}><Text style={accountStyles.signOutText}>{busy?'Signing out…':'Sign out'}</Text></TouchableOpacity></ScrollView>;
  return <ScrollView contentContainerStyle={s.modulePage}><View style={s.moduleHead}><View style={{width:36}}/><Text style={[s.moduleHeading,{flex:1,textAlign:'center'}]}>Your profile</Text><View style={{width:36}}/></View><View style={accountStyles.accountHero}><Image source={require('./assets/wordmark.png')} style={s.accountLogo} resizeMode="contain" accessibilityLabel="TwoDo"/><Text style={accountStyles.accountName}>Your plans, in sync.</Text><Text style={s.sub}>Sign in to share tasks across your devices.</Text></View><View style={accountStyles.authSegment}>{(['login','register'] as const).map(item=><TouchableOpacity key={item} style={[accountStyles.authTab,mode===item&&accountStyles.authTabActive]} onPress={()=>{setMode(item);setError('')}}><Text style={[accountStyles.authTabText,mode===item&&accountStyles.authTabTextActive]}>{item==='login'?'Sign in':'Create account'}</Text></TouchableOpacity>)}</View>{mode==='register'?<><Text style={accountStyles.formLabel}>Your name</Text><TextInput value={name} onChangeText={setName} placeholder="Name" placeholderTextColor="#8F8380" style={accountStyles.authInput} autoCapitalize="words"/></>:null}<Text style={accountStyles.formLabel}>Email</Text><TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#8F8380" style={accountStyles.authInput} keyboardType="email-address" autoCapitalize="none" autoComplete="email"/><Text style={accountStyles.formLabel}>Password</Text><TextInput value={password} onChangeText={setPassword} placeholder={mode==='register'?'At least 10 characters':'Your password'} placeholderTextColor="#8F8380" style={accountStyles.authInput} secureTextEntry autoComplete={mode==='register'?'new-password':'current-password'}/>{error?<Text style={accountStyles.errorText}>{error}</Text>:null}<TouchableOpacity style={[s.goldButton,{marginTop:18}]} disabled={busy} onPress={async()=>{setError('');if(mode==='register'&&!name.trim()){setError('Please enter your name.');return}if(!email.trim()||!password){setError('Enter your email and password.');return}setBusy(true);try{await onSignIn(mode,name.trim(),email.trim(),password)}catch(e){setError(e instanceof Error?e.message:'Could not connect.')}finally{setBusy(false)}}}><Text style={s.goldText}>{busy?'Connecting…':mode==='login'?'Sign in securely':'Create my account'}</Text></TouchableOpacity><Text style={accountStyles.authNote}>Your password is sent over your configured API connection. Tokens are stored in the device secure store.</Text></ScrollView>;
}
function OtherScreen({tab,onAdd,onBack}:{tab:string;onAdd:()=>void;onBack:()=>void}){return <View style={s.modulePage}><View style={s.moduleHead}><TouchableOpacity onPress={onBack}><Text style={s.back}>‹</Text></TouchableOpacity><Text style={[s.moduleHeading,{flex:1,textAlign:'center'}]}>{tab==='Goals'?'Our shared goals':tab==='Messages'?'Messages':'Your profile'}</Text><View style={{width:36}}/></View><Text style={s.largeTitle}>{tab==='Goals'?'Grow toward something together':tab==='Messages'?'A little hello goes a long way':'You & Me, in Sync.'}</Text><Text style={s.sub}>{tab==='Goals'?'Dream it, plan it, celebrate every step.':tab==='Messages'?'Your private space for the everyday moments.':'Your shared life, just the way you like it.'}</Text>{(tab==='Goals'?['Save for our holiday','Move our bodies 3 times a week','Make time for date night']:tab==='Messages'?['Alex','Jordan']:['Couple profile','Notifications','Privacy & security','Appearance','Currency · KES']).map((x,i)=><Detail key={x} label={x} note={tab==='Goals'?`${i===0?'32%':i===1?'2 of 3':'This Friday'} · Shared goal`:'Manage your shared preferences'} accent="#F5C66D"/>)}<TouchableOpacity style={[s.goldButton,{marginTop:24}]} onPress={tab==='Messages'?()=>Alert.alert('Messages','Messaging will be available when you connect your partner.'):onAdd}><Text style={s.goldText}>{tab==='Messages'?'＋  Start a conversation':'＋  Add new'}</Text></TouchableOpacity></View>}

const baseStyles=StyleSheet.create({safe:{flex:1,backgroundColor:'#100D0F',paddingTop:Platform.OS==='android'?(StatusBar.currentHeight??24):0},topline:{height:32,paddingHorizontal:25,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},time:{color:'#FFF8ED',fontSize:13,fontWeight:'600'},status:{color:'#FFF8ED',fontSize:12},content:{paddingHorizontal:18,paddingBottom:24},hero:{marginHorizontal:-18,paddingHorizontal:22,paddingTop:12,paddingBottom:22,minHeight:220,borderBottomLeftRadius:28,borderBottomRightRadius:28,backgroundColor:'#211719',overflow:'hidden'},heroPhoto:{opacity:0.94},heroShade:{...StyleSheet.absoluteFill,backgroundColor:'rgba(16,13,15,0.18)'},brandRow:{flexDirection:'row',alignItems:'center',gap:14},brandLogo:{width:132,height:38},accountLogo:{width:210,height:62,alignSelf:'center',marginBottom:10},brand:{fontSize:35,fontWeight:'700',color:'#FFF0D8',letterSpacing:-1,flex:1},heart:{color:'#F5C66D'},avatar:{width:62,height:40,overflow:'hidden'},avatarPhoto:{width:'100%',height:'100%'},bellIcon:{width:27,height:30,resizeMode:'contain'},greeting:{marginTop:20,fontSize:27,color:'#FFF4EA',fontStyle:'italic'},tagline:{color:'#DED2CB',fontSize:17,marginTop:3,marginBottom:14},weekCard:{minHeight:64,borderRadius:20,borderColor:'#B89670',borderWidth:1,backgroundColor:'#332522',flexDirection:'row',alignItems:'center',paddingHorizontal:15,gap:12},weekIcon:{fontSize:30,color:'#F5C66D'},weekTitle:{color:'#FFF8ED',fontWeight:'700',fontSize:16},sub:{color:'#BDB3AD',fontSize:12,marginTop:4},chev:{color:'#F5C66D',fontSize:28},grid:{paddingTop:12,paddingBottom:2,flexShrink:0},tileRow:{flexDirection:'row',justifyContent:'space-evenly',marginBottom:10,flexShrink:0},tile:{width:'31.8%',aspectRatio:1.06,borderRadius:23,borderWidth:1,alignItems:'center',justifyContent:'center',gap:3,marginBottom:11},tileFull:{flexShrink:0,borderRadius:18,borderWidth:1,overflow:'hidden',alignItems:'center',justifyContent:'center',backgroundColor:'#211B1C'},tileArt:{width:'74%',height:'74%',borderRadius:14,overflow:'hidden'},fullTileImage:{position:'absolute',top:0,left:0,width:'100%',height:'100%'},moduleIcon:{fontSize:43,fontWeight:'500',marginBottom:9},tileLabel:{position:'absolute',bottom:7,left:3,right:3,color:'#FFF8ED',fontSize:12,lineHeight:14,fontWeight:'700',textAlign:'center'},together:{backgroundColor:'#241C1B',borderColor:'#684B3D',borderWidth:1,borderRadius:22,padding:15,marginTop:8},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},sectionTitle:{color:'#F5C66D',fontSize:16,fontWeight:'700'},percent:{color:'#FFF8ED',fontSize:18,fontWeight:'700'},track:{height:8,backgroundColor:'#514039',borderRadius:9,marginTop:12,marginBottom:9,overflow:'hidden'},fill:{height:'100%',backgroundColor:'#F5C66D',borderRadius:9},taskRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:6},check:{width:20,height:20,borderRadius:10,borderWidth:1.5,borderColor:'#9A827A',color:'#100D0F',textAlign:'center',overflow:'hidden'},checked:{backgroundColor:'#F5C66D',borderColor:'#F5C66D',fontWeight:'800'},taskText:{color:'#FFF1DF',fontSize:14,flex:1},strike:{textDecorationLine:'line-through',color:'#BDB3AD'},due:{color:'#BDB3AD',fontSize:12},footnote:{textAlign:'center',color:'#8F8380',fontSize:11,marginVertical:18},nav:{height:68,borderTopWidth:1,borderColor:'#342B2A',backgroundColor:'#130F10',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingBottom:3},navItem:{flex:1,alignItems:'center',justifyContent:'center'},navIcon:{width:25,height:25,marginTop:2},navLabel:{color:'#BDB3AD',fontSize:10,marginTop:4},active:{color:'#F5C66D'},addIcon:{width:45,height:45,marginTop:-23,backgroundColor:'#F5C66D',borderRadius:24,alignItems:'center',justifyContent:'center',elevation:5,shadowColor:'#000',shadowOffset:{width:0,height:3},shadowOpacity:0.3,shadowRadius:5},addPlus:{color:'#271D15',fontSize:34,fontWeight:'300',lineHeight:40,marginTop:-3},modulePage:{paddingHorizontal:20,paddingTop:10,paddingBottom:30,flexGrow:1},moduleHead:{flexDirection:'row',alignItems:'center',height:76},back:{color:'#FFF8ED',fontSize:36,width:36},gear:{color:'#FFF8ED',fontSize:28,width:36,textAlign:'right'},moduleGlyph:{fontSize:28,color:'#F5C66D'},moduleHeading:{color:'#FFF8ED',fontSize:21,fontWeight:'700'},segment:{height:42,backgroundColor:'#2B2323',borderRadius:22,flexDirection:'row',alignItems:'center',padding:3,marginBottom:26},segmentItem:{flex:1,alignItems:'center',justifyContent:'center',height:35,borderRadius:18},segmentActive:{backgroundColor:'#F5C66D'},segmentText:{color:'#EEE3DB',fontSize:12},segmentTextActive:{color:'#211812',fontWeight:'700'},largeTitle:{fontSize:25,color:'#FFF8ED',fontWeight:'700',marginTop:6},detailCard:{backgroundColor:'#211B1C',borderWidth:1,borderColor:'#443735',borderRadius:18,padding:15,marginTop:12,flexDirection:'row',alignItems:'center',gap:12,minHeight:66},moneyCard:{backgroundColor:'#241D1D',borderWidth:1,borderColor:'#73553B',borderRadius:20,padding:20,marginTop:20},money:{color:'#FFF8ED',fontSize:32,fontWeight:'700',marginTop:8},stats:{flexDirection:'row',gap:10,marginTop:12},statCard:{flex:1,backgroundColor:'#211B1C',borderRadius:16,padding:15,borderWidth:1,borderColor:'#403333'},statValue:{color:'#FFF8ED',fontSize:16,fontWeight:'700',marginTop:9},calendar:{backgroundColor:'#211B1C',padding:18,borderRadius:19,marginTop:20,gap:19},dates:{color:'#FFF1DF',fontSize:14,lineHeight:25},goldButton:{height:48,borderRadius:24,backgroundColor:'#F5C66D',alignItems:'center',justifyContent:'center'},goldText:{color:'#211812',fontSize:16,fontWeight:'700'},outlineButton:{height:48,borderRadius:24,borderWidth:1,borderColor:'#68503D',alignItems:'center',justifyContent:'center',marginTop:18},modal:{...StyleSheet.absoluteFill,justifyContent:'flex-end'},scrim:{...StyleSheet.absoluteFill,backgroundColor:'#0009'},sheet:{backgroundColor:'#211B1C',borderTopLeftRadius:27,borderTopRightRadius:27,padding:22,paddingBottom:30,borderWidth:1,borderColor:'#594337'},handle:{width:42,height:4,borderRadius:3,backgroundColor:'#72605A',alignSelf:'center',marginBottom:20},quickGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginTop:15},quick:{width:'31%',height:78,borderRadius:15,backgroundColor:'#2D2424',alignItems:'center',justifyContent:'center',marginBottom:8},quickIcon:{fontSize:25,color:'#F5C66D'},label:{color:'#FFF8ED',fontSize:13,marginTop:12,marginBottom:7},inputRow:{flexDirection:'row',gap:8},input:{flex:1,height:46,borderRadius:13,backgroundColor:'#171314',paddingHorizontal:12,color:'#FFF8ED'},save:{backgroundColor:'#F5C66D',borderRadius:13,justifyContent:'center',paddingHorizontal:18},saveText:{color:'#211812',fontWeight:'700'}});


const polish = StyleSheet.create({
  content:{paddingHorizontal:18,paddingBottom:20},
  hero:{marginHorizontal:-18,overflow:'hidden',backgroundColor:'#1C1516'},
  heroContent:{paddingHorizontal:22,paddingTop:10,paddingBottom:14},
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
  tagline:{color:'#E8DAD0',fontSize:16,lineHeight:23,marginTop:2,marginBottom:22},
  weekCard:{marginTop:32,minHeight:62,borderRadius:18,borderColor:'#AD8755',borderWidth:1,overflow:'hidden',flexDirection:'row',alignItems:'center',paddingHorizontal:14,gap:12},
  weekTitle:{color:'#FFF6E9',fontWeight:'800',fontSize:16},
  weekIcon:{fontSize:28,color:'#EFC877'},
  grid:{paddingTop:10,paddingBottom:0,flexShrink:0},
  tileRow:{flexDirection:'row',justifyContent:'space-between',gap:10,marginBottom:10,flexShrink:0},
  tileFull:{flexShrink:0,borderRadius:19,borderWidth:0.8,overflow:'hidden',backgroundColor:'#211B1C'},
  fullTileImage:{position:'absolute',top:0,left:0,width:'100%',height:'100%'},
  tileLabel:{position:'absolute',bottom:5,left:3,right:3,minHeight:28,textAlignVertical:'center',color:'#FFF7EA',fontSize:12,lineHeight:14,fontWeight:'800',textAlign:'center'},
  together:{borderColor:'#795C40',borderWidth:0.8,borderRadius:20,padding:14,marginTop:4,overflow:'hidden'},
  sectionTitle:{color:'#F4CC7E',fontSize:15,fontWeight:'800'},
  percent:{color:'#FFF7ED',fontSize:17,fontWeight:'800'},
  track:{height:7,backgroundColor:'#514138',borderRadius:6,marginTop:10,marginBottom:7,overflow:'hidden'},
  taskRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:5},
  taskText:{color:'#FFF1DF',fontSize:13,lineHeight:19,flex:1},
  strike:{color:'#E7C77F',textDecorationLine:'none'},
  due:{color:'#BBAFA5',fontSize:11},
  nav:{height:64,borderTopWidth:0.8,borderColor:'#5D4530',backgroundColor:'#171210',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingBottom:3},
  navIcon:{width:23,height:23,marginTop:2},
  addIcon:{width:42,height:42,marginTop:-15,backgroundColor:'#BC883B',borderRadius:21,shadowColor:'#000',shadowOffset:{width:0,height:3},shadowOpacity:0.3,shadowRadius:4,elevation:4},
  addFace:{position:'absolute',top:-1,left:0,width:42,height:42,borderRadius:21,borderWidth:0.8,borderColor:'#FFE3A0',alignItems:'center',justifyContent:'center',overflow:'hidden'},
  addGlyph:{width:17,height:17,alignItems:'center',justifyContent:'center'},
  addHorizontal:{position:'absolute',width:17,height:2,borderRadius:1,backgroundColor:'#483015'},
  addVertical:{position:'absolute',width:2,height:17,borderRadius:1,backgroundColor:'#483015'},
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
});
const s = {...baseStyles,...polish};
