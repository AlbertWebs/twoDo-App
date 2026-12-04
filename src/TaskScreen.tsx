import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { themedStyle, ThemeLinearGradient as LinearGradient, ThemePressable as Pressable, ThemeScrollView as ScrollView, ThemeView as View, useAppTheme } from './theme';
import Svg, { Circle, Path } from 'react-native-svg';
import { AppText as Text } from './typography';
import PageHeader from './PageHeader';

export type SharedTask = {id?:string;title:string;done:boolean;due:string;dueAt?:string|null;repeatDays?:number[]};
type Props = {tasks:SharedTask[];onToggle:(index:number)=>void;onBack:()=>void;onAdd:()=>void};
type Tab = 'To do'|'Upcoming'|'Completed';
type Bucket = 'Overdue'|'Today'|'Coming up'|'Any time';

function Icon({name,size=20,color='#F9D488'}:{name:'back'|'plus'|'list'|'calendar'|'repeat'|'sparkle';size?:number;color?:string}) {
  const { theme } = useAppTheme();
  const iconColor = (themedStyle({ color }, theme) as { color: string }).color;
  const drawing = name==='back'?<Path d="M15 4 7 12l8 8"/>:name==='plus'?<Path d="M12 4v16M4 12h16"/>:name==='calendar'?<><Path d="M4 5h16v16H4zM8 3v5m8-5v5M4 10h16"/></>:name==='repeat'?<><Path d="M5 8a8 8 0 0 1 14-2l2 2M19 16a8 8 0 0 1-14 2l-2-2M21 3v5h-5M3 21v-5h5"/></>:name==='sparkle'?<><Path d="m12 2 2 7 7 3-7 2-2 8-2-8-7-2 7-3 2-7Z"/></>:<><Path d="M9 5h12M9 12h12M9 19h12"/><Circle cx="4" cy="5" r="1"/><Circle cx="4" cy="12" r="1"/><Circle cx="4" cy="19" r="1"/></>;
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{drawing}</Svg>;
}
function bucketFor(task:SharedTask):Bucket {
  if(task.dueAt){
    const due=new Date(task.dueAt);const now=new Date();
    if(!Number.isNaN(due.getTime())){
      const dueDay=new Date(due.getFullYear(),due.getMonth(),due.getDate()).getTime();
      const today=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();
      if(dueDay<today)return 'Overdue';
      if(dueDay===today)return 'Today';
      return 'Coming up';
    }
  }
  if(task.due==='Today')return 'Today';
  if(task.due && task.due!=='No date')return 'Coming up';
  return 'Any time';
}
function repeatLabel(days:number[]){return days.length===7?'Every day':days.map(day=>['','Mon','Tue','Wed','Thu','Fri','Sat','Sun'][day]).join(', ')}

