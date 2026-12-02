"use client";
import { useActionState, useRef, useState } from "react";
import { savePost } from "@/app/admin/actions";
import type { Category, Post } from "@/lib/data";
import { autoP, videoHtml } from "@/lib/content";
import { istNow } from "@/lib/format";
import { uploadImage, uploadVideo, videoThumbnail } from "@/lib/upload-client";

export default function PostForm({ cats, post, tags = "" }: { cats: Category[]; post?: Post; tags?: string }) {
  const [err, action, pending] = useActionState(savePost, undefined);
  const [image, setImage] = useState(post?.image ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [preview, setPreview] = useState(false);
  const [msg, setMsg] = useState("");
  const [lib, setLib] = useState<{ image: string; title: string }[] | null>(null);
  const findMedia = async (term: string) => {
    try { setLib(await (await fetch(`/api/media?q=${encodeURIComponent(term)}`)).json()); } catch { setMsg("Search failed"); }
  };
  const ta = useRef<HTMLTextAreaElement>(null);

  const wrap = (open: string, close = "") => {
    const el = ta.current!;
    const { selectionStart: s, selectionEnd: e } = el;
    setContent(content.slice(0, s) + open + content.slice(s, e) + close + content.slice(e));
    el.focus();
  };
  const pick = (cb: (url: string) => void) => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setMsg("Uploading…");
    try { cb(await uploadImage(f)); setMsg(""); } catch (x) { setMsg(String(x)); }
    e.target.value = "";
  };
  // a browsed video goes to R2; if the post has no featured image yet, a frame from the video becomes it
  const pickVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const url = await uploadVideo(f, (p) => setMsg(`Uploading video… ${p}%`));
      wrap(`<video controls preload="metadata" src="${url}"></video>`);
      if (!image) {
        const still = await videoThumbnail(f);
        if (still) setImage(await uploadImage(still));
      }
      setMsg("");
    } catch (x) { setMsg(x instanceof Error ? x.message : "Upload failed"); }
  };
  const date = (post?.published_at ?? istNow()).slice(0, 16);

  return (
    <form action={action} className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px] max-w-6xl">
      <input type="hidden" name="id" value={post?.id ?? ""} />
      <input type="hidden" name="content" value={content} />
      <div className="space-y-4 min-w-0">
        <h1 className="text-2xl font-extrabold">{post ? "Edit post" : "New post"}</h1>
        <input name="title" defaultValue={post?.title} placeholder="Title" className="field !text-xl !font-bold" required />
        <textarea name="excerpt" defaultValue={post?.excerpt} placeholder="Short excerpt (shown on cards & search)" rows={2} className="field" />
        <div>
          <div className="flex flex-wrap gap-1.5 mb-2 text-sm">
            <button type="button" title="Bold" aria-label="Bold" className="btn ghost sm" onClick={() => wrap("<strong>", "</strong>")}><b>B</b></button>
            <button type="button" title="Italic" aria-label="Italic" className="btn ghost sm" onClick={() => wrap("<em>", "</em>")}><i>I</i></button>
            <button type="button" className="btn ghost sm" onClick={() => wrap("<h2>", "</h2>")}>H2</button>
            <button type="button" className="btn ghost sm" onClick={() => wrap("<p>", "</p>")}>¶</button>
            <button type="button" className="btn ghost sm" onClick={() => { const u = prompt("Link URL"); if (u) wrap(`<a href="${u}">`, "</a>"); }}>Link</button>
            <button type="button" className="btn ghost sm" onClick={() => wrap("<blockquote>", "</blockquote>")}>Quote</button>
            <button type="button" className="btn ghost sm" onClick={() => {
              const u = prompt("Link to embed (YouTube, X, Instagram, Facebook, or a direct .mp4 / .webm link)");
              if (!u) return;
              const html = videoHtml(u);
              if (!html) return setMsg("Please paste a YouTube, X, Instagram or Facebook link, or a direct link to an .mp4, .webm or .mov file");
              setMsg("");
              wrap(html);
            }}>Video link</button>
            <label className="btn ghost sm">Browse video<input type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={pickVideo} /></label>
            <label className="btn ghost sm">Browse photo<input type="file" accept="image/*" hidden onChange={pick((u) => wrap(`<img src="${u}" alt="" />`))} /></label>
            <button type="button" className="btn ghost sm ml-auto" onClick={() => setPreview(!preview)}>{preview ? "Edit HTML" : "Preview"}</button>
          </div>
          {msg && <p role="status" className="text-sm text-muted mb-2">{msg}</p>}
          {preview ? (
            <div className="article border border-line rounded-lg p-4 min-h-96" dangerouslySetInnerHTML={{ __html: autoP(content) }} />
          ) : (
            <textarea ref={ta} value={content} onChange={(e) => setContent(e.target.value)} rows={22} className="field font-mono !text-sm" />
          )}
        </div>
      </div>
      <aside className="space-y-4 xl:pt-12">
        <div className="sticky bottom-0 z-10 bg-page py-3 xl:static xl:py-0"><button className="btn w-full !py-2.5" disabled={pending}>{pending ? "Saving…" : "Save"}</button></div>
        {err && <p className="text-sm text-accent">{err}</p>}
        <label className="block text-sm font-medium">Status
          <select name="status" defaultValue={post?.status ?? "published"} className="field mt-1"><option value="published">Published</option><option value="draft">Draft</option></select>
        </label>
        <label className="block text-sm font-medium">Category
          <select name="category_id" defaultValue={post?.category_id ?? 59} className="field mt-1">
            {cats.map((c) => <option key={c.id} value={c.id}>{c.parent_id ? "— " : ""}{c.name}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">Tags (comma separated)
          <input name="tags" defaultValue={tags} placeholder="kerala, politics" className="field mt-1" />
        </label>
        <label className="block text-sm font-medium">Slug (URL)
          <input name="slug" defaultValue={post?.slug} placeholder="auto: English translation of the title" className="field mt-1" />
        </label>
        <label className="block text-sm font-medium">Author
          <input name="author" defaultValue={post?.author ?? "web desk"} className="field mt-1" />
        </label>
        <label className="block text-sm font-medium">Publish date
          <input name="published_at" type="datetime-local" defaultValue={date} className="field mt-1" />
        </label>
        <div className="text-sm font-medium">Featured image
          {image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={image} alt="" className="mt-2 rounded-lg aspect-video object-cover w-full" />}
          <input type="hidden" name="image" value={image} />
          <div
            tabIndex={0}
            onPaste={async (e) => {
              const f = [...e.clipboardData.files].find((x) => x.type.startsWith("image/"));
              const text = e.clipboardData.getData("text").trim();
              if (!f && !/^https?:\/\//.test(text)) return;
              e.preventDefault();
              if (!f) return setImage(text);
              setMsg("Uploading…");
              try { setImage(await uploadImage(f)); setMsg(""); } catch (x) { setMsg(String(x)); }
            }}
            className="field mt-2 text-center text-muted font-normal cursor-text"
          >Click here, then press Ctrl+V to paste a copied photo</div>
          <label className="btn ghost sm mt-2 cursor-pointer">Browse photo<input type="file" accept="image/*" hidden onChange={pick(setImage)} /></label>
          <button type="button" className="btn ghost sm mt-2 ml-2" onClick={() => { setLib(lib ? null : []); if (!lib) findMedia(""); }}>Search library</button>
          {image && <button type="button" className="btn ghost sm mt-2 ml-2" onClick={() => setImage("")}>Remove</button>}
          {lib && (
            <div className="mt-2">
              <input
                placeholder="Search by post title, press Enter"
                className="field"
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); findMedia(e.currentTarget.value); } }}
              />
              <div className="grid grid-cols-3 gap-1.5 mt-2 max-h-72 overflow-y-auto">
                {lib.map((m) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={m.image} src={m.image} alt={m.title} title={m.title} loading="lazy" onClick={() => { setImage(m.image); setLib(null); }} className="aspect-video object-cover rounded cursor-pointer hover:opacity-80" />
                ))}
                {!lib.length && <p className="col-span-3 text-xs text-muted font-normal">No photos found</p>}
              </div>
            </div>
          )}
          {msg && <p className="text-xs text-muted mt-1">{msg}</p>}
        </div>
        {post?.status === "published" && (
          <div className="text-sm font-medium">Facebook preview not updating?
            <a href={`https://developers.facebook.com/tools/debug/?q=${encodeURIComponent(`${process.env.NEXT_PUBLIC_SITE_URL || "https://theecholive.com"}/${encodeURIComponent(post.slug)}`)}`} target="_blank" rel="noreferrer" className="btn ghost sm mt-2 block text-center">Refresh Facebook preview</a>
            <p className="text-xs text-muted font-normal mt-1">Opens Facebook&apos;s Sharing Debugger for this post. Click &quot;Scrape Again&quot; there, then share the link again.</p>
          </div>
        )}
      </aside>
    </form>
  );
}
