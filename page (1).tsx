 "use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";

type FileItem = {
  url: string;
  pathname: string;
  size: number;
  uploadedAt: string;
};

type UploadItem = { id: string; name: string; progress: number; status: "uploading" | "done" | "error"; error?: string };

function basename(path: string) {
  return path.split("/").pop() || path;
}
function folderOf(path: string) {
  const i = path.lastIndexOf("/");
  return i >= 0 ? path.slice(0, i) : "";
}
function bytes(n: number) {
  if (!n) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), units.length - 1);
  return `${(n / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}
function kind(path: string) {
  const ext = path.split(".").pop()?.toLowerCase() || "";
  if (["jpg","jpeg","png","gif","webp","svg","bmp"].includes(ext)) return "image";
  if (["mp4","webm","mov","m4v","avi"].includes(ext)) return "video";
  if (ext === "pdf") return "pdf";
  return "file";
}

export default function Dashboard() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [q, setQ] = useState("");
  const [folder, setFolder] = useState("");
  const [sort, setSort] = useState<"date"|"name"|"size">("date");
  const [asc, setAsc] = useState(false);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [preview, setPreview] = useState<FileItem | null>(null);
  const [drag, setDrag] = useState(false);
  const [dark, setDark] = useState(false);
  const [notice, setNotice] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (folder) params.set("folder", folder);
    const r = await fetch(`/api/files?${params}`);
    if (r.status === 401) return router.replace("/login");
    const data = await r.json();
    setFiles(data.files || []);
  }

  useEffect(() => { load(); }, [q, folder]);

  const folders = useMemo(() => {
    const set = new Set<string>();
    files.forEach((f) => {
      const parts = f.pathname.split("/");
      if (parts.length > 1) set.add(parts[0]);
    });
    return [...set].sort();
  }, [files]);

  const visible = useMemo(() => {
    const copy = [...files];
    copy.sort((a,b) => {
      let x: string | number, y: string | number;
      if (sort === "name") { x = basename(a.pathname).toLowerCase(); y = basename(b.pathname).toLowerCase(); }
      else if (sort === "size") { x = a.size; y = b.size; }
      else { x = a.uploadedAt; y = b.uploadedAt; }
      const cmp = x < y ? -1 : x > y ? 1 : 0;
      return asc ? cmp : -cmp;
    });
    return copy;
  }, [files, sort, asc]);

  async function uploadFiles(list: FileList | File[]) {
    const arr = Array.from(list);
    const items = arr.map((f) => ({ id: crypto.randomUUID(), name: f.name, progress: 0, status: "uploading" as const }));
    setUploads(items);

    await Promise.all(arr.map(async (file, index) => {
      const id = items[index].id;
      try {
        const path = folder ? `${folder}/${file.name}` : file.name;
        await upload(path, file, {
          access: "private",
          handleUploadUrl: "/api/blob/upload",
          multipart: file.size > 10 * 1024 * 1024,
          onUploadProgress: ({ percentage }) => {
            setUploads((u) => u.map((x) => x.id === id ? { ...x, progress: Math.round(percentage) } : x));
          }
        });
        setUploads((u) => u.map((x) => x.id === id ? { ...x, progress: 100, status: "done" } : x));
      } catch (e) {
        setUploads((u) => u.map((x) => x.id === id ? { ...x, status: "error", error: e instanceof Error ? e.message : "Upload gagal" } : x));
      }
    }));

    await load();
    setTimeout(() => setUploads([]), 2500);
  }

  async function remove(file: FileItem) {
    if (!confirm(`Hapus "${basename(file.pathname)}"?`)) return;
    const r = await fetch("/api/files", { method: "DELETE", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ url: file.url }) });
    if (!r.ok) setNotice("Gagal menghapus file.");
    else { setNotice("File dihapus."); await load(); }
  }

  async function rename(file: FileItem) {
    const next = prompt("Nama file baru:", basename(file.pathname));
    if (!next || next === basename(file.pathname)) return;
    const r = await fetch("/api/files", { method: "PATCH", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ url: file.url, pathname: file.pathname, name: next }) });
    const data = await r.json();
    if (!r.ok) setNotice(data.error || "Rename gagal.");
    else { setNotice("File berhasil di-rename."); await load(); }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  return (
    <main className={dark ? "app dark" : "app"}>
      <aside className="sidebar">
        <div className="side-brand"><span>🔐</span><b>Private Cloud</b></div>
        <button className={!folder ? "nav active" : "nav"} onClick={() => setFolder("")}>📁 Semua File</button>
        <div className="side-title">FOLDER</div>
        {folders.map((f) => <button key={f} className={folder === f ? "nav active" : "nav"} onClick={() => setFolder(f)}>📂 {f}</button>)}
        <div className="side-bottom">
          <button className="nav" onClick={() => setDark(!dark)}>🌙 {dark ? "Light Mode" : "Dark Mode"}</button>
          <button className="nav" onClick={logout}>↪ Logout</button>
        </div>
      </aside>

      <section className="content">
        <header className="header">
          <div><h1>{folder ? folder : "My Files"}</h1><p>{files.length} file{files.length === 1 ? "" : "s"}</p></div>
          <button className="btn primary" onClick={() => input.current?.click()}>＋ Upload</button>
          <input ref={input} type="file" multiple hidden onChange={(e) => e.target.files && uploadFiles(e.target.files)} />
        </header>

        <div
          className={drag ? "dropzone dragging" : "dropzone"}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); uploadFiles(e.dataTransfer.files); }}
        >
          <b>Tarik file ke sini</b><span> atau klik tombol Upload • semua tipe file didukung</span>
        </div>

        <div className="toolbar">
          <div className="search">🔍 <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari file..." /></div>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="date">Tanggal</option><option value="name">Nama</option><option value="size">Ukuran</option></select>
          <button className="icon-btn" onClick={() => setAsc(!asc)}>{asc ? "↑" : "↓"}</button>
          <button className="icon-btn" onClick={load}>↻</button>
        </div>

        {notice && <div className="notice">{notice}</div>}

        {uploads.length > 0 && <div className="uploads">
          <b>Upload</b>
          {uploads.map((u) => <div className="upload-row" key={u.id}><span className="upload-name">{u.name}</span><div className="progress"><i style={{width: `${u.progress}%`}} /></div><span>{u.status === "error" ? "Error" : `${u.progress}%`}</span></div>)}
        </div>}

        <div className="file-grid">
          {visible.map((file) => {
            const k = kind(file.pathname);
            return <article className="file-card" key={file.url}>
              <button className="preview" onClick={() => setPreview(file)}>
                {k === "image" ? <img src={`/api/files/download?url=${encodeURIComponent(file.url)}`} alt="" /> : <div className="big-icon">{k === "video" ? "🎬" : k === "pdf" ? "📕" : "📄"}</div>}
              </button>
              <div className="file-card-body">
                <b title={basename(file.pathname)}>{basename(file.pathname)}</b>
                <span>{bytes(file.size)} • {new Date(file.uploadedAt).toLocaleDateString("id-ID")}</span>
                <div className="actions">
                  <a className="small-btn" href={`/api/files/download?url=${encodeURIComponent(file.url)}`}>Download</a>
                  <button className="small-btn" onClick={() => rename(file)}>Rename</button>
                  <button className="small-btn danger" onClick={() => remove(file)}>Hapus</button>
                </div>
              </div>
            </article>
          })}
        </div>

        {!visible.length && <div className="empty"><div>📂</div><b>Belum ada file</b><span>Upload file pertama Anda.</span></div>}
      </section>

      {preview && <div className="modal" onClick={() => setPreview(null)}>
        <div className="modal-inner" onClick={(e) => e.stopPropagation()}>
          <div className="modal-head"><b>{basename(preview.pathname)}</b><button onClick={() => setPreview(null)}>✕</button></div>
          {kind(preview.pathname) === "image" && <img className="modal-media" src={`/api/files/download?url=${encodeURIComponent(preview.url)}`} alt="" />}
          {kind(preview.pathname) === "video" && <video className="modal-media" controls src={`/api/files/download?url=${encodeURIComponent(preview.url)}`} />}
          {kind(preview.pathname) === "pdf" && <iframe className="pdf" src={`/api/files/download?url=${encodeURIComponent(preview.url)}`} />}
          {kind(preview.pathname) === "file" && <div className="unsupported">Preview tidak tersedia untuk tipe file ini.<br /><a href={`/api/files/download?url=${encodeURIComponent(preview.url)}`}>Download file</a></div>}
        </div>
      </div>}
    </main>
  );
}
