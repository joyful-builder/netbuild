"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const COUNTRIES = ["Cameroon","Egypt","Ethiopia","Ghana","Ivory Coast","Kenya","Nigeria","Rwanda","Senegal","South Africa","Tanzania","Uganda","Other"].sort();
const STATES: Record<string,string[]> = {
  Nigeria: ["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT - Abuja","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara"],
  Ghana: ["Greater Accra","Ashanti","Eastern","Western","Central","Northern","Volta","Upper East","Upper West"],
  Kenya: ["Nairobi","Mombasa","Kisumu","Nakuru","Eldoret"],
  "South Africa": ["Gauteng","Western Cape","KwaZulu-Natal","Eastern Cape","Free State","Limpopo","Mpumalanga","North West","Northern Cape"],
};
const CAPS = [
  {n:"Developer/Creator",d:"Builds software, technology or products"},
  {n:"Founder/Entrepreneur",d:"Creates and manages businesses"},
  {n:"Investor",d:"Discovers and supports projects"},
  {n:"Educator/Mentor",d:"Teaches, trains or mentors"},
  {n:"Student/Learner",d:"Learns new skills"},
  {n:"Business Professional",d:"Provides business services"},
];
const SKILLS = ["Web Development","Mobile App Development","UI/UX Design","Graphic Design","Marketing","Business Development","Project Management","Data Analysis","Artificial Intelligence","Finance","Content Creation"];
const INTERESTS = ["Technology","Entrepreneurship","Artificial Intelligence","Agriculture","Healthcare","Education","Fintech","Renewable Energy","Real Estate","Business Development"];

