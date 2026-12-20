"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const ALL_CAPABILITIES = [
  "Founder / Entrepreneur",
  "Developer / Creator",
  "Investor",
  "Educator / Mentor",
  "Student / Learner",
  "Business Professional",
];

export default function Onboarding() {
  const router = useRouter();
  const supabase = createClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [country, setCountry] = useState("Nigeria");
  const [stateCity, setStateCity] = useState("");
  const [skills, setSkills] = useState("");
  const [interests, setInterests] = useState("");
  const [education, setEducation] = useState("");
  const [experience, setExperience] = useState("");
  const [website, setWebsite] = useState("");
  const [capabilities, setCapabilities] = useState<string[]>(["Developer / Creator"]);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) { router.push("/"); return; }
      setFullName(data.user.user_metadata?.full_name || "");
      setUsername((data.user.email?.split("@")[0] || "").toLowerCase().replace(/[^a-z0-9]/g, ""));
    }
    load();
  }, []);

  function toggleCapability(c: string) {
    if (capabilities.includes(c)) setCapabilities(capabilities.filter(x => x !== c));
    else setCapabilities([...capabilities, c]);
  }

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setAvatarUrl(url);
  }

  async function handleSave() {
    setError("");
    if (!username) return setError("Please choose a username");
    if (capabilities.length === 0) return setError("Please select at least 1 capability");
    setSaving(true);

    // Save to Supabase user metadata + browser for now (profiles table comes next)
    const profile = { fullName, username, headline, bio, country, stateCity, skills, interests, education, experience, website, capabilities, avatarUrl, profileComplete: true };
    localStorage.setItem("zinsky_profile", JSON.stringify(profile));
    await supabase.auth.updateUser({ data: { full_name: fullName, username, headline, capabilities } });

    setSaving(false);
    router.push("/dashboard");
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <header className="border-b border-[#262626] bg-black">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <div className="text-xl font-bold">Zinsky <span className="text-[#059669]">Africa</span></div>
          <button onClick={() => router.push("/dashboard")} className="text-sm text-gray-400 hover:text-white">Skip for now →</button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-8">
        <p className="mb-1 text-xs font-bold tracking-wide text-[#D4AF37]">★ SET UP YOUR ACCOUNT</p>
        <h1 className="mb-2 text-3xl font-bold">Complete Your Profile</h1>
        <p className="mb-6 text-sm text-gray-400">This is how investors, mentors and collaborators will see you on Zinsky Africa.</p>

        {error && <p className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}

        {/* PROFILE PICTURE */}
        <div className="mb-6 rounded-2xl border border-[#262626] bg-[#111111] p-5">
          <h2 className="mb-4 font-bold">Profile Picture</h2>
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1F1F1F] border border-[#262626]">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="8" r="4" fill="white" />
                  <path d="M4 21 C4 16 8 14 12 14 C16 14 20 16 20 21 L4 21 Z" fill="white" />
                </svg>
              )}
            </div>
            <div>
              <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
              <button onClick={() => fileRef.current?.click()} className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-black hover:bg-gray-200">Upload Photo</button>
              <p className="mt-2 text-xs text-gray-500">Your photo will replace the silhouette. JPG or PNG.</p>
            </div>
          </div>
        </div>

        {/* BASIC INFO */}
        <div className="mb-6 rounded-2xl border border-[#262626] bg-[#111111] p-5">
          <h2 className="mb-4 font-bold">Basic Info</h2>
          <label className="mb-1 block text-sm font-semibold">Full Name</label>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Obi Okoye" className="mb-3 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" />
          <label className="mb-1 block text-sm font-semibold">Username</label>
          <input value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} placeholder="obiokoye" className="mb-1 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" />
          <p className="mb-3 text-xs text-gray-500">Your public page will be: zinsky.africa/profile/{username || "yourname"}</p>
          <label className="mb-1 block text-sm font-semibold">Professional Headline</label>
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. Software Developer" className="mb-3 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" />
          <label className="mb-1 block text-sm font-semibold">Bio</label>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Brief introduction about you..." rows={3} className="w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" />
        </div>

        {/* LOCATION */}
        <div className="mb-6 rounded-2xl border border-[#262626] bg-[#111111] p-5">
          <h2 className="mb-4 font-bold">Location</h2>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block text-sm font-semibold">Country</label><input value={country} onChange={(e) => setCountry(e.target.value)} className="w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" /></div>
            <div><label className="mb-1 block text-sm font-semibold">State / City</label><input value={stateCity} onChange={(e) => setStateCity(e.target.value)} placeholder="Port Harcourt" className="w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" /></div>
          </div>
        </div>

        {/* CAPABILITIES - ONE ACCOUNT, MANY ROLES */}
        <div className="mb-6 rounded-2xl border border-[#D4AF37]/30 bg-[#111111] p-5">
          <h2 className="mb-1 font-bold">Your Capabilities</h2>
          <p className="mb-4 text-sm text-gray-400">One account, many roles. Tick ALL that apply. You can add more later.</p>
          <div className="flex flex-wrap gap-2">
            {ALL_CAPABILITIES.map((c) => {
              const active = capabilities.includes(c);
              return (
                <button key={c} onClick={() => toggleCapability(c)} className={`rounded-full px-4 py-2 text-sm font-semibold border ${active ? "bg-[#059669] border-[#059669] text-white" : "bg-black border-[#262626] text-gray-300 hover:border-[#059669]"}`}>
                  {active ? "✓ " : ""}{c}
                </button>
              );
            })}
          </div>
        </div>

        {/* SKILLS & MORE */}
        <div className="mb-6 rounded-2xl border border-[#262626] bg-[#111111] p-5">
          <h2 className="mb-4 font-bold">Skills & Background</h2>
          <label className="mb-1 block text-sm font-semibold">Skills (comma separated)</label>
          <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, Design, Marketing" className="mb-3 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" />
          <label className="mb-1 block text-sm font-semibold">Interests</label>
          <input value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="Fintech, Agriculture, Education" className="mb-3 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" />
          <label className="mb-1 block text-sm font-semibold">Education</label>
          <input value={education} onChange={(e) => setEducation(e.target.value)} placeholder="University, Course, Self-taught" className="mb-3 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" />
          <label className="mb-1 block text-sm font-semibold">Experience</label>
          <input value={experience} onChange={(e) => setExperience(e.target.value)} placeholder="2 years building apps" className="mb-3 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" />
          <label className="mb-1 block text-sm font-semibold">Website</label>
          <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://yourwebsite.com" className="w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm outline-none focus:border-[#059669]" />
        </div>

        <button onClick={handleSave} disabled={saving} className="w-full rounded-lg bg-[#059669] py-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
          {saving ? "Saving..." : "Finish Setup → Go to Dashboard"}
        </button>
        <p className="mt-3 text-center text-xs text-gray-500">You can edit all of this later in Settings.</p>
      </div>
    </main>
  );
}