import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, LockKeyhole, Sparkles } from "lucide-react";
import { useAuth, useStaffRole } from "../lib/auth";
import { supabase } from "../lib/supabase";
import "./site-private-gate.css";

export default function SitePrivateGate({children}:{children:React.ReactNode}){
 const {user,loading,configured}=useAuth();const {isAdmin}=useStaffRole();
 const [allowed,setAllowed]=useState(false);const [checking,setChecking]=useState(true);const [betaEnabled,setBetaEnabled]=useState(true);
 useEffect(()=>{
  let active=true;
  async function verify(){
   if(loading)return;
   if(!configured||!supabase){if(active){setAllowed(false);setChecking(false);}return;}
   const {data:setting,error:settingError}=await supabase.from("space_settings").select("setting_value").eq("setting_key","private_beta").maybeSingle();
   const enabled=settingError?true:setting?.setting_value?.enabled!==false;
   if(active)setBetaEnabled(enabled);
   if(!enabled||isAdmin){if(active){setAllowed(true);setChecking(false);}return;}
   if(!user){if(active){setAllowed(false);setChecking(false);}return;}
   const {data,error}=await supabase.from("beta_tester_access").select("access_status").eq("user_id",user.id).maybeSingle();
   if(active){setAllowed(!error&&data?.access_status==="active");setChecking(false);}
  }
  setChecking(true);void verify();
  return()=>{active=false;};
 },[user?.id,loading,configured,isAdmin]);
 if(loading||checking)return <main className="private-gate"><div className="pg-card"><Sparkles/><p>Checking your access…</p></div></main>;
 if(allowed)return <>{children}</>;
 return <main className="private-gate"><section className="pg-card">
  <div className="pg-mark"><LockKeyhole size={20}/></div><span className="pg-kicker">LYKYOU SPACE · PRIVATE BETA</span>
  <h1>We're getting ready<br/><em>to open our universe.</em></h1>
  <p>LYKYOU Space is currently in a limited private beta. The full community is not open yet. Only selected LYKYOU Space Explorers can enter while we test, improve and prepare the experience.</p>
  <div className="pg-status"><span/> PRIVATE BETA IN PROGRESS · LIMITED ACCESS</div>
  <div className="pg-actions"><Link to="/beta" className="pg-primary">Apply to become an Explorer <ArrowRight size={16}/></Link><Link to="/signup" className="pg-secondary">Create an account</Link><Link to="/login" className="pg-secondary">{user?"Switch account / sign in":"Explorer sign in"}</Link></div>
  <small>Built by LYKN India Fanclub for LYKYOUs worldwide · Independent, unofficial fan community.</small>
 </section></main>;
}