export default function Onboarding(){
  const router = useRouter();
  const supabase = createClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step,setStep] = useState(1);
  const [saving,setSaving] = useState(false);
  const [loading,setLoading] = useState(true);
  const [errorMsg,setErrorMsg] = useState("");
  const [fullName,setFullName]=useState(""); const [username,setUsername]=useState("");
  const [headline,setHeadline]=useState(""); const [bio,setBio]=useState("");
  const [country,setCountry]=useState(""); const [stateCity,setStateCity]=useState("");
  const [institution,setInstitution]=useState(""); const [qualification,setQualification]=useState("");
  const [course,setCourse]=useState(""); const [org,setOrg]=useState(""); const [jobTitle,setJobTitle]=useState("");
  const [website,setWebsite]=useState(""); const [linkedin,setLinkedin]=useState(""); const [github,setGithub]=useState("");
  const [caps,setCaps]=useState<string[]>([]); const [skills,setSkills]=useState<string[]>([]); const [interests,setInterests]=useState<string[]>([]);
  const [avatarUrl,setAvatarUrl]=useState("");
  const [showAvatarMenu,setShowAvatarMenu]=useState(false);
  const [showView,setShowView]=useState(false);
  const [uploading,setUploading]=useState(false);
  const toggle=(l:string[],s:any,v:string)=>s(l.includes(v)?l.filter(x=>x!==v):[...l,v]);
  const input="w-full border rounded-lg p-3 bg-white text-black";
  const label="block text-sm font-medium mb-1";
  const percent = step===1?25:step===2?50:step===3?75:100;

  useEffect(()=>{
    async function load(){
      const {data:{user}} = await supabase.auth.getUser();
      if(!user){ router.push("/"); return; }
      const {data:p} = await supabase.from("profiles").select("*").eq("id",user.id).single();
      const {data:capsData} = await supabase.from("user_capabilities").select("*").eq("user_id",user.id);
      const {data:skillsData} = await supabase.from("user_skills").select("*").eq("user_id",user.id);
      const {data:interestsData} = await supabase.from("user_interests").select("*").eq("user_id",user.id);
      const {data:eduData} = await supabase.from("user_education").select("*").eq("user_id",user.id);
      const {data:expData} = await supabase.from("user_experience").select("*").eq("user_id",user.id);
      const {data:linksData} = await supabase.from("user_social_links").select("*").eq("user_id",user.id);

      // SIGNUP NAME IS TRUTH - onboarding cannot create a second name
      const signupName = (user.user_metadata as any)?.full_name || (user.user_metadata as any)?.name || "";
      if(p){
        setFullName(p.full_name || signupName);
        setUsername(p.username||"");
        setHeadline(p.headline||""); setBio(p.bio||"");
        setCountry(p.country||""); setStateCity(p.state_city||"");
        setAvatarUrl((p as any).avatar_url || "");
      } else {
        // New user, no profile yet - use signup name
        setFullName(signupName);
      }
      if(capsData) setCaps(capsData.map((x:any)=>x.capability));
      if(skillsData) setSkills(skillsData.map((x:any)=>x.skill));
      if(interestsData) setInterests(interestsData.map((x:any)=>x.interest));
      if(eduData && eduData[0]){ setInstitution(eduData[0].institution||""); setQualification(eduData[0].qualification||""); setCourse(eduData[0].course_of_study||""); }
      if(expData && expData[0]){ setOrg(expData[0].organisation||""); setJobTitle(expData[0].job_title||""); }
      if(linksData){ linksData.forEach((l:any)=>{ if(l.label==="Website") setWebsite(l.url); if(l.label==="LinkedIn") setLinkedin(l.url); if(l.label==="GitHub") setGithub(l.url); }); }

      // JUMP TO FIRST MISSING STEP - don't force start over
      const basicMissing = !p?.full_name && !signupName || !p?.headline || !p?.bio || !p?.country;
      const profMissing = !eduData?.length || !expData?.length || !linksData?.length;
      const skillsMissing = !capsData?.length || !skillsData?.length || !interestsData?.length;
      if(basicMissing) setStep(1); else if(profMissing) setStep(2); else if(skillsMissing) setStep(3); else setStep(4);
      setLoading(false);
    }
    load();
  },[]);

  async function handleAvatarUpload(e:any){
    const file = e.target.files?.[0];
    if(!file) return;
    setUploading(true); setErrorMsg("");
    const {data:{user}} = await supabase.auth.getUser();
    if(!user) return;
    const ext = file.name.split(".").pop();
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if(upErr){ setErrorMsg("Upload failed: " + upErr.message); setUploading(false); return; }
    const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
    setAvatarUrl(pub.publicUrl);
    await supabase.from("profiles").update({ avatar_url: pub.publicUrl } as any).eq("id", user.id);
    setUploading(false); setShowAvatarMenu(false);
  }

  async function saveProgress(final=false){
    setErrorMsg(""); setSaving(true);
    const {data:{user}} = await supabase.auth.getUser();
    if(!user){ router.push("/"); return; }
    const { error: profileError } = await supabase.from("profiles").upsert({id:user.id, full_name:fullName, username:username.toLowerCase(), headline, bio, country, state_city:stateCity, avatar_url: avatarUrl, current_step: step, completion_percent: final?100:percent, profile_completed: final} as any);
    if(profileError){ setErrorMsg("Could not save: " + profileError.message); setSaving(false); return; }
    if(step>=3 || final){
      await supabase.from("user_capabilities").delete().eq("user_id",user.id);
      if(caps.length) await supabase.from("user_capabilities").insert(caps.map(c=>({user_id:user.id, capability:c})));
      await supabase.from("user_skills").delete().eq("user_id",user.id);
      if(skills.length) await supabase.from("user_skills").insert(skills.map(s=>({user_id:user.id, skill:s})));
      await supabase.from("user_interests").delete().eq("user_id",user.id);
      if(interests.length) await supabase.from("user_interests").insert(interests.map(s=>({user_id:user.id, interest:s})));
    }
    if(step>=2 || final){
      await supabase.from("user_education").delete().eq("user_id",user.id);
      if(institution) await supabase.from("user_education").insert({user_id:user.id, institution, qualification, course_of_study:course});
      await supabase.from("user_experience").delete().eq("user_id",user.id);
      if(org) await supabase.from("user_experience").insert({user_id:user.id, organisation:org, job_title:jobTitle});
      if(website||linkedin||github){
        await supabase.from("user_social_links").delete().eq("user_id",user.id);
        const links=[website&&{user_id:user.id,label:"Website",url:website},linkedin&&{user_id:user.id,label:"LinkedIn",url:linkedin},github&&{user_id:user.id,label:"GitHub",url:github}].filter(Boolean);
        if(links.length) await supabase.from("user_social_links").insert(links as any);
      }
    }
    setSaving(false);
    if(final) router.push("/dashboard"); else if(step<4) setStep(step+1);
  }

  if(loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50">Loading your saved info...</div>;

  const Avatar = ({ size }: { size: string }) => (
    <div className="relative inline-block">
      {avatarUrl ? <img src={avatarUrl} alt="Profile" className={`${size} rounded-full object-cover border-2 border-gray-200`} /> : <div className={`${size} bg-gray-300 rounded-full flex items-center justify-center text-2xl font-bold`}>{fullName?fullName[0]:"Z"}</div>}
      <button type="button" onClick={()=>setShowAvatarMenu(true)} className="absolute bottom-0 right-0 bg-black text-white text-xs w-6 h-6 rounded-full flex items-center justify-center border-2 border-white">✎</button>
    </div>
  );

  return(
    <div className="min-h-screen bg-gray-50 flex">
      {/* AVATAR POPUP - VIEW / UPDATE */}
      {showAvatarMenu && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={()=>setShowAvatarMenu(false)}>
          <div className="bg-white rounded-2xl w-full max-w-xs p-5 text-center" onClick={e=>e.stopPropagation()}>
            <div className="mx-auto mb-3">{avatarUrl ? <img src={avatarUrl} className="w-24 h-24 rounded-full object-cover mx-auto" /> : <div className="w-24 h-24 bg-gray-300 rounded-full mx-auto flex items-center justify-center text-3xl font-bold">{fullName?fullName[0]:"Z"}</div>}</div>
            <p className="font-bold">{fullName}</p><p className="text-xs text-gray-500 mb-4">{headline}</p>
            <button onClick={()=>{ setShowAvatarMenu(false); setShowView(true); }} className="w-full border rounded-lg py-2.5 text-sm font-semibold mb-2">👁️ View Picture</button>
            <button onClick={()=>fileRef.current?.click()} disabled={uploading} className="w-full bg-black text-white rounded-lg py-2.5 text-sm font-semibold">{uploading?"Uploading...":"📷 Update Picture"}</button>
            <button onClick={()=>setShowAvatarMenu(false)} className="w-full mt-2 text-sm text-gray-500 py-2">Cancel</button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
          </div>
        </div>
      )}
      {showView && avatarUrl && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={()=>setShowView(false)}>
          <img src={avatarUrl} className="max-w-full max-h-[85vh] rounded-xl object-contain" />
          <button className="absolute top-4 right-4 bg-white rounded-full w-9 h-9 font-bold" onClick={()=>setShowView(false)}>✕</button>
        </div>
      )}
      <div className="hidden md:block w-56 bg-white border-r p-4 space-y-1 text-sm">
        <div className="font-bold text-lg mb-4">Zinsky Africa</div>
        {["Home","Community","Projects","Investors","Learning","Messages","Notifications","My Profile","Settings"].map(m=><div key={m} className="p-2 rounded hover:bg-gray-100">{m}</div>)}
        <div className="p-2 text-red-600">Logout</div>
        <div className="mt-6 bg-black text-white p-3 rounded-lg text-xs">Build. Connect. Grow.</div>
      </div>
      <div className="flex-1 p-4">
        <h1 className="text-2xl font-bold">Complete Your Profile</h1>
        <p className="text-gray-500 text-sm">We loaded your saved info. Finish only what is missing.</p>
        {step===1 && (
          <div className="bg-white p-4 rounded-xl shadow max-w-2xl mt-4 flex items-center gap-4">
            <Avatar size="w-20 h-20" />
            <div>
              <p className="font-bold text-sm">Profile Picture</p>
              <p className="text-xs text-gray-500">Click the ✎ on your picture to View or Update it.</p>
              <button type="button" onClick={()=>setShowAvatarMenu(true)} className="mt-2 bg-black text-white text-xs px-3 py-1.5 rounded-lg">Change Picture</button>
              {uploading && <p className="text-xs text-blue-600 mt-1">Uploading...</p>}
            </div>
          </div>
        )}
        <div className="flex gap-2 my-4">{["Basic Info","Professional Details","Skills & Interests","Review & Finish"].map((s,i)=>(
          <div key={s} className={`flex-1 text-center text-xs py-2 rounded ${step===i+1?"bg-black text-white":"bg-gray-200"}`}>{i+1}. {s}</div>
        ))}</div>
        <div className="bg-white p-6 rounded-xl shadow max-w-2xl">
          {errorMsg && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{errorMsg}</p>}
          {step===1 && (<div className="space-y-3">
            <h2 className="font-bold">Your Basic Information</h2>
            <div>
              <label className={label}>Full Name *</label>
              <input value={fullName} disabled className={`${input} bg-gray-100 text-gray-600 cursor-not-allowed`} />
              <p className="text-xs text-gray-500 mt-1">This is the name you signed up with. To change it, go to Settings → Change Name.</p>
            </div>
            <div><label className={label}>Username *</label><input required value={username} onChange={e=>setUsername(e.target.value)} className={input} placeholder="e.g. johnstephen" /></div>
            <div><label className={label}>Professional Headline *</label><input required value={headline} onChange={e=>setHeadline(e.target.value)} className={input} placeholder="Software Engineer" /></div>
            <div><label className={label}>Bio / About Me * ({bio.length}/500)</label><textarea maxLength={500} value={bio} onChange={e=>setBio(e.target.value)} className={input} rows={3} placeholder="I'm passionate about building..." /></div>
            <div className="flex gap-2">
              <div className="flex-1"><label className={label}>Country *</label><select value={country} onChange={e=>{setCountry(e.target.value); setStateCity("");}} className={input}><option value="">Select...</option>{COUNTRIES.map(c=><option key={c}>{c}</option>)}</select></div>
              <div className="flex-1"><label className={label}>State / City *</label><select value={stateCity} onChange={e=>setStateCity(e.target.value)} className={input} disabled={!country}><option value="">{country?"Select...":"Select country first"}</option>{(STATES[country]||[]).map(s=><option key={s}>{s}</option>)}<option>Other</option></select></div>
            </div>
          </div>)}
          {step===2 && (<div className="space-y-3">
            <h2 className="font-bold">Tell Us About Your Background</h2>
            <p className="text-xs text-gray-500">Your saved info is already filled. Add only what is missing.</p>
            <div><label className={label}>Institution</label><input value={institution} onChange={e=>setInstitution(e.target.value)} className={input} placeholder="University / School" /></div>
            <div className="flex gap-2"><input value={qualification} onChange={e=>setQualification(e.target.value)} className={input} placeholder="Qualification" /><input value={course} onChange={e=>setCourse(e.target.value)} className={input} placeholder="Course of study" /></div>
            <div><label className={label}>Organisation</label><input value={org} onChange={e=>setOrg(e.target.value)} className={input} placeholder="Company" /></div>
            <div><label className={label}>Job Title</label><input value={jobTitle} onChange={e=>setJobTitle(e.target.value)} className={input} placeholder="Position" /></div>
            <div><label className={label}>Website</label><input value={website} onChange={e=>setWebsite(e.target.value)} className={input} placeholder="https://" /></div>
            <div className="flex gap-2"><input value={linkedin} onChange={e=>setLinkedin(e.target.value)} className={input} placeholder="LinkedIn" /><input value={github} onChange={e=>setGithub(e.target.value)} className={input} placeholder="GitHub" /></div>
          </div>)}
          {step===3 && (<div className="space-y-4">
            <h2 className="font-bold">Skills, Interests & Capabilities</h2>
            <div><label className={label}>What can you do on Zinsky Africa? (Select all)</label><div className="grid grid-cols-2 gap-2">{CAPS.map(c=>(<button type="button" key={c.n} onClick={()=>toggle(caps,setCaps,c.n)} className={`border rounded-lg p-3 text-left text-sm ${caps.includes(c.n)?"bg-black text-white":"bg-white"}`}><b>{c.n}</b><br/><span className="text-xs opacity-70">{c.d}</span></button>))}</div></div>
            <div><label className={label}>Skills</label><div className="flex flex-wrap gap-2">{SKILLS.map(s=>(<button type="button" key={s} onClick={()=>toggle(skills,setSkills,s)} className={`px-3 py-1 rounded-full border text-sm ${skills.includes(s)?"bg-black text-white":""}`}>{s}</button>))}</div></div>
            <div><label className={label}>Interests</label><div className="flex flex-wrap gap-2">{INTERESTS.map(s=>(<button type="button" key={s} onClick={()=>toggle(interests,setInterests,s)} className={`px-3 py-1 rounded-full border text-sm ${interests.includes(s)?"bg-black text-white":""}`}>{s}</button>))}</div></div>
          </div>)}
          {step===4 && (<div className="space-y-2 text-sm">
            <h2 className="font-bold text-lg">Your Profile Is Almost Ready!</h2>
            <p><b>Name:</b> {fullName} (@{username})</p><p><b>Headline:</b> {headline}</p><p><b>Bio:</b> {bio}</p><p><b>Location:</b> {stateCity}, {country}</p>
            <p><b>Capabilities:</b> {caps.join(", ")||"None"}</p><p><b>Skills:</b> {skills.join(", ")||"None"}</p><p><b>Interests:</b> {interests.join(", ")||"None"}</p>
            <p><b>Education:</b> {institution} — {qualification} {course}</p><p><b>Experience:</b> {jobTitle} at {org}</p>
            <p className="text-xs text-gray-500 mt-3">You control the information displayed on your public profile. You can change it at any time.</p>
          </div>)}
          <div className="flex justify-between mt-6">
            {step>1 ? <button type="button" onClick={()=>setStep(step-1)} className="border px-4 py-2 rounded-lg">Back</button> : <span/>}
            {step<4 ? <button type="button" onClick={()=>saveProgress(false)} disabled={saving} className="bg-black text-white px-5 py-2 rounded-lg">{saving?"Saving...":"Save & Continue"}</button>
            : <button type="button" onClick={()=>saveProgress(true)} disabled={saving} className="bg-black text-white px-5 py-2 rounded-lg">{saving?"Saving...":"Complete Profile & Enter Zinsky Africa"}</button>}
          </div>
          <p className="text-xs text-center mt-2">Profile: {percent}% complete</p>
        </div>
      </div>

      {/* CLEAN PREVIEW - ONLY NAME + PROFESSION, REST HIDDEN IN ABOUT */}
      <div className="hidden lg:block w-72 p-4">
        <div className="bg-white p-5 rounded-xl shadow text-center">
          <Avatar size="w-16 h-16" />
          <p className="font-bold mt-3 text-lg">{fullName||"Your Name"}</p>
          <p className="text-sm text-gray-500">{headline||"Your Profession"}</p>
          <details className="mt-4 text-left border-t pt-3">
            <summary className="cursor-pointer text-sm font-semibold text-center list-none">About ↓</summary>
            <div className="mt-3 space-y-2 text-xs text-gray-600">
              <p>{bio||"Your bio will appear here..."}</p>
              <p>📍 {stateCity?`${stateCity}, ${country}`:"Location"}</p>
              {caps.length>0 && <p><b>Capabilities:</b> {caps.join(", ")}</p>}
              {skills.length>0 && <p><b>Skills:</b> {skills.join(", ")}</p>}
              {interests.length>0 && <p><b>Interests:</b> {interests.join(", ")}</p>}
              {institution && <p><b>Education:</b> {institution}</p>}
              {org && <p><b>Experience:</b> {jobTitle} at {org}</p>}
              <button type="button" onClick={()=>router.push("/profile")} className="w-full mt-2 text-center text-black font-semibold underline">View full public profile →</button>
            </div>
          </details>
        </div>
        <div className="bg-blue-50 p-3 rounded-xl mt-3 text-xs"><b>Why Complete Your Profile?</b><br/>• Build credibility<br/>• Find collaborators<br/>• Access personalised content</div>
      </div>
    </div>
  );
}