export default function TaskScreen({tasks,onToggle,onBack,onAdd}:Props){
  const [tab,setTab]=useState<Tab>('To do');
  const done=useMemo(()=>tasks.filter(task=>task.done).length,[tasks]);
  const open=tasks.length-done;
  const percent=tasks.length?Math.round(done/tasks.length*100):0;
  const visible=tasks.map((task,index)=>({task,index,bucket:bucketFor(task)})).filter(({task,bucket})=>tab==='Completed'?task.done:tab==='Upcoming'?!task.done&&bucket==='Coming up':!task.done);
  const upcoming=tasks.filter(task=>!task.done&&bucketFor(task)==='Coming up').length;
  const groups:Bucket[]=tab==='To do'?['Overdue','Today','Coming up','Any time']:tab==='Upcoming'?['Coming up']:['Today','Coming up','Overdue','Any time'];
  const title=tab==='To do'?'All open tasks':tab==='Upcoming'?'Coming up':'Finished together';
  return <View style={s.screen}>
    <LinearGradient colors={['#261B19','#130F11','#100D10']} style={StyleSheet.absoluteFill}/>
    <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
      <PageHeader title="Our Tasks" onBack={onBack} backLabel="Back to home" action={{label:'Add task',icon:'plus',onPress:onAdd}}/>
      <LinearGradient colors={['#5D3C2D','#37251F','#221A1A']} start={{x:0,y:0}} end={{x:1,y:1}} style={s.hero}>
        <View style={s.heroTop}><View style={s.heroIcon}><Icon name="list" color="#F9D488" size={24}/></View><View style={s.heroCopy}><Text style={s.eyebrow}>LITTLE THINGS, TOGETHER</Text><Text style={s.heroTitle}>{open===0?'All caught up!':`${open} ${open===1?'task':'tasks'} to go`}</Text></View><View style={s.progressCircle}><Text style={s.progressNumber}>{percent}%</Text></View></View>
        <View style={s.track}><LinearGradient colors={['#F9D895','#DDA44F']} style={[s.trackFill,{width:`${percent}%`}]}/></View>
        <View style={s.progressFoot}><Text style={s.progressText}>{done} completed</Text><Text style={s.progressText}>{tasks.length} total</Text></View>
      </LinearGradient>
      <View style={s.tabWrap}>{(['To do','Upcoming','Completed'] as Tab[]).map(item=><Pressable key={item} accessibilityRole="tab" accessibilityState={{selected:tab===item}} onPress={()=>setTab(item)} style={[s.tab,tab===item&&s.activeTab]}><Text style={[s.tabText,tab===item&&s.activeTabText]}>{item}</Text><View style={[s.count,tab===item&&s.activeCount]}><Text style={[s.countText,tab===item&&s.activeCountText]}>{item==='To do'?open:item==='Upcoming'?upcoming:done}</Text></View></Pressable>)}</View>
      <View style={s.sectionTitleRow}><Text style={s.sectionTitle}>{title}</Text><Text style={s.sectionCount}>{visible.length} {visible.length===1?'task':'tasks'}</Text></View>
      {visible.length===0?<View style={s.empty}><View style={s.emptyIcon}><Icon name="sparkle" size={34} color="#F4CE86"/></View><Text style={s.emptyTitle}>{tab==='Completed'?'Nothing completed yet':tab==='Upcoming'?'Nothing coming up':'You’re all caught up'}</Text><Text style={s.emptyText}>{tab==='Completed'?'Check off a task and it will appear here.':tab==='Upcoming'?'Tasks with a future date will appear here.':'Add a small thing to do together.'}</Text><Pressable accessibilityRole="button" onPress={onAdd} style={s.emptyButton}><Icon name="plus" size={17} color="#2C1B10"/><Text style={s.emptyButtonText}>Add a task</Text></Pressable></View>:groups.map(bucket=>{
        const entries=visible.filter(item=>item.bucket===bucket);
        if(!entries.length)return null;
        return <View key={bucket} style={s.group}><View style={s.groupHeader}><View style={[s.groupDot,bucket==='Overdue'&&s.overdueDot,bucket==='Coming up'&&s.futureDot]}/><Text style={s.groupTitle}>{tab==='Completed'&&bucket==='Coming up'?'Completed':bucket}</Text><Text style={s.groupCount}>{entries.length}</Text></View>{entries.map(({task,index})=><Pressable key={task.id??`${index}-${task.title}`} accessibilityRole="checkbox" accessibilityState={{checked:task.done}} accessibilityLabel={`${task.title}, ${task.done?'completed':'open'}`} onPress={()=>onToggle(index)} style={({pressed})=>[s.taskCard,pressed&&s.pressed]}><View style={[s.checkbox,task.done&&s.checkboxDone]}>{task.done&&<Text style={s.checkMark}>✓</Text>}</View><View style={s.taskBody}><Text style={[s.taskTitle,task.done&&s.taskDone]}>{task.title}</Text><View style={s.meta}><Icon name={task.repeatDays?.length?'repeat':'calendar'} size={13} color={bucket==='Overdue'?'#F9A6A5':'#C8A682'}/><Text style={[s.metaText,bucket==='Overdue'&&s.overdueText]}>{task.repeatDays?.length?repeatLabel(task.repeatDays):task.due||'No date'}</Text></View></View>{!task.done&&<View style={s.taskArrow}><Text style={s.arrowText}>›</Text></View>}</Pressable>)}</View>;
      })}
      <Pressable accessibilityRole="button" onPress={onAdd} style={({pressed})=>[s.addButton,pressed&&s.pressed]}><LinearGradient colors={['#FFE5AA','#F2C675','#DDA34C']} style={s.addButtonFace}><Icon name="plus" color="#312014" size={20}/><Text style={s.addButtonText}>Add a Task</Text></LinearGradient></Pressable>
      <Text style={s.footer}>Every little step counts. ♡</Text>
    </ScrollView>
  </View>;
}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#100D10'},page:{paddingHorizontal:19,paddingTop:7,paddingBottom:28,maxWidth:560,width:'100%',alignSelf:'center'},header:{height:57,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},back:{width:39,height:39,borderRadius:20,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#73513D',backgroundColor:'#2E211E'},headerTitle:{color:'#FFF2E6',fontSize:21,fontWeight:'800'},addCircle:{width:37,height:37,borderRadius:19,backgroundColor:'#F3C675',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#FFE5A8'},
  hero:{borderWidth:1,borderColor:'#8F6948',borderRadius:22,padding:18,marginTop:14},heroTop:{flexDirection:'row',alignItems:'center',gap:11},heroIcon:{width:45,height:45,borderRadius:15,backgroundColor:'#6A4732',borderWidth:1,borderColor:'#B88750',alignItems:'center',justifyContent:'center'},heroCopy:{flex:1},eyebrow:{fontSize:9,letterSpacing:1.3,fontWeight:'800',color:'#DAB681'},heroTitle:{fontSize:21,lineHeight:27,fontWeight:'800',color:'#FFF2E4',marginTop:2},progressCircle:{width:52,height:52,borderRadius:26,borderWidth:5,borderColor:'#F0C776',borderLeftColor:'#745341',alignItems:'center',justifyContent:'center'},progressNumber:{fontSize:12,color:'#FFF3E8',fontWeight:'800'},track:{height:8,backgroundColor:'#5B453C',borderRadius:6,marginTop:19,overflow:'hidden'},trackFill:{height:8,borderRadius:6},progressFoot:{flexDirection:'row',justifyContent:'space-between',marginTop:8},progressText:{fontSize:11,color:'#D9BAA3'},
  tabWrap:{height:45,backgroundColor:'#292020',borderRadius:23,marginTop:22,marginBottom:22,flexDirection:'row',padding:3,borderWidth:1,borderColor:'#5B4237'},tab:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4,borderRadius:20},activeTab:{backgroundColor:'#F2CA7E'},tabText:{color:'#D7C8C1',fontSize:11,fontWeight:'700'},activeTabText:{color:'#2A1B12',fontWeight:'800'},count:{minWidth:17,height:17,borderRadius:9,backgroundColor:'#4A3936',alignItems:'center',justifyContent:'center',paddingHorizontal:3},activeCount:{backgroundColor:'#D8AA63'},countText:{color:'#EBDDD0',fontSize:9,fontWeight:'800'},activeCountText:{color:'#2C1D11'},sectionTitleRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},sectionTitle:{color:'#F5D38C',fontSize:16,fontWeight:'800'},sectionCount:{color:'#AD9A92',fontSize:11},
  group:{marginTop:17},groupHeader:{flexDirection:'row',alignItems:'center',gap:7,marginBottom:9},groupDot:{width:6,height:6,borderRadius:3,backgroundColor:'#F0C777'},overdueDot:{backgroundColor:'#E98F86'},futureDot:{backgroundColor:'#86BCE0'},groupTitle:{color:'#E9DAD0',fontSize:12,fontWeight:'800'},groupCount:{color:'#9F8D88',fontSize:10},taskCard:{minHeight:72,borderRadius:17,borderWidth:1,borderColor:'#60483F',backgroundColor:'#2A211F',flexDirection:'row',alignItems:'center',paddingHorizontal:13,paddingVertical:10,marginBottom:9,gap:12},checkbox:{width:25,height:25,borderRadius:13,borderWidth:1.6,borderColor:'#B79B83',alignItems:'center',justifyContent:'center'},checkboxDone:{backgroundColor:'#F2C675',borderColor:'#F2C675'},checkMark:{color:'#2A1B12',fontSize:16,fontWeight:'900',lineHeight:20},taskBody:{flex:1},taskTitle:{color:'#FFF1E6',fontSize:14,lineHeight:20,fontWeight:'700'},taskDone:{color:'#C0AFA6',textDecorationLine:'line-through'},meta:{flexDirection:'row',alignItems:'center',gap:5,marginTop:4},metaText:{color:'#C8A682',fontSize:11},overdueText:{color:'#F9A6A5'},taskArrow:{paddingHorizontal:4},arrowText:{color:'#E8C284',fontSize:24,lineHeight:26},
  empty:{alignItems:'center',paddingHorizontal:20,paddingVertical:34,backgroundColor:'#261E1D',borderWidth:1,borderColor:'#554137',borderRadius:20,marginTop:14},emptyIcon:{width:62,height:62,borderRadius:31,backgroundColor:'#513A2D',alignItems:'center',justifyContent:'center'},emptyTitle:{color:'#FFF1E5',fontSize:17,fontWeight:'800',marginTop:15},emptyText:{color:'#BDADA5',fontSize:12,lineHeight:18,textAlign:'center',marginTop:6},emptyButton:{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:17,paddingVertical:10,borderRadius:20,backgroundColor:'#F3C675',marginTop:17},emptyButtonText:{color:'#2C1B10',fontSize:12,fontWeight:'800'},addButton:{height:48,borderRadius:24,overflow:'hidden',marginTop:21,borderWidth:1,borderColor:'#FFE2A3'},addButtonFace:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},addButtonText:{color:'#2D1E12',fontSize:15,fontWeight:'800'},footer:{color:'#93837E',fontSize:11,textAlign:'center',marginTop:17},pressed:{opacity:.72},
});
