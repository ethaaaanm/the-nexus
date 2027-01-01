import React, { useState } from "react";
import { addDoc, collection, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";
import { newsDate } from "../home/News";
import EditRow, { useOpenRow } from "./EditRow";

const NEW = "new";
const asDay = (date) => (Number.isNaN(date.getTime()) ? "" : [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-"));

const PostForm = ({ post, onSave, onDelete, setUnsaved }) => {
  const [draft, setDraft] = useState({
    title: post?.title ?? "", content: (post?.content ?? "").replace(/\\n/g, "\n"), date: asDay(post ? newsDate(post.date) : new Date()),
  });
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (changes) => { setUnsaved(true); setDraft((previous) => ({ ...previous, ...changes })); };
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!draft.title.trim() || !draft.content.trim() || !draft.date) return setProblem("Add a title, a date and some text.");
    setProblem("");
    setBusy(true);
    await onSave(draft);
    return setBusy(false);
  };
  return (
    <form className="admin-form" onSubmit={handleSubmit} noValidate>
      <div className="form-line">
        <label className="field grow">Title<input type="text" value={draft.title} onChange={(event) => set({ title: event.target.value })} /></label>
        <label className="field">Date<input type="date" value={draft.date} onChange={(event) => set({ date: event.target.value })} /></label>
      </div>
      <label className="field">Text<textarea rows="6" value={draft.content} onChange={(event) => set({ content: event.target.value })} /></label>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <div className="form-end">
        <button type="submit" className="main-button" disabled={busy}>{busy ? "Saving" : post ? "Save post" : "Publish post"}</button>
        {post && <button type="button" className="delete-button" onClick={onDelete}>Delete post</button>}
      </div>
    </form>
  );
};

const NewsTab = ({ announcements, save, setUnsaved, canLeave }) => {
  const { openId, toggle, close } = useOpenRow(canLeave);
  const posts = [...announcements].sort((a, b) => newsDate(b.date) - newsDate(a.date));
  const savePost = async (id, fields) => {
    const saved = await save(
      () => (id ? updateDoc(doc(db, "announcements", id), fields) : addDoc(collection(db, "announcements"), fields)),
      ["announcements"], id ? "Post saved." : "Post published.",
    );
    if (saved) close();
  };
  const deletePost = async ({ id, title }) => {
    if (!window.confirm(`Delete "${title}"? This can't be undone.`)) return;
    if (await save(() => deleteDoc(doc(db, "announcements", id)), ["announcements"], "Post deleted.")) close();
  };
  return (
    <section>
      <div className="list-tools"><button type="button" className="main-button" onClick={() => toggle(NEW)}>{openId === NEW ? "Cancel" : "Write a post"}</button></div>
      {openId === NEW && <div className="new-item"><h2>New post</h2><PostForm onSave={(fields) => savePost(null, fields)} setUnsaved={setUnsaved} /></div>}
      <div className="group">
        <h2>Posts <span>{posts.length}</span></h2>
        {posts.map((post) => (
          <EditRow
            key={post.id} open={openId === post.id} onToggle={() => toggle(post.id)}
            summary={<><span className="row-main"><strong>{post.title || "Untitled"}</strong></span><span className="row-side">{newsDate(post.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span></>}
          >
            <PostForm post={post} onSave={(fields) => savePost(post.id, fields)} onDelete={() => deletePost(post)} setUnsaved={setUnsaved} />
          </EditRow>
        ))}
      </div>
    </section>
  );
};

export default NewsTab;
