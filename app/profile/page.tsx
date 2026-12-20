"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ProfilePage() {
  const router = useRouter();
  const supabase = createClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [caps, setCaps] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [interests, setInterests] = useState<any[]>([]);
  const [edu, setEdu] = useState<any[]>([]);
  const [exp, setExp] = useState<any[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [showAvatarMenu, setShowAvatarMenu] = useState(false);
  const [showView, setShowView] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const navTabs = [
    { label: "Home", href: "/dashboard" },
    { label: "Projects", href: "/projects" },
    { label: "My Investment", href: "/investment" },
    { label: "Public Domain", href: "/public-domain" },
    { label: "Upgrade Certification", href: "/certification" },
    { label: "Messages", href: "/messages" },
    { label: "My Profile", href: "/profile" },
    { label: "Settings", href: "/settings" },
  ];

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/"); return; }
      const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (!p) { router.push("/onboarding"); return; }
      setProfile(p);
      setAvatarUrl((p as any)?.avatar_url || "");
      const { data: c } = await supabase.from("user_capabilities").select("*").eq("user_id", user.id);
      const { data: s } = await supabase.from("user_skills").select("*").eq("user_id", user.id);
      const { data: i } = await supabase.from("user_interests").select("*").eq("user_id", user.id);
      const { data: e } = await supabase.from("user_education").select("*").eq("user_id", user.id);
      const { data: x } = await supabase.from("user_experience").select("*").eq("user_id", user.id);
      const { data: l } = await supabase.from("user_social_links").select("*").eq("user_id", user.id);
      setCaps(c || []); setSkills(s || []); setInterests(i || []);
      setEdu(e || []); setExp(x || []); setLinks(l || []);
      setLoading(false);
    }
    load();
  }, []);

  async function handleAvatarUpload(e:any){
    const file = e.target.files?.[0];
    if(!file) return;
    setUploading(true); setErrorMsg("");
    const { data:{ user } } = await supabase.auth.getUser();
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

  async function handleRemoveAvatar(){
    const { data:{ user } } = await supabase.auth.getUser();
    if(!user) return;
    setAvatarUrl("");
    await supabase.from("profiles").update({ avatar_url: null } as any).eq("id", user.id);
    setShowAvatarMenu(false);
  }

  if (loading) return <main className="flex h-screen items-center justify-center bg-black text-white">Loading your profile...</main>;

  const checks = [
    { label: "Full Name", done: !!profile?.full_name },
    { label: "Username", done: !!profile?.username },
    { label: "Headline", done: !!profile?.headline },
    { label: "Bio", done: !!profile?.bio },
    { label: "Location", done: !!profile?.country && !!profile?.state_city },
    { label: "Capabilities", done: caps.length > 0 },
    { label: "Skills", done: skills.length > 0 },
    { label: "Interests", done: interests.length > 0 },
    { label: "Education", done: edu.length > 0 },
    { label: "Experience", done: exp.length > 0 },
    { label: "Links (Website / LinkedIn / GitHub)", done: links.length > 0 },
  ];
  const doneCount = checks.filter(c => c.done).length;
  const percent = Math.round((doneCount / checks.length) * 100);
  const isComplete = percent === 100;
  const missing = checks.filter(c => !c.done).map(c => c.label);
  const barColor = percent < 50 ? "#EF4444" : percent < 100 ? "#D4AF37" : "#059669";

  const Card = ({ title, children }: any) => (
    <div className="rounded-2xl border border-[#262626] bg-[#111111] p-5 sm:p-6">
      <h2 className="mb-3 text-base font-bold">{title}</h2>
      {children}
    </div>
  );

  return (
    <main className="relative flex h-screen flex-col overflow-hidden bg-black text-white select-none">
      {/* AVATAR POPUP - VIEW / UPDATE / REMOVE */}
      {showAvatarMenu && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={()=>setShowAvatarMenu(false)}>
          <div className="bg-[#111111] border border-[#262626] rounded-t-3xl sm:rounded-2xl w-full max-w-sm p-5 text-center" onClick={e=>e.stopPropagation()}>
            <div className="w-10 h-1 bg-[#262626] rounded-full mx-auto mb-4 sm:hidden" />
            <div className="mx-auto mb-3">
              {avatarUrl ? <img src={avatarUrl} className="w-24 h-24 rounded-full object-cover mx-auto border-2 border-[#059669]" /> : <div className="w-24 h-24 bg-[#0F2A1F] rounded-full mx-auto flex items-center justify-center text-3xl font-bold text-[#059669] border-2 border-[#059669]">{profile?.full_name?.[0] || "Z"}</div>}
            </div>
            <p className="font-bold">{profile?.full_name}</p><p className="text-xs text-gray-400 mb-4">{profile?.headline}</p>
            <button onClick={()=>{ setShowAvatarMenu(false); setShowView(true); }} className="w-full bg-white text-black rounded-lg py-3 text-sm font-bold mb-2">👁️ View Picture</button>
            <button onClick={()=>fileRef.current?.click()} disabled={uploading} className="w-full bg-[#059669] text-white rounded-lg py-3 text-sm font-bold mb-2">{uploading?"Uploading...":"📷 Update Picture"}</button>
            {avatarUrl && <button onClick={handleRemoveAvatar} className="w-full border border-red-500 text-red-400 rounded-lg py-3 text-sm font-bold mb-2">🗑️ Remove Picture</button>}
            <button onClick={()=>setShowAvatarMenu(false)} className="w-full text-sm text-gray-400 py-2">Cancel</button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
          </div>
        </div>
      )}
      {showView && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4" onClick={()=>setShowView(false)}>
          {avatarUrl ? <img src={avatarUrl} className="max-w-full max-h-[85vh] rounded-xl object-contain" /> : <div className="bg-[#111111] rounded-2xl p-8 text-center"><p className="text-5xl font-bold text-[#059669]">{profile?.full_name?.[0]}</p><p className="mt-3 text-sm text-gray-400">No picture yet. Tap Update to add one.</p></div>}
          <button className="absolute top-4 right-4 bg-white text-black rounded-full w-9 h-9 font-bold" onClick={()=>setShowView(false)}>✕</button>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center select-none z-0">
        <p className="text-[12vw] leading-none font-black text-white opacity-[0.04] tracking-tighter text-center rotate-[-12deg]">ZINSKY<br/>AFRICA</p>
      </div>
      <header className="relative z-10 shrink-0 border-b border-[#262626] bg-black">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-5 sm:py-4">
          <div className="shrink-0 text-lg font-bold tracking-tight sm:text-2xl">Zinsky <span className="text-[#059669]">Africa</span></div>
          <div className="flex gap-2">
            <button onClick={() => router.push("/dashboard")} className="rounded-lg bg-[#111111] border border-[#262626] px-4 py-2 text-sm">Back to Dashboard</button>
            <button onClick={() => router.push("/onboarding")} className="rounded-lg bg-[#059669] px-4 py-2 text-sm font-bold text-white">Edit Profile</button>
          </div>
        </div>
      </header>
      <div className="relative z-10 shrink-0 border-b border-[#262626] bg-black">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-3 py-3 sm:px-5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navTabs.map((item) => (
            <button key={item.label} onClick={() => router.push(item.href)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap ${item.label === "My Profile" ? "bg-white text-black" : "bg-[#111111] text-gray-300 hover:bg-[#1F1F1F]"}`}>{item.label}</button>
          ))}
        </div>
      </div>
      <div className="relative z-10 mx-auto w-full max-w-7xl flex-1 overflow-y-auto px-3 py-6 sm:px-5">
        {errorMsg && <p className="mb-3 rounded-lg bg-red-500/20 p-3 text-sm text-red-300">{errorMsg}</p>}
        <div className="overflow-hidden rounded-2xl border border-[#262626] bg-[#111111] mb-5">
          <div className="h-24 sm:h-28 bg-gradient-to-r from-[#0F2A1F] via-[#059669] to-[#D4AF37] relative">
            <p className="absolute bottom-2 right-4 text-white/30 font-black tracking-[0.3em] text-xs">ZINSKY AFRICA</p>
          </div>
          <div className="px-5 sm:px-7 pb-6 pt-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative shrink-0">
              {avatarUrl ? <img src={avatarUrl} alt="Profile" className="h-20 w-20 sm:h-24 sm:w-24 rounded-full object-cover border-2 border-[#059669]" /> : <div className="flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center rounded-full bg-[#0F2A1F] border-2 border-[#059669] text-3xl font-bold text-[#059669]">{profile?.full_name?.[0] || "Z"}</div>}
              <button onClick={()=>setShowAvatarMenu(true)} className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-white text-black text-xs font-bold border-2 border-black" title="Change picture">✎</button>
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold truncate">{profile?.full_name}</h1>
              <p className="text-sm text-gray-400">@{profile?.username} • {profile?.state_city}, {profile?.country}</p>
              <p className="text-sm text-gray-200 mt-1">{profile?.headline}</p>
              <button onClick={()=>setShowAvatarMenu(true)} className="mt-2 text-xs text-[#059669] underline">Change profile picture</button>
            </div>
            <button onClick={() => router.push("/onboarding")} className="shrink-0 rounded-lg bg-white px-4 py-2 text-sm font-bold text-black">Edit Profile</button>
          </div>
        </div>
        <div className="grid gap-5 lg:grid-cols-[300px_1fr] items-start">
          <div className="space-y-5">
            <Card title="★ Profile Completion">
              <p className="text-sm mb-2">{isComplete ? "✅ Profile Setup Complete" : `${percent}% complete (${doneCount}/11)`}</p>
              <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-[#262626]"><div className="h-full" style={{ width: `${percent}%`, backgroundColor: barColor }}></div></div>
              {!isComplete && <><p className="text-xs text-gray-400 mb-3">Missing: {missing.join(", ")}</p><button onClick={() => router.push("/onboarding")} className="w-full rounded-lg bg-[#059669] py-2.5 text-sm font-bold text-white">Complete Profile →</button></>}
              {isComplete && <p className="text-xs text-gray-400">Your profile setup is complete. You can update it anytime.</p>}
              <div className="mt-4 space-y-1">{checks.map((c:any)=><p key={c.label} className="text-xs flex justify-between"><span>{c.done ? "✅" : "⬜"} {c.label}</span><span className={c.done ? "text-[#059669]" : "text-gray-500"}>{c.done ? "Done" : "Missing"}</span></p>)}</div>
            </Card>
            <Card title="Links">
              {links.length ? links.map((l:any)=><a key={l.id} href={l.url} target="_blank" className="mb-2 block truncate text-sm text-[#059669] underline">{l.label}: {l.url}</a>) : <p className="text-sm text-gray-500">No links yet. Add Website / LinkedIn / GitHub in Edit Profile.</p>}
            </Card>
            <Card title="Location">
              <p className="text-sm text-gray-300">📍 {profile?.state_city}, {profile?.country}</p>
            </Card>
          </div>
          <div className="space-y-5">
            <Card title="About"><p className="text-sm leading-7 text-gray-300">{profile?.bio || "No bio yet. Click Edit Profile to add your story."}</p></Card>
            <div className="grid sm:grid-cols-2 gap-5">
              <Card title="Capabilities"><div className="flex flex-wrap gap-2">{caps.length ? caps.map((c:any)=><span key={c.id} className="rounded-full bg-[#059669]/15 px-3 py-1.5 text-xs font-bold text-[#059669]">{c.capability}</span>) : <p className="text-sm text-gray-500">None yet</p>}</div></Card>
              <Card title="Skills"><div className="flex flex-wrap gap-2">{skills.length ? skills.map((s:any)=><span key={s.id} className="rounded-full bg-white text-black px-3 py-1.5 text-xs font-bold">{s.skill}</span>) : <p className="text-sm text-gray-500">None yet</p>}</div></Card>
            </div>
            <Card title="Interests"><div className="flex flex-wrap gap-2">{interests.length ? interests.map((s:any)=><span key={s.id} className="rounded-full bg-[#D4AF37]/15 px-3 py-1.5 text-xs font-bold text-[#D4AF37]">{s.interest}</span>) : <p className="text-sm text-gray-500">None yet</p>}</div></Card>
            <div className="grid sm:grid-cols-2 gap-5">
              <Card title="Education">{edu.length ? edu.map((e:any)=><div key={e.id} className="mb-2"><p className="text-sm font-semibold">{e.institution}</p><p className="text-xs text-gray-400">{e.qualification} • {e.course_of_study}</p></div>) : <p className="text-sm text-gray-500">None yet</p>}</Card>
              <Card title="Experience">{exp.length ? exp.map((e:any)=><div key={e.id} className="mb-2"><p className="text-sm font-semibold">{e.job_title}</p><p className="text-xs text-gray-400">{e.organisation}</p></div>) : <p className="text-sm text-gray-500">None yet</p>}</Card>
            </div>
          </div>
        </div>
        <p className="text-center text-xs text-gray-500 py-6">About · Privacy · Terms · Help<br/>© 2026 Zinsky Africa</p>
      </div>
    </main>
  );
}