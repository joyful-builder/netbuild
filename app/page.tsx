"use client";

import { useState, useRef, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Home() {
  const [showSignup, setShowSignup] = useState(false);
  const [mode, setMode] = useState<"join" | "login">("join");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [rightWidth, setRightWidth] = useState(280);
  const isDragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();

  const openSignup = (m: "join" | "login" = "join") => { setMode(m); setError(""); setShowSignup(true); };
  const closeSignup = () => setShowSignup(false);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      e.preventDefault();
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const newWidth = rect.right - e.clientX;
      if (newWidth >= 200 && newWidth <= 500) setRightWidth(newWidth);
    };
    const onUp = () => { isDragging.current = false; document.body.style.cursor = ""; document.body.style.userSelect = ""; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
  }, []);

  const startDrag = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    isDragging.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.getSelection()?.removeAllRanges();
  };

  async function handleSubmit() {
    setError("");
    if (mode === "join") {
      if (password !== confirmPassword) return setError("Passwords do not match");
      if (!agreed) return setError("Please agree to Terms and Conditions");
    }
    setLoading(true);
    if (mode === "join") {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: name }, emailRedirectTo: `${window.location.origin}/login` },
      });
      setLoading(false);
      if (error) return setError(error.message);
      alert("Account created! Check your email to verify your account.");
      setMode("login");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setError(error.message);
      alert(`Welcome back to Zinsky Africa!`);
      closeSignup();
      window.location.href = "/dashboard";
    }
  }

  async function handleGoogle() {
    await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/dashboard` } });
  }

  async function handleForgot() {
    if (!email) return setError("Enter your email first, then click Forgot Password");
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) setError(error.message);
    else alert("Password reset link sent to your email.");
  }

  return (
    <main className="flex h-screen flex-col overflow-hidden bg-black text-white select-none overflow-x-hidden">
      <header className="z-50 shrink-0 border-b border-[#262626] bg-black">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-5 sm:py-4">
          <div className="shrink-0 text-lg font-bold tracking-tight whitespace-nowrap sm:text-2xl">
            Zinsky <span className="text-[#059669]">Africa</span>
          </div>
          <div className="hidden lg:block">
            <input type="text" placeholder="Search projects, people and ideas..." className="w-72 rounded-full border border-[#262626] bg-[#111111] px-5 py-2.5 text-sm text-white placeholder:text-gray-500 outline-none focus:border-[#059669] xl:w-96" />
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button onClick={() => openSignup("login")} className="hidden rounded-lg px-4 py-2 text-sm font-medium text-gray-300 hover:bg-[#111111] sm:block">Log in</button>
            <button onClick={() => openSignup("join")} className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black hover:bg-gray-200 sm:px-4 sm:text-sm">Join Zinsky Africa</button>
          </div>
        </div>
        <div className="px-3 pb-3 lg:hidden">
          <input type="text" placeholder="Search projects, people and ideas..." className="w-full rounded-full border border-[#262626] bg-[#111111] px-4 py-2.5 text-sm text-white placeholder:text-gray-500 outline-none focus:border-[#059669]" />
        </div>
      </header>

      <div className="shrink-0 border-b border-[#262626] bg-black">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-3 py-3 sm:px-5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {["Home","Projects","My Investment","Public Domain","Upgrade Certification","Messages","My Profile","Settings"].map((item, index) => (
            <button key={item} onClick={() => { if (index !== 0) openSignup("join"); }} className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap ${index === 0 ? "bg-white text-black" : "bg-[#111111] text-gray-300 hover:bg-[#1F1F1F]"}`}>{item}</button>
          ))}
        </div>
      </div>

      <div ref={containerRef} className="mx-auto flex w-full max-w-7xl flex-1 gap-0 overflow-hidden overflow-x-hidden px-3 py-4 sm:px-5 sm:py-6">
        <section className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden pb-10 pr-0 lg:pr-6">
          <div className="mb-6 rounded-2xl border border-[#262626] bg-[#111111] p-5 text-white sm:p-7 md:p-9">
            <p className="mb-2 text-xs font-bold tracking-wide text-[#D4AF37] sm:text-sm">★ LETS DO THE WORK • LETS FUND THE PROJECT</p>
            <h1 className="mb-3 text-2xl leading-tight font-bold sm:text-3xl md:text-4xl">Where Skills Meet Financial support.</h1>
            <p className="max-w-xl text-sm leading-6 text-gray-400 md:text-base select-text">Discover innovative projects, showcase your abilities, learn new skills and connect with people who can help turn ideas into reality.</p>
            <button onClick={() => openSignup("join")} className="mt-6 w-full rounded-lg bg-[#059669] px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 sm:w-auto">Explore Zinsky Africa</button>
          </div>
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[["＋","Post a Project"],["▣","Explore Projects"],["◎","Find a Mentor"],["▶","Upgrade Certification"]].map(([icon, label]) => (
              <button key={label} onClick={() => openSignup("join")} className="rounded-xl border border-[#262626] bg-[#111111] p-4 text-left transition hover:border-[#059669] hover:shadow-sm">
                <span className="mb-2 block text-2xl text-[#059669]">{icon}</span><span className="text-xs font-semibold text-white sm:text-sm">{label}</span>
              </button>
            ))}
          </div>
          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Community Feed</h2><button onClick={() => openSignup("join")} className="text-sm font-semibold text-[#059669]">Explore all</button></div>
          <article className="mb-4 rounded-xl border border-[#262626] bg-[#111111] p-4 sm:p-5">
            <div className="mb-4 flex items-center gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1F1F1F] font-bold text-white">JD</div><div className="min-w-0"><p className="truncate text-sm font-bold">John Developer</p><p className="text-xs text-gray-500">Software Developer · 2 hours ago</p></div></div>
            <p className="mb-4 text-sm leading-6 text-gray-300 select-text">Excited to share a new application I&apos;m developing. The goal is to make digital services more accessible to African businesses. I&apos;m looking forward to connecting with other developers and potential collaborators.</p>
            <div className="mb-4 flex h-48 items-center justify-center rounded-lg bg-gradient-to-br from-[#1F1F1F] to-[#0F2A1F]"><span className="text-sm font-medium text-gray-500">Project demonstration area</span></div>
            <div className="flex gap-6 border-t border-[#262626] pt-4 text-sm text-gray-400"><button onClick={() => openSignup("join")}>♡ Like</button><button onClick={() => openSignup("join")}>Comment</button><button onClick={() => openSignup("join")}>Share</button></div>
          </article>
          <article className="rounded-xl border border-[#262626] bg-[#111111] p-4 sm:p-5">
            <div className="mb-4 flex items-center gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F2A1F] font-bold text-[#059669]">AM</div><div className="min-w-0"><p className="truncate text-sm font-bold">Ada Mentor</p><p className="text-xs text-gray-500">Educator · 5 hours ago</p></div></div>
            <p className="mb-4 text-sm leading-6 text-gray-300 select-text">Learning is one of the most important investments anyone can make. I&apos;ll be sharing practical business development lessons and resources here.</p>
            <div className="flex gap-6 border-t border-[#262626] pt-4 text-sm text-gray-400"><button onClick={() => openSignup("join")}>♡ Like</button><button onClick={() => openSignup("join")}>Comment</button><button onClick={() => openSignup("join")}>Share</button></div>
          </article>
        </section>
        <div onMouseDown={startDrag} onDoubleClick={() => setRightWidth(280)} className="group relative hidden w-[14px] shrink-0 cursor-col-resize items-center justify-center lg:flex" title="Drag to resize • Double-click to reset"><div className="h-full w-[3px] rounded-full bg-[#262626] group-hover:bg-[#059669] group-active:bg-[#059669]" /><div className="absolute flex h-10 w-6 items-center justify-center rounded-full bg-[#1F1F1F] text-[10px] text-gray-400 opacity-0 shadow-lg group-hover:opacity-100">↔</div></div>
        <aside className="hidden space-y-5 overflow-y-auto pl-6 lg:block" style={{ width: rightWidth }}>
          <div className="rounded-xl border border-[#262626] bg-[#111111] p-5"><div className="mb-2 flex items-center justify-between"><h3 className="font-bold">Explore Projects</h3><span className="rounded-full bg-[#D4AF37]/15 px-2 py-1 text-[10px] font-bold text-[#D4AF37]">★ PREMIUM</span></div><div className="mb-4"><p className="text-sm font-semibold">HealthTech Innovation</p><p className="mt-1 text-xs text-gray-500">Healthcare technology</p></div><div className="mb-4"><p className="text-sm font-semibold">Smart Agriculture</p><p className="mt-1 text-xs text-gray-500">Agricultural technology</p></div><button onClick={() => openSignup("join")} className="text-sm font-semibold text-[#059669]">Discover more →</button></div>
          <div className="rounded-xl border border-[#D4AF37]/30 bg-[#111111] p-5 text-white"><h3 className="mb-1 font-bold">Learning on Zinsky Africa</h3><p className="mb-1 text-xs font-bold text-[#D4AF37]">INVEST IN YOURSELF</p><p className="mb-4 text-sm leading-6 text-gray-400 select-text">Discover educational content, practical tutorials and professional development opportunities.</p><button onClick={() => openSignup("join")} className="w-full rounded-lg bg-[#059669] py-3 text-sm font-semibold text-white hover:bg-emerald-700">Explore Learning</button></div>
          <div className="px-2 text-xs leading-6 text-gray-500">About · Privacy · Terms · Help<br />© 2026 Zinsky Africa</div>
          <p className="px-2 text-[11px] text-gray-600">↔ Drag to resize • Double-click to reset</p>
        </aside>
      </div>

      {showSignup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4" onClick={closeSignup}>
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#262626] bg-[#111111] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white sm:text-2xl">{mode === "join" ? "Join " : "Welcome back to "}<span className="text-white">Zinsky</span> <span className="text-[#059669]">Africa</span></h2>
              <button onClick={closeSignup} className="rounded-full bg-[#1F1F1F] px-3 py-1 text-lg font-bold text-white">×</button>
            </div>
            <p className="mb-1 text-sm text-gray-400">{mode === "join" ? "Join to like, comment, post and connect with investors." : "Log in to continue to Zinsky Africa."}</p>
            <p className="mb-5 text-xs font-bold text-[#D4AF37]">★ TRUSTED • SECURE • GROWTH</p>
            {error && <p className="mb-3 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
            {mode === "join" && (
              <>
                <label className="mb-1 block text-sm font-semibold text-white">Full Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="mb-3 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm text-white placeholder:text-gray-500 outline-none focus:border-[#059669]" />
              </>
            )}
            <label className="mb-1 block text-sm font-semibold text-white">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mb-3 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm text-white placeholder:text-gray-500 outline-none focus:border-[#059669]" />
            <label className="mb-1 block text-sm font-semibold text-white">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create password" className="mb-3 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm text-white placeholder:text-gray-500 outline-none focus:border-[#059669]" />
            {mode === "join" && (
              <>
                <label className="mb-1 block text-sm font-semibold text-white">Confirm Password</label>
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm password" className="mb-3 w-full rounded-lg border border-[#262626] bg-black px-4 py-3 text-sm text-white placeholder:text-gray-500 outline-none focus:border-[#059669]" />
                <label className="mb-4 flex gap-2 text-xs text-gray-400"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /> I agree to Zinsky Africa Terms & Privacy</label>
              </>
            )}
            <button onClick={handleSubmit} disabled={loading} className="w-full rounded-lg bg-white py-3 text-sm font-bold text-black hover:bg-gray-200 disabled:opacity-50">
              {loading ? "Please wait..." : mode === "join" ? "Create Account - It's Free" : "Log In"}
            </button>
            <button onClick={handleGoogle} className="mt-2 w-full rounded-lg border border-[#262626] bg-black py-3 text-sm font-bold text-white">Continue with Google</button>
            <div className="mt-4 flex justify-between text-xs">
              {mode === "login" && <button onClick={handleForgot} className="underline text-gray-400">Forgot password?</button>}
              <button onClick={() => setMode(mode === "join" ? "login" : "join")} className="underline font-semibold text-white">{mode === "join" ? "Already have an account? Log In" : "Don't have an account? Join"}</button>
            </div>
            <p className="mt-4 text-center text-xs text-gray-500">By joining, you agree to Zinsky Africa Terms & Privacy.</p>
          </div>
        </div>
      )}
    </main>
  );
}