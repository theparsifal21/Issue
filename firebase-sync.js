/* ISSUE. cross-device sync. Comic files and Drive credentials are never uploaded. */
(()=> {
 const state={user:null,ready:false,busy:false,error:'',timer:null,unsub:null};
 let attached=false;
 const emit=()=>window.dispatchEvent(new CustomEvent('issue-sync-state'));
 const set=(patch)=>{Object.assign(state,patch);emit()};
 const available=()=>!!(window.firebase&&window.ISSUE_FIREBASE_CONFIG&&window.ISSUE_FIREBASE_CONFIG.apiKey);
 if(!available()){set({error:'Firebase configuration is unavailable.'});return}
 try{
  if(!firebase.apps.length)firebase.initializeApp(window.ISSUE_FIREBASE_CONFIG);
 }catch(e){set({error:e.message});return}
 const auth=firebase.auth(),db=firebase.firestore();
 const refFor=uid=>db.collection('users').doc(uid).collection('appData').doc('state');
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 async function mergeAndWrite(){
  if(!state.user||!state.ready||state.busy)return;
  state.busy=true;emit();
  try{
   await db.runTransaction(async tx=>{
    const ref=refFor(state.user.uid),snap=await tx.get(ref);
    if(snap.exists)Store.mergeCloud(snap.data());
    const data=Store.cloudSnapshot();
    tx.set(ref,{...data,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
   });
   set({busy:false,error:''});
  }catch(e){set({busy:false,error:e.message});}
 }
 function queue(){
  if(!state.user||!state.ready||state.busy)return;
  clearTimeout(state.timer);state.timer=setTimeout(mergeAndWrite,900);
 }
 function listen(){
  state.unsub?.();state.unsub=null;
  if(!state.user)return;
  state.unsub=refFor(state.user.uid).onSnapshot(snap=>{
   if(!snap.exists||!state.ready)return;
   const data=snap.data();
   Store.mergeCloud(data);
   const after=Store.cloudSnapshot(),remote={progress:data.progress||{},meta:data.meta||{}};
   if(!same(after,remote))queue();
   set({error:''});
  },e=>set({error:e.message}));
 }
 async function initializeUser(user){
  clearTimeout(state.timer);state.unsub?.();state.unsub=null;
  if(!user){set({user:null,ready:false,busy:false,error:''});return}
  set({user,ready:false,busy:true,error:'Merging this device with your cloud library…'});
  try{
   await db.runTransaction(async tx=>{
    const ref=refFor(user.uid),snap=await tx.get(ref);
    if(snap.exists)Store.mergeCloud(snap.data());
    const data=Store.cloudSnapshot();
    tx.set(ref,{...data,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
   });
   set({ready:true,busy:false,error:''});
   listen();
  }catch(e){set({ready:false,busy:false,error:e.message});}
 }
 auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(e=>set({error:e.message}));
 auth.onAuthStateChanged(initializeUser);
 async function signIn(){
  const provider=new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  try{await auth.signInWithPopup(provider)}catch(e){set({error:e.code==='auth/popup-blocked'?'Popup blocked. Allow popups for this site and try again.':e.message})}
 }
 async function signOut(){try{await auth.signOut()}catch(e){set({error:e.message})}}
 async function syncNow(){if(!state.user)return;await mergeAndWrite()}
 function attach(){
  const signin=document.querySelector('#sync-signin'),signout=document.querySelector('#sync-signout'),now=document.querySelector('#sync-now');
  if(!signin)return;
  const paint=()=>{
   const status=document.querySelector('#sync-state'),user=document.querySelector('#sync-user'),detail=document.querySelector('#sync-detail');
   if(!status)return;
   status.textContent=state.busy?'Syncing…':state.user?(state.ready?'Connected':'Connecting…'):'Not connected';
   user.textContent=state.user?(state.user.displayName||state.user.email||'Google account'):'Sign in to sync your ISSUE data.';
   detail.textContent=state.error|| (state.ready?'Your reading progress and collection settings are synced.':'');
   signin.hidden=!!state.user;signout.hidden=!state.user;now.hidden=!state.user||!state.ready;
   signin.disabled=state.busy;signout.disabled=state.busy;now.disabled=state.busy;
  };
  signin.onclick=signIn;signout.onclick=signOut;now.onclick=syncNow;
  if(!attached){window.addEventListener('issue-sync-state',paint);attached=true;}paint();
 }
 window.IssueSync={queue,attach,signIn,signOut,syncNow,status:()=>({...state})};
})();
