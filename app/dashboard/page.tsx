"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Comment = { id: number; author: string; text: string };
type Post = { id: string; heading: string; text: string; mediaUrl: string; mediaType: "image" | "video" | ""; createdAt: number; likes: number; liked: boolean; comments: Comment[]; shares: number; authorName: string; authorUsername: string; authorAvatar: string };

function formatTime(createdAt: number) {
  const diff = Date.now() - createdAt;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min${mins > 1 ? "s" : ""} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return new Date(createdAt).toLocaleDateString("en-NG", { weekday: "long" });
  return new Date(createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

export default function Dashboard() {
  const router = useRouter();
  const supabase = createClient();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rightWidth, setRightWidth] = useState(280);
  const [showSignOut, setShowSignOut] = useState(false);
  const [postHeading, setPostHeading] = useState("");
  const [postText, setPostText] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video" | "">("");
  const [mediaName, setMediaName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [showAllComments, setShowAllComments] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [fullPost, setFullPost] = useState<Post | null>(null);
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [posting, setPosting] = useState(false);
  const isDragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const postBoxRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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
      // Load real posts from Supabase - newest first
      const { data: allPosts } = await supabase.from("posts").select("*").order("created_at", { ascending: false }).limit(50);
      if (allPosts && allPosts.length > 0) {
        const userIds = [...new Set(allPosts.map((x: any) => x.user_id))];
        const { data: profiles } = await supabase.from("profiles").select("id, full_name, username, avatar_url").in("id", userIds);
        const map: any = {};
        (profiles || []).forEach((pr: any) => { map[pr.id] = pr; });
        setPosts(allPosts.map((x: any) => ({
          id: x.id, heading: x.heading || "", text: x.content || "", mediaUrl: x.media_url || "", mediaType: x.media_type || "",
          createdAt: new Date(x.created_at).getTime(), likes: x.likes_count || 0, liked: false, comments: [], shares: 0,
          authorName: map[x.user_id]?.full_name || "Zinsky User", authorUsername: map[x.user_id]?.username || "", authorAvatar: map[x.user_id]?.avatar_url || "",
        })));
      }
      setLoading(false);
    }
    load();
  }, []);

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

  async function handleSignOut() { await supabase.auth.signOut(); router.push("/"); }
  function goToPostBox() { postBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => { document.getElementById("community-post-heading")?.focus(); }, 400); }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setMediaUrl(url); setMediaName(file.name);
    if (file.type.startsWith("video")) setMediaType("video"); else setMediaType("image");
  }

  // SAVE TO SUPABASE - gets real ID + real link /post/[id]
  async function handlePost() {
    if (!postHeading.trim() && !postText.trim() && !mediaUrl) { alert("Add a heading, write something, or add a photo / video first."); return; }
    setPosting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setPosting(false); return; }
    let finalMediaUrl = "";
    if (selectedFile) {
      const fileName = `${user.id}/${Date.now()}-${selectedFile.name}`;
      const { error } = await supabase.storage.from("post-media").upload(fileName, selectedFile);
      if (!error) {
        const { data } = supabase.storage.from("post-media").getPublicUrl(fileName);
        finalMediaUrl = data.publicUrl;
      }
    }
    const { data, error } = await supabase.from("posts").insert({ user_id: user.id, heading: postHeading.trim(), content: postText.trim(), media_url: finalMediaUrl, media_type: mediaType }).select().single();
    setPosting(false);
    if (error) { alert("Could not save post: " + error.message + "\n\nDid you run the SQL in Step 1?"); return; }
    const newPost: Post = { id: data.id, heading: data.heading || "", text: data.content || "", mediaUrl: data.media_url || "", mediaType: data.media_type || "", createdAt: new Date(data.created_at).getTime(), likes: 0, liked: false, comments: [], shares: 0, authorName: profile?.full_name || "You", authorUsername: profile?.username || "", authorAvatar: profile?.avatar_url || "" };
    setPosts([newPost, ...posts]);
    setPostHeading(""); setPostText(""); setMediaUrl(""); setMediaType(""); setMediaName(""); setSelectedFile(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function toggleLike(id: string) { setPosts(posts.map(p => p.id === id ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 } : p)); }
  function addComment(id: string) {
    if (!commentText.trim()) return;
    const c = { id: Date.now(), author: profile?.full_name || "You", text: commentText.trim() };
    setPosts(posts.map(p => p.id === id ? { ...p, comments: [...p.comments, c] } : p));
    setCommentText("");
  }
  function openShare(post: Post) { setSharePost(post); setPosts(posts.map(p => p.id === post.id ? { ...p, shares: p.shares + 1 } : p)); }
  function shareTextOf(post: Post) { return `${post.heading ? `*${post.heading}*\n\n` : ""}${post.text}\n\nSee full post here: ${window.location.origin}/post/${post.id}`; }
  function downloadMedia(post: Post) { if (!post.mediaUrl) return; const a = document.createElement("a"); a.href = post.mediaUrl; a.download = post.mediaType === "video" ? "zinsky-video.mp4" : "zinsky-image.jpg"; document.body.appendChild(a); a.click(); a.remove(); }

  if (loading) return <main className="flex h-screen items-center justify-center bg-black text-white">Loading...</main>;
  const displayName = profile?.full_name || "Welcome";
  const avatarUrl = (profile as any)?.avatar_url || "";

  return (
    <main className="flex h-screen flex-col overflow-hidden bg-black text-white select-none overflow-x-hidden">
      {sharePost && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/90 p-4" onClick={() => setSharePost(null)}>
          <div className="w-full max-w-md rounded-2xl border border-[#262626] bg-[#111111] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Share this post</h2><button onClick={() => setSharePost(null)} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-black">✕</button></div>
            <div className="mb-4 rounded-xl border border-[#262626] bg-black p-3">
              {sharePost.heading && <p className="mb-1 text-sm font-bold">{sharePost.heading}</p>}
              {sharePost.text && <p className="line-clamp-3 text-xs leading-5 text-gray-400">{sharePost.text}</p>}
              {sharePost.mediaUrl && sharePost.mediaType === "image" && <img src={sharePost.mediaUrl} className="mt-2 h-32 w-full rounded-lg object-cover" />}
              {sharePost.mediaUrl && sharePost.mediaType === "video" && <video src={sharePost.mediaUrl} className="mt-2 h-32 w-full rounded-lg bg-black object-cover" />}
              <p className="mt-2 break-all text-[11px] text-[#059669]">{window.location.origin}/post/{sharePost.id}</p>
            </div>
            <p className="mb-3 text-xs leading-5 text-gray-400">Like YouTube — share the link. WhatsApp will show your Heading + Image preview. Friend taps it → opens your full post.</p>
            <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(shareTextOf(sharePost))}`, "_blank")} className="mb-2 w-full rounded-lg bg-[#25D366] py-3 text-sm font-bold text-black">💬 Share Link to WhatsApp</button>
            <button onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${window.location.origin}/post/${sharePost.id}`)}`, "_blank")} className="mb-2 w-full rounded-lg bg-[#1877F2] py-3 text-sm font-bold text-white">Share Link to Facebook</button>
            <button onClick={async () => { await navigator.clipboard.writeText(shareTextOf(sharePost)); alert("Link copied! Paste in WhatsApp — preview will appear."); }} className="mb-2 w-full rounded-lg bg-white py-3 text-sm font-bold text-black">📋 Copy Link</button>
            {sharePost.mediaUrl && <button onClick={() => downloadMedia(sharePost)} className="w-full rounded-lg border border-[#262626] bg-[#1F1F1F] py-3 text-sm font-bold">⬇️ Download Image / Video</button>}
          </div>
        </div>
      )}

      {fullPost && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/95 p-4" onClick={() => setFullPost(null)}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#262626] bg-[#111111] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {fullPost.authorAvatar ? <img src={fullPost.authorAvatar} className="h-11 w-11 rounded-full object-cover" /> : <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0F2A1F] font-bold text-[#059669]">{fullPost.authorName?.[0]}</div>}
                <div><p className="text-sm font-bold">{fullPost.authorName}</p><p className="text-xs text-gray-500">@{fullPost.authorUsername} · {formatTime(fullPost.createdAt)}</p></div>
              </div>
              <button onClick={() => setFullPost(null)} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-black">✕ Close</button>
            </div>
            {fullPost.heading && <h2 className="mb-2 text-lg font-bold leading-6">{fullPost.heading}</h2>}
            {fullPost.text && <p className="mb-4 text-sm leading-6 text-gray-200 select-text">{fullPost.text}</p>}
            {fullPost.mediaUrl && fullPost.mediaType === "image" && <img src={fullPost.mediaUrl} className="mb-4 max-h-[70vh] w-full rounded-lg bg-black object-contain" />}
            {fullPost.mediaUrl && fullPost.mediaType === "video" && <video src={fullPost.mediaUrl} controls autoPlay className="mb-4 max-h-[70vh] w-full rounded-lg bg-black" />}
          </div>
        </div>
      )}

      {showSignOut && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4" onClick={() => setShowSignOut(false)}>
          <div className="w-full max-w-sm rounded-2xl border border-[#262626] bg-[#111111] p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-2xl">⚠️</div>
            <h2 className="mb-2 text-lg font-bold">Sign out?</h2>
            <p className="mb-5 text-sm leading-6 text-gray-400">Are you sure you want to sign out of Zinsky Africa, {displayName}? You will need to log in again to continue.</p>
            <button onClick={handleSignOut} className="w-full rounded-lg bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700">Yes, Sign Out</button>
            <button onClick={() => setShowSignOut(false)} className="mt-2 w-full rounded-lg bg-white py-3 text-sm font-bold text-black">Continue — Don&apos;t Sign Out</button>
            <button onClick={() => setShowSignOut(false)} className="mt-2 w-full py-2 text-xs text-gray-500">Cancel</button>
          </div>
        </div>
      )}

      <header className="z-50 shrink-0 border-b border-[#262626] bg-black">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-5 sm:py-4">
          <div className="shrink-0 text-lg font-bold tracking-tight whitespace-nowrap sm:text-2xl">Zinsky <span className="text-[#059669]">Africa</span></div>
          <div className="hidden lg:block"><input type="text" placeholder="Search projects, people and ideas..." className="w-72 rounded-full border border-[#262626] bg-white px-5 py-2.5 text-sm text-black placeholder:text-gray-400 outline-none focus:border-[#059669] xl:w-96" /></div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button onClick={() => router.push("/messages")} className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#262626] bg-[#111111] text-lg">🔔<span className="absolute top-2 right-2 flex h-2 w-2 rounded-full bg-red-500"></span></button>
            <button onClick={() => router.push("/profile")} className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-[#059669] bg-[#0F2A1F] font-bold text-[#059669]">{avatarUrl ? <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" /> : (displayName?.[0] || "Z")}</button>
            <button onClick={() => setShowSignOut(true)} className="rounded-lg border border-[#262626] bg-[#111111] px-3 py-2 text-xs font-semibold text-red-400 hover:bg-[#1F1F1F] sm:px-4 sm:text-sm">Sign Out</button>
          </div>
        </div>
        <div className="px-3 pb-3 lg:hidden"><input type="text" placeholder="Search projects, people and ideas..." className="w-full rounded-full border border-[#262626] bg-white px-4 py-2.5 text-sm text-black placeholder:text-gray-400 outline-none focus:border-[#059669]" /></div>
      </header>

      <div className="shrink-0 border-b border-[#262626] bg-black">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-3 py-3 sm:px-5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navTabs.map((item) => (<button key={item.label} onClick={() => router.push(item.href)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap ${item.label === "Home" ? "bg-white text-black" : "bg-[#111111] text-gray-300 hover:bg-[#1F1F1F]"}`}>{item.label}</button>))}
        </div>
      </div>

      <div ref={containerRef} className="mx-auto flex w-full max-w-7xl flex-1 gap-0 overflow-hidden overflow-x-hidden px-3 py-4 sm:px-5 sm:py-6">
        <section className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden pb-10 pr-0 lg:pr-6">
          <div className="mb-6 rounded-2xl border border-[#262626] bg-[#111111] p-5 text-white sm:p-7 md:p-9">
            <p className="mb-2 text-xs font-bold tracking-wide text-[#D4AF37] sm:text-sm">★ LETS DO THE WORK • LETS FUND THE PROJECT</p>
            <h1 className="mb-3 text-2xl leading-tight font-bold sm:text-3xl md:text-4xl">Welcome back, {displayName} 👋</h1>
            <p className="max-w-xl text-sm leading-6 text-gray-400 md:text-base select-text">Here&apos;s what&apos;s happening in your network today. Discover innovative projects, showcase your abilities, learn new skills and connect with people who can help turn ideas into reality.</p>
            <div className="mt-6 flex flex-wrap gap-3"><button onClick={() => router.push("/projects")} className="rounded-lg bg-[#059669] px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700">＋ Submit Your Project</button></div>
            <p className="mt-4 text-xs text-gray-500">@{profile?.username} • {profile?.headline || "Add your headline in Edit Profile"}</p>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <button onClick={goToPostBox} className="rounded-xl border border-[#262626] bg-[#111111] p-4 text-left transition hover:border-[#059669] hover:shadow-sm"><span className="mb-2 block text-2xl text-[#059669]">💬</span><span className="text-xs font-semibold text-white sm:text-sm">What&apos;s On Your Mind?</span></button>
            <button onClick={() => router.push("/projects")} className="rounded-xl border border-[#262626] bg-[#111111] p-4 text-left transition hover:border-[#059669] hover:shadow-sm"><span className="mb-2 block text-2xl text-[#059669]">▣</span><span className="text-xs font-semibold text-white sm:text-sm">Explore Projects</span></button>
            <button onClick={() => router.push("/public-domain")} className="rounded-xl border border-[#262626] bg-[#111111] p-4 text-left transition hover:border-[#059669] hover:shadow-sm"><span className="mb-2 block text-2xl text-[#059669]">◎</span><span className="text-xs font-semibold text-white sm:text-sm">Find a Mentor</span></button>
            <button onClick={() => router.push("/certification")} className="rounded-xl border border-[#262626] bg-[#111111] p-4 text-left transition hover:border-[#059669] hover:shadow-sm"><span className="mb-2 block text-2xl text-[#059669]">▶</span><span className="text-xs font-semibold text-white sm:text-sm">Upgrade Certification</span></button>
          </div>

          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Community Feed</h2><button onClick={() => router.push("/public-domain")} className="text-sm font-semibold text-[#059669]">Explore all</button></div>

          <div ref={postBoxRef} className="mb-4 rounded-xl border border-[#262626] bg-[#111111] p-4 sm:p-5">
            <div className="mb-3 flex items-start gap-3">
              {avatarUrl ? <img src={avatarUrl} className="h-11 w-11 shrink-0 rounded-full object-cover" /> : <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F2A1F] font-bold text-[#059669]">{displayName?.[0]}</div>}
              <input id="community-post-heading" value={postHeading} onChange={(e) => setPostHeading(e.target.value)} placeholder="Heading / Title of your post — e.g. My New Farm Idea" className="w-full rounded-full border border-[#262626] bg-white px-4 py-3 text-sm font-bold text-black placeholder:font-normal placeholder:text-gray-400 outline-none focus:border-[#059669]" />
            </div>
            <textarea value={postText} onChange={(e) => setPostText(e.target.value)} placeholder={`What's on your mind, ${displayName}? Write your story, idea or update here...`} rows={2} className="w-full rounded-xl border border-[#262626] bg-white px-4 py-3 text-sm text-black placeholder:text-gray-400 outline-none focus:border-[#059669]" />
            {mediaUrl && mediaType === "image" && (<div className="relative mt-3 h-64 overflow-hidden rounded-lg bg-black"><img src={mediaUrl} className="h-full w-full object-cover" /><button onClick={() => { setMediaUrl(""); setMediaType(""); setMediaName(""); setSelectedFile(null); }} className="absolute top-2 right-2 rounded-full bg-black/80 px-3 py-1 text-xs font-bold">✕ Remove</button></div>)}
            {mediaUrl && mediaType === "video" && (<div className="relative mt-3 h-64 overflow-hidden rounded-lg bg-black"><video src={mediaUrl} controls className="h-full w-full" /><button onClick={() => { setMediaUrl(""); setMediaType(""); setMediaName(""); setSelectedFile(null); }} className="absolute top-2 right-2 rounded-full bg-black/80 px-3 py-1 text-xs font-bold">✕ Remove</button></div>)}
            {mediaName && <p className="mt-2 truncate text-xs text-gray-500">📎 {mediaName}</p>}
            <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFile} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#262626] pt-3">
              <div className="flex flex-wrap gap-2"><button onClick={() => fileRef.current?.click()} className="rounded-full border border-[#262626] bg-[#1F1F1F] px-3 py-2 text-xs font-semibold">🖼️ Photo / Image</button><button onClick={() => fileRef.current?.click()} className="rounded-full border border-[#262626] bg-[#1F1F1F] px-3 py-2 text-xs font-semibold">🎥 Video</button><span className="self-center text-[11px] text-gray-500">Optional — you can post text only</span></div>
              <button onClick={handlePost} disabled={posting} className="rounded-lg bg-[#059669] px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">{posting ? "Posting..." : "Post"}</button>
            </div>
          </div>

          {posts.length === 0 && (<div className="rounded-xl border border-dashed border-[#262626] bg-[#111111] p-6 text-center"><p className="mb-1 text-sm font-bold">No posts yet</p><p className="text-xs leading-5 text-gray-500">Be the first to post. Add a heading, write your story — with or without a photo / video.</p></div>)}

          {posts.map((post) => {
            const sortedComments = [...post.comments].reverse();
            const visibleComments = showAllComments === post.id ? sortedComments : sortedComments.slice(0, 1);
            return (
            <article key={post.id} className="mb-4 rounded-xl border border-[#262626] bg-[#111111] p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-3">
                {post.authorAvatar ? <img src={post.authorAvatar} className="h-11 w-11 shrink-0 rounded-full object-cover" /> : <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F2A1F] font-bold text-[#059669]">{post.authorName?.[0]}</div>}
                <div className="min-w-0"><p className="truncate text-sm font-bold">{post.authorName}</p><p className="text-xs text-gray-500">@{post.authorUsername} · {formatTime(post.createdAt)}</p></div>
              </div>
              <button onClick={() => setFullPost(post)} className="block w-full text-left">
                {post.heading && <h2 className="mb-1 text-base font-bold leading-6">{post.heading}</h2>}
                <p className="mb-4 line-clamp-3 text-sm leading-6 text-gray-200 select-text">{post.text}</p>
              </button>
              {post.mediaUrl && post.mediaType === "image" && (<button onClick={() => setFullPost(post)} className="mb-2 block h-64 w-full cursor-zoom-in overflow-hidden rounded-lg bg-black"><img src={post.mediaUrl} className="h-full w-full object-cover" /><span className="mt-1 block text-center text-[11px] text-gray-500">Tap to view full post</span></button>)}
              {post.mediaUrl && post.mediaType === "video" && (<div className="mb-4 h-64 overflow-hidden rounded-lg bg-black"><video src={post.mediaUrl} controls className="h-full w-full object-cover" /></div>)}
              <p className="mb-2 text-xs text-gray-500">{post.likes > 0 ? `❤️ ${post.likes} like${post.likes > 1 ? "s" : ""}` : ""} {post.comments.length > 0 ? `• ${post.comments.length} comment${post.comments.length > 1 ? "s" : ""}` : ""} {post.shares > 0 ? `• ${post.shares} share${post.shares > 1 ? "s" : ""}` : ""}</p>
              <div className="flex gap-2 border-t border-[#262626] pt-4 text-sm sm:gap-6">
                <button onClick={() => toggleLike(post.id)} className={`flex-1 rounded-lg py-2 font-semibold ${post.liked ? "bg-red-500/10 text-red-400" : "text-gray-400 hover:bg-[#1F1F1F]"}`}>{post.liked ? "❤️ Liked" : "♡ Like"}</button>
                <button onClick={() => setOpenComments(openComments === post.id ? null : post.id)} className="flex-1 rounded-lg py-2 font-semibold text-gray-400 hover:bg-[#1F1F1F]">💬 Comment {post.comments.length > 0 ? `(${post.comments.length})` : ""}</button>
                <button onClick={() => openShare(post)} className="flex-1 rounded-lg py-2 font-semibold text-gray-400 hover:bg-[#1F1F1F]">↗️ Share</button>
              </div>
              {(openComments === post.id || post.comments.length > 0) && (
                <div className="mt-4 border-t border-[#262626] pt-4">
                  {post.comments.length > 1 && (<button onClick={() => setShowAllComments(showAllComments === post.id ? null : post.id)} className="mb-3 text-xs font-semibold text-[#059669]">{showAllComments === post.id ? "Hide comments ▲" : `View all ${post.comments.length} comments ▼`}</button>)}
                  {visibleComments.map((c) => (<div key={c.id} className="mb-2 flex gap-2"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F2A1F] text-xs font-bold text-[#059669]">{c.author[0]}</div><div className="rounded-xl bg-[#1F1F1F] px-3 py-2"><p className="text-xs font-bold">{c.author}</p><p className="text-sm text-gray-300">{c.text}</p></div></div>))}
                  {openComments === post.id && (<div className="mt-3 flex gap-2"><input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a comment..." className="w-full rounded-full border border-[#262626] bg-white px-4 py-2 text-sm text-black placeholder:text-gray-400 outline-none" /><button onClick={() => addComment(post.id)} className="shrink-0 rounded-full bg-[#059669] px-4 py-2 text-sm font-bold text-white">Send</button></div>)}
                </div>
              )}
            </article>
            );
          })}
        </section>

        <div onMouseDown={startDrag} onDoubleClick={() => setRightWidth(280)} className="group relative hidden w-[14px] shrink-0 cursor-col-resize items-center justify-center lg:flex" title="Drag to resize • Double-click to reset"><div className="h-full w-[3px] rounded-full bg-[#262626] group-hover:bg-[#059669] group-active:bg-[#059669]" /><div className="absolute flex h-10 w-6 items-center justify-center rounded-full bg-[#1F1F1F] text-[10px] text-gray-400 opacity-0 shadow-lg group-hover:opacity-100">↔</div></div>

        <aside className="hidden space-y-5 overflow-y-auto pl-6 lg:block" style={{ width: rightWidth }}>
          <div className="rounded-xl border border-[#262626] bg-[#111111] p-5"><div className="mb-3 flex items-center gap-3">{avatarUrl ? <img src={avatarUrl} className="h-11 w-11 rounded-full object-cover" /> : <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0F2A1F] font-bold text-[#059669]">{displayName?.[0]}</div>}<div><p className="text-sm font-bold">{displayName}</p><p className="text-xs text-gray-500">@{profile?.username}</p></div></div><button onClick={() => router.push("/profile")} className="w-full rounded-lg bg-white py-2.5 text-sm font-bold text-black">View My Profile</button></div>
          <div className="rounded-xl border border-[#262626] bg-[#111111] p-5"><div className="mb-2 flex items-center justify-between"><h3 className="font-bold">Explore Projects</h3><span className="rounded-full bg-[#D4AF37]/15 px-2 py-1 text-[10px] font-bold text-[#D4AF37]">★ PREMIUM</span></div><div className="mb-4"><p className="text-sm font-semibold">HealthTech Innovation</p><p className="mt-1 text-xs text-gray-500">Healthcare technology</p></div><div className="mb-4"><p className="text-sm font-semibold">Smart Agriculture</p><p className="mt-1 text-xs text-gray-500">Agricultural technology</p></div><button onClick={() => router.push("/projects")} className="text-sm font-semibold text-[#059669]">Discover more →</button></div>
          <div className="rounded-xl border border-[#D4AF37]/30 bg-[#111111] p-5 text-white"><h3 className="mb-1 font-bold">Learning on Zinsky Africa</h3><p className="mb-1 text-xs font-bold text-[#D4AF37]">INVEST IN YOURSELF</p><p className="mb-4 text-sm leading-6 text-gray-400 select-text">Discover educational content, practical tutorials and professional development opportunities.</p><button onClick={() => router.push("/certification")} className="w-full rounded-lg bg-[#059669] py-3 text-sm font-semibold text-white hover:bg-emerald-700">Explore Learning</button></div>
          <div className="px-2 text-xs leading-6 text-gray-500">About · Privacy · Terms · Help<br />© 2026 Zinsky Africa</div>
          <p className="px-2 text-[11px] text-gray-600">↔ Drag to resize • Double-click to reset</p>
        </aside>
      </div>
    </main>
  );
}