import React, {useCallback, useEffect, useState} from 'react';
import {Alert, StyleSheet} from 'react-native';
import {ThemePressable as Pressable, ThemeScrollView as ScrollView, ThemeView as View} from './theme';
import {AppText as Text} from './typography';
import PageHeader from './PageHeader';
import {getDebts, reviewDebtRequest, type DebtApproval} from './api';

const money=(amount:number)=>`KES ${(amount/100).toLocaleString(undefined,{maximumFractionDigits:2})}`;

export default function RequestsScreen({ownerId,onBack}:{ownerId?:string;onBack:()=>void}){
  const [requests,setRequests]=useState<DebtApproval[]>([]);
  const [error,setError]=useState('');
  const [busyId,setBusyId]=useState('');
  const refresh=useCallback(async()=>{
    if(!ownerId)return;
    try{const data=await getDebts();setRequests(data.pending_approvals);setError('')}
    catch(e){setError(e instanceof Error?e.message:'Could not load approval requests.')}
  },[ownerId]);
  useEffect(()=>{void refresh()},[refresh]);
  useEffect(()=>{if(!ownerId)return;const timer=setInterval(()=>void refresh(),12000);return()=>clearInterval(timer)},[ownerId,refresh]);

  const review=async(request:DebtApproval,decision:'approved'|'rejected')=>{
    if(busyId)return;
    const key=`${request.type}-${request.id}`;setBusyId(key);setError('');
    try{
      await reviewDebtRequest(request.type,request.id,decision);
      setRequests(current=>current.filter(item=>item.id!==request.id||item.type!==request.type));
      if(decision==='approved')Alert.alert('Request approved','The shared Debt Tracker has been updated.');
    }catch(e){setError(e instanceof Error?e.message:'Could not update this request.');await refresh()}
    finally{setBusyId('')}
  };

  return <View style={s.screen}>
    <View style={s.header}><PageHeader title="Requests" onBack={onBack} backLabel="Back to home"/></View>
    <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
      <View style={s.introRow}><View style={s.introMark}><Text style={s.introGlyph}>✓</Text></View><View style={{flex:1}}><Text style={s.heading}>Shared decisions</Text><Text style={s.sub}>Review changes your partner wants to make together.</Text></View><View style={s.countPill}><Text style={s.count}>{requests.length}</Text></View></View>
      {!ownerId?<View style={s.empty}><Text style={s.emptyGlyph}>♡</Text><Text style={s.emptyTitle}>Sign in to see requests</Text><Text style={s.emptyCopy}>Partner approvals appear here after you sign in and pair your shared space.</Text></View>:null}
      {!!error&&<View style={s.errorCard}><Text style={s.error}>{error}</Text><Pressable accessibilityRole="button" onPress={()=>void refresh()}><Text style={s.refresh}>Try again</Text></Pressable></View>}
      {ownerId&&requests.map(request=>{
        const key=`${request.type}-${request.id}`;
        const date=request.created_at?new Date(request.created_at).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'';
        return <View key={key} style={s.card}>
          <View style={s.cardTop}><View style={[s.typeIcon,request.type==='payment'&&s.paymentIcon]}><Text style={s.typeGlyph}>{request.type==='debt'?'＋':'↗'}</Text></View><View style={{flex:1}}><Text style={s.typeLabel}>{request.type==='debt'?'NEW DEBT':'PAYMENT RECORD'}</Text><Text style={s.date}>Requested {date}</Text></View><View style={s.pendingPill}><Text style={s.pendingText}>Needs review</Text></View></View>
          <Text style={s.requestTitle}>{request.type==='debt'?request.name:`Payment · ${request.name}`}</Text>
          <Text style={s.amount}>{money(request.amount_cents)}</Text>
          <View style={s.details}>
            <Detail label="Requested by" value={request.requested_by||'Your partner'}/>
            {request.creditor?<Detail label="Creditor" value={request.creditor}/>:null}
            {request.type==='debt'&&request.due_on?<Detail label="Due date" value={request.due_on}/>:null}
            {request.type==='payment'&&request.paid_on?<Detail label="Payment date" value={request.paid_on}/>:null}
            {request.notes?<Detail label="Note" value={request.notes}/>:null}
          </View>
          <View style={s.actions}>
            <Pressable accessibilityRole="button" disabled={busyId===key} onPress={()=>void review(request,'rejected')} style={[s.reject,busyId===key&&s.disabled]}><Text style={s.rejectText}>{busyId===key?'Please wait…':'Reject'}</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={busyId===key} onPress={()=>void review(request,'approved')} style={[s.approve,busyId===key&&s.disabled]}><Text style={s.approveText}>Approve</Text></Pressable>
          </View>
        </View>
      })}
      {ownerId&&!error&&requests.length===0?<View style={s.empty}><View style={s.completeMark}><Text style={s.completeGlyph}>✓</Text></View><Text style={s.emptyTitle}>You’re all caught up</Text><Text style={s.emptyCopy}>New requests from your partner will appear here for you to review.</Text></View>:null}
      {!!ownerId&&<Pressable accessibilityRole="button" onPress={()=>void refresh()} style={s.refreshButton}><Text style={s.refresh}>↻  Refresh requests</Text></Pressable>}
    </ScrollView>
  </View>;
}

