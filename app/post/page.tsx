import { createClient } from "@/lib/supabase/server";
import { Metadata } from "next";
import Link from "next/link";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: post } = await supabase.from("posts").select("*, profiles(full_name, username, avatar_url)").eq("id", id).single();
  if (!post) return { title: "Post | Zinsky Africa" };
  return {
    title: `${post.heading || "Post"} | Zinsky Africa`,
    description: post.content?.slice(0, 150) || "See this post on Zinsky Africa",
    openGraph: {
      title: post.heading || "Post on Zinsky Africa",
      description: post.content?.slice(0, 150) || "",
      images: post.media_url ? [{ url: post.media_url }] : [],
      type: "article",
      siteName: "Zinsky Africa",
    },
    twitter: {
      card: "summary_large_image",
      title: post.heading || "Post on Zinsky Africa",
      description: post.content?.slice(0, 150) || "",
      images: post.media_url ? [post.media_url] : [],
    },
  };
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: post } = await supabase.from("posts").select("*, profiles(full_name, username, avatar_url)").eq("id", id).single();
  if (!post) return <main className="flex h-screen items-center justify-center bg-black text-white">Post not found</main>;
  return (
    <main className="mx-auto min-h-screen max-w-2xl bg-black p-4 text-white">
      <Link href="/dashboard" className="mb-4 inline-block text-sm text-[#059669]">← Back to Zinsky Africa</Link>
      <div className="rounded-2xl border border-[#262626] bg-[#111111] p-5">
        <div className="mb-4 flex items-center gap-3">
          {post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} className="h-11 w-11 rounded-full object-cover" /> : <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0F2A1F] font-bold text-[#059669]">{post.profiles?.full_name?.[0] || "Z"}</div>}
          <div><p className="font-bold">{post.profiles?.full_name}</p><p className="text-xs text-gray-500">@{post.profiles?.username} • {new Date(post.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</p></div>
        </div>
        {post.heading && <h1 className="mb-2 text-2xl font-bold">{post.heading}</h1>}
        {post.content && <p className="mb-4 leading-6 text-gray-200">{post.content}</p>}
        {post.media_url && post.media_type === "image" && <img src={post.media_url} className="w-full rounded-lg bg-black object-contain" />}
        {post.media_url && post.media_type === "video" && <video src={post.media_url} controls className="w-full rounded-lg bg-black" />}
        <Link href="/dashboard" className="mt-5 block w-full rounded-lg bg-[#059669] py-3 text-center font-bold">Join the conversation on Zinsky Africa</Link>
      </div>
    </main>
  );
}