function Detail({label,value}:{label:string;value:string}){return <View style={s.detail}><Text style={s.detailLabel}>{label}</Text><Text style={s.detailValue}>{value}</Text></View>}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#100D0F'},header:{paddingHorizontal:20},page:{paddingHorizontal:20,paddingTop:14,paddingBottom:34,maxWidth:600,width:'100%',alignSelf:'center'},introRow:{flexDirection:'row',alignItems:'center',gap:12,marginBottom:17},introMark:{width:44,height:44,borderRadius:16,backgroundColor:'#453326',borderWidth:1,borderColor:'#80603D',alignItems:'center',justifyContent:'center'},introGlyph:{color:'#F5D28B',fontSize:23,fontWeight:'900'},heading:{color:'#FFF1E5',fontSize:17,fontWeight:'900'},sub:{color:'#BDAAA0',fontSize:12,lineHeight:18,marginTop:3},countPill:{minWidth:31,height:31,borderRadius:16,backgroundColor:'#F5C66D',alignItems:'center',justifyContent:'center',paddingHorizontal:8},count:{color:'#26190E',fontSize:13,fontWeight:'900'},card:{backgroundColor:'#251D1B',borderRadius:21,borderWidth:1,borderColor:'#60483A',padding:15,marginBottom:12},cardTop:{flexDirection:'row',alignItems:'center',gap:10},typeIcon:{width:41,height:41,borderRadius:14,backgroundColor:'#453426',alignItems:'center',justifyContent:'center'},paymentIcon:{backgroundColor:'#3A2B42'},typeGlyph:{color:'#F5CE83',fontSize:23,fontWeight:'800'},typeLabel:{color:'#F4D18A',fontSize:10,fontWeight:'900',letterSpacing:1},date:{color:'#A9958B',fontSize:10,marginTop:2},pendingPill:{borderRadius:12,backgroundColor:'#473622',paddingHorizontal:9,paddingVertical:6},pendingText:{color:'#F5D38E',fontSize:9,fontWeight:'900'},requestTitle:{color:'#FFF1E5',fontSize:16,fontWeight:'900',marginTop:15},amount:{color:'#F7D493',fontSize:24,fontWeight:'900',marginTop:3},details:{borderTopWidth:1,borderTopColor:'#493A33',marginTop:13,paddingTop:5},detail:{flexDirection:'row',justifyContent:'space-between',gap:12,paddingVertical:6},detailLabel:{color:'#AF9B91',fontSize:11,flex:1},detailValue:{color:'#F0E3D9',fontSize:11,fontWeight:'700',flex:2,textAlign:'right'},actions:{flexDirection:'row',gap:10,marginTop:15},reject:{flex:1,height:44,borderRadius:22,borderWidth:1,borderColor:'#96665E',alignItems:'center',justifyContent:'center',backgroundColor:'#342321'},rejectText:{color:'#F0B6AA',fontSize:13,fontWeight:'900'},approve:{flex:1,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:'#F5C66D'},approveText:{color:'#261A10',fontSize:13,fontWeight:'900'},disabled:{opacity:.55},empty:{alignItems:'center',padding:24,marginTop:12,borderRadius:22,borderWidth:1,borderColor:'#554137',backgroundColor:'#241C1A'},emptyGlyph:{fontSize:34,color:'#EFC77D'},emptyTitle:{color:'#FFF1E5',fontSize:17,fontWeight:'900',marginTop:8},emptyCopy:{color:'#BEAAA0',fontSize:12,lineHeight:18,textAlign:'center',marginTop:6,maxWidth:310},completeMark:{width:53,height:53,borderRadius:19,backgroundColor:'#263C31',alignItems:'center',justifyContent:'center'},completeGlyph:{color:'#88D1A5',fontSize:28,fontWeight:'900'},errorCard:{borderWidth:1,borderColor:'#8A514B',backgroundColor:'#3A2524',borderRadius:15,padding:13,marginBottom:12},error:{color:'#F1B9B3',fontSize:12,lineHeight:18},refresh:{color:'#F4D18B',fontSize:12,fontWeight:'800'},refreshButton:{alignSelf:'center',paddingHorizontal:14,paddingVertical:11,marginTop:4}
});
