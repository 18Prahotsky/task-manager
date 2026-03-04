import { useState, useEffect, useRef, useCallback } from "react";
import { auth, googleProvider, db } from "./firebase.js";
import { signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import {
  collection, doc, setDoc, deleteDoc, onSnapshot, query, orderBy, writeBatch,
} from "firebase/firestore";

/* ─── Theme & Constants ─── */
const PRIORITIES = {
  high: { label: "Высокий", color: "#FF6B6B", bg: "rgba(255,107,107,0.12)", dot: "#FF6B6B" },
  medium: { label: "Средний", color: "#FFBD59", bg: "rgba(255,189,89,0.12)", dot: "#FFBD59" },
  low: { label: "Низкий", color: "#6BCB77", bg: "rgba(107,203,119,0.12)", dot: "#6BCB77" },
};

const T = {
  bg: "#0D0D0D", surface: "#161616", card: "#1A1A1A", cardDone: "#131313",
  border: "#2A2A2A", borderLight: "#222", text: "#E8E8E8", textSec: "#888",
  textMuted: "#555", accent: "#A78BFA", danger: "#FF6B6B", overlay: "rgba(0,0,0,0.7)",
};

const FONT = "'Outfit', sans-serif";
const FONT_DISPLAY = "'Sora', sans-serif";

const generateId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const formatDate = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  const months = ["янв","фев","мар","апр","май","июн","июл","авг","сен","окт","ноя","дек"];
  return `${d.getDate()} ${months[d.getMonth()]}`;
};

const isOverdue = (dateStr) => {
  if (!dateStr) return false;
  const today = new Date(); today.setHours(0,0,0,0);
  return new Date(dateStr + "T00:00:00") < today;
};

const isToday = (dateStr) => {
  if (!dateStr) return false;
  return dateStr === new Date().toISOString().split("T")[0];
};

/* ─── Icons ─── */
const Icons = {
  Plus: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="9" y1="3" x2="9" y2="15"/><line x1="3" y1="9" x2="15" y2="9"/></svg>,
  Check: () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#0D0D0D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="2,6 5,9 10,3"/></svg>,
  Trash: () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M2 4h12M5.33 4V2.67a1.33 1.33 0 011.34-1.34h2.66a1.33 1.33 0 011.34 1.34V4M12.67 4v9.33a1.33 1.33 0 01-1.34 1.34H4.67a1.33 1.33 0 01-1.34-1.34V4"/></svg>,
  ChevronDown: ({ open }) => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{transform:open?"rotate(180deg)":"rotate(0)",transition:"transform 0.2s"}}><polyline points="4,6 8,10 12,6"/></svg>,
  Calendar: () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><rect x="1" y="2.5" width="12" height="10" rx="1.5"/><line x1="1" y1="6" x2="13" y2="6"/><line x1="4.5" y1="1" x2="4.5" y2="4"/><line x1="9.5" y1="1" x2="9.5" y2="4"/></svg>,
  SubTask: () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M4 3v5a2 2 0 002 2h4"/><polyline points="8,8 10,10 8,12"/></svg>,
  Filter: () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2 3h12M4 8h8M6 13h4"/></svg>,
  Edit: () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M8.5 2.5l3 3L4 13H1v-3z"/><line x1="7" y1="4" x2="10" y2="7"/></svg>,
  Close: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="4" y1="4" x2="14" y2="14"/><line x1="14" y1="4" x2="4" y2="14"/></svg>,
  Google: () => <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/><path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/><path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0124 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/><path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 01-4.087 5.571l.001-.001 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/></svg>,
  Logout: () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6 14H3.33A1.33 1.33 0 012 12.67V3.33A1.33 1.33 0 013.33 2H6M10.67 11.33L14 8l-3.33-3.33M14 8H6"/></svg>,
};

/* ─── Checkbox ─── */
const Checkbox = ({ checked, priority, onChange, size = 22 }) => {
  const p = PRIORITIES[priority] || PRIORITIES.medium;
  return (
    <button onClick={onChange} style={{
      width: size, height: size, borderRadius: 6,
      border: checked ? "none" : `2px solid ${p.dot}55`,
      background: checked ? p.dot : "transparent",
      cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
      transition: "all 0.2s ease", flexShrink: 0, padding: 0,
    }}>{checked && <Icons.Check />}</button>
  );
};

/* ─── Edit Modal ─── */
const EditModal = ({ task, onSave, onClose }) => {
  const [title, setTitle] = useState(task.title);
  const [priority, setPriority] = useState(task.priority);
  const [deadline, setDeadline] = useState(task.deadline || "");
  const titleRef = useRef(null);
  useEffect(() => { titleRef.current?.focus(); }, []);

  const save = () => {
    if (!title.trim()) return;
    onSave({ ...task, title: title.trim(), priority, deadline: deadline || null });
  };

  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: T.overlay, zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 16, animation: "fadeIn 0.15s ease",
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: T.surface, borderRadius: 18, padding: "24px",
        width: "100%", maxWidth: 440, border: `1px solid ${T.border}`,
        boxShadow: "0 20px 60px rgba(0,0,0,0.5)", animation: "slideUp 0.2s ease",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <span style={{ fontSize: 16, fontWeight: 600, color: T.text, fontFamily: FONT_DISPLAY }}>Редактировать</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.textMuted, cursor: "pointer", display: "flex", padding: 4 }}><Icons.Close /></button>
        </div>

        <label style={{ fontSize: 12, color: T.textSec, fontFamily: FONT, fontWeight: 500, marginBottom: 6, display: "block" }}>Название</label>
        <input ref={titleRef} value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === "Enter" && save()}
          style={{ width: "100%", background: T.bg, border: `1px solid ${T.border}`, borderRadius: 10, padding: "10px 14px", fontSize: 15, fontFamily: FONT, color: T.text, outline: "none", marginBottom: 18 }} />

        <label style={{ fontSize: 12, color: T.textSec, fontFamily: FONT, fontWeight: 500, marginBottom: 8, display: "block" }}>Приоритет</label>
        <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
          {Object.entries(PRIORITIES).map(([key, val]) => (
            <button key={key} onClick={() => setPriority(key)} style={{
              flex: 1, fontSize: 13, fontWeight: 600, padding: "8px 0", borderRadius: 10,
              border: priority === key ? `1.5px solid ${val.color}` : `1.5px solid ${T.border}`,
              background: priority === key ? val.bg : "transparent",
              color: priority === key ? val.color : T.textMuted,
              cursor: "pointer", fontFamily: FONT, transition: "all 0.15s",
            }}>{val.label}</button>
          ))}
        </div>

        <label style={{ fontSize: 12, color: T.textSec, fontFamily: FONT, fontWeight: 500, marginBottom: 6, display: "block" }}>Дедлайн</label>
        <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)}
          style={{ width: "100%", background: T.bg, border: `1px solid ${T.border}`, borderRadius: 10, padding: "10px 14px", fontSize: 14, fontFamily: FONT, color: T.text, outline: "none", marginBottom: 24, colorScheme: "dark" }} />

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ padding: "9px 20px", borderRadius: 10, border: `1px solid ${T.border}`, background: "transparent", color: T.textSec, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: FONT }}>Отмена</button>
          <button onClick={save} style={{ padding: "9px 24px", borderRadius: 10, border: "none", background: T.accent, color: "#0D0D0D", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: FONT, opacity: title.trim() ? 1 : 0.4 }}>Сохранить</button>
        </div>
      </div>
    </div>
  );
};

/* ─── Subtask Item ─── */
const SubtaskItem = ({ subtask, onToggle, onDelete, onEdit }) => {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(subtask.title);
  const inputRef = useRef(null);
  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);
  const save = () => { if (text.trim()) onEdit(text.trim()); setEditing(false); };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "5px 0", opacity: subtask.done ? 0.45 : 1, transition: "opacity 0.2s" }}>
      <Checkbox checked={subtask.done} priority="low" onChange={onToggle} size={18} />
      {editing ? (
        <input ref={inputRef} value={text} onChange={e => setText(e.target.value)} onBlur={save} onKeyDown={e => e.key === "Enter" && save()}
          style={{ flex: 1, border: "none", borderBottom: `1px solid ${T.border}`, outline: "none", fontSize: 13, fontFamily: FONT, padding: "2px 0", background: "transparent", color: T.text }} />
      ) : (
        <span onClick={() => setEditing(true)} style={{ flex: 1, fontSize: 13, cursor: "pointer", color: T.textSec, textDecoration: subtask.done ? "line-through" : "none", fontFamily: FONT }}>{subtask.title}</span>
      )}
      <button onClick={onDelete} style={{ background: "none", border: "none", color: T.textMuted, cursor: "pointer", padding: 2, display: "flex", opacity: 0.5 }}><Icons.Trash /></button>
    </div>
  );
};

/* ─── Task Card ─── */
const TaskCard = ({ task, onUpdate, onDelete, onEdit }) => {
  const [expanded, setExpanded] = useState(false);
  const [newSubtask, setNewSubtask] = useState("");
  const p = PRIORITIES[task.priority];
  const subtasksDone = (task.subtasks || []).filter(s => s.done).length;
  const subtasksTotal = (task.subtasks || []).length;
  const overdue = !task.done && isOverdue(task.deadline);
  const today = !task.done && isToday(task.deadline);
  const progress = subtasksTotal > 0 ? (subtasksDone / subtasksTotal) * 100 : 0;

  const addSubtask = () => {
    if (!newSubtask.trim()) return;
    onUpdate({ ...task, subtasks: [...(task.subtasks || []), { id: generateId(), title: newSubtask.trim(), done: false }] });
    setNewSubtask("");
  };

  return (
    <div style={{
      background: task.done ? T.cardDone : T.card, borderRadius: 14, padding: "14px 16px",
      border: `1px solid ${task.done ? T.borderLight : T.border}`,
      transition: "all 0.25s ease", opacity: task.done ? 0.5 : 1, animation: "fadeIn 0.3s ease",
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{ paddingTop: 2 }}>
          <Checkbox checked={task.done} priority={task.priority} onChange={() => onUpdate({ ...task, done: !task.done })} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 15, fontWeight: 500, color: task.done ? T.textMuted : T.text,
            textDecoration: task.done ? "line-through" : "none",
            fontFamily: FONT, lineHeight: 1.4, wordBreak: "break-word",
          }}>{task.title}</div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
            <span style={{
              fontSize: 10, fontWeight: 700, color: p.color, background: p.bg,
              padding: "3px 8px", borderRadius: 6, fontFamily: FONT, letterSpacing: 0.5, textTransform: "uppercase",
            }}>{p.label}</span>

            {task.deadline && (
              <span style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 4, color: overdue ? T.danger : today ? "#FFBD59" : T.textMuted, fontWeight: overdue || today ? 600 : 400, fontFamily: FONT }}>
                <Icons.Calendar />{overdue ? "Просрочено · " : today ? "Сегодня · " : ""}{formatDate(task.deadline)}
              </span>
            )}

            {subtasksTotal > 0 && (
              <button onClick={() => setExpanded(!expanded)} style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 4, color: T.textMuted, background: "none", border: "none", cursor: "pointer", fontFamily: FONT, padding: 0 }}>
                <Icons.SubTask /> {subtasksDone}/{subtasksTotal} <Icons.ChevronDown open={expanded} />
              </button>
            )}
          </div>

          {subtasksTotal > 0 && (
            <div style={{ marginTop: 8, height: 3, background: T.border, borderRadius: 2, overflow: "hidden" }}>
              <div style={{ width: `${progress}%`, height: "100%", background: T.accent, borderRadius: 2, transition: "width 0.3s" }} />
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 2 }}>
          {[
            { icon: <Icons.Edit />, click: () => onEdit(task), hoverColor: T.accent, title: "Редактировать" },
            { icon: <Icons.SubTask />, click: () => setExpanded(!expanded), hoverColor: T.text, title: "Подзадачи" },
            { icon: <Icons.Trash />, click: () => onDelete(task.id), hoverColor: T.danger, title: "Удалить" },
          ].map((btn, i) => (
            <button key={i} onClick={btn.click} title={btn.title} style={{
              background: "none", border: "none", color: T.textMuted, cursor: "pointer",
              padding: 5, display: "flex", borderRadius: 6, transition: "color 0.15s",
            }}
            onMouseEnter={e => e.currentTarget.style.color = btn.hoverColor}
            onMouseLeave={e => e.currentTarget.style.color = T.textMuted}
            >{btn.icon}</button>
          ))}
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${T.border}`, marginLeft: 34 }}>
          {(task.subtasks || []).map(sub => (
            <SubtaskItem key={sub.id} subtask={sub}
              onToggle={() => onUpdate({ ...task, subtasks: task.subtasks.map(s => s.id === sub.id ? { ...s, done: !s.done } : s) })}
              onDelete={() => onUpdate({ ...task, subtasks: task.subtasks.filter(s => s.id !== sub.id) })}
              onEdit={(title) => onUpdate({ ...task, subtasks: task.subtasks.map(s => s.id === sub.id ? { ...s, title } : s) })}
            />
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <input value={newSubtask} onChange={e => setNewSubtask(e.target.value)} onKeyDown={e => e.key === "Enter" && addSubtask()}
              placeholder="Добавить подзадачу..."
              style={{ flex: 1, border: "none", borderBottom: `1px solid ${T.border}`, outline: "none", fontSize: 13, padding: "4px 0", fontFamily: FONT, background: "transparent", color: T.text }} />
            <button onClick={addSubtask} style={{ background: "none", border: "none", color: T.textMuted, cursor: "pointer", display: "flex" }}><Icons.Plus /></button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── New Task Form ─── */
const NewTaskForm = ({ onAdd, onCancel }) => {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [deadline, setDeadline] = useState("");
  const titleRef = useRef(null);
  useEffect(() => { titleRef.current?.focus(); }, []);

  const submit = () => {
    if (!title.trim()) return;
    onAdd({ id: generateId(), title: title.trim(), priority, deadline: deadline || null, done: false, subtasks: [], createdAt: Date.now() });
  };

  return (
    <div style={{ background: T.surface, borderRadius: 14, padding: "18px 20px", border: `1.5px solid ${T.accent}44`, boxShadow: "0 4px 24px rgba(167,139,250,0.08)", animation: "fadeIn 0.2s ease" }}>
      <input ref={titleRef} value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()}
        placeholder="Что нужно сделать?"
        style={{ width: "100%", border: "none", outline: "none", fontSize: 16, fontWeight: 500, fontFamily: FONT, color: T.text, padding: 0, background: "transparent" }} />
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
        {Object.entries(PRIORITIES).map(([key, val]) => (
          <button key={key} onClick={() => setPriority(key)} style={{
            fontSize: 12, fontWeight: 600, padding: "5px 12px", borderRadius: 8,
            border: priority === key ? `1.5px solid ${val.color}` : `1.5px solid ${T.border}`,
            background: priority === key ? val.bg : "transparent",
            color: priority === key ? val.color : T.textMuted,
            cursor: "pointer", fontFamily: FONT, transition: "all 0.15s",
          }}>{val.label}</button>
        ))}
        <div style={{ width: 1, height: 20, background: T.border, margin: "0 4px" }} />
        <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)}
          style={{ border: `1.5px solid ${T.border}`, borderRadius: 8, padding: "5px 10px", fontSize: 12, fontFamily: FONT, color: T.textSec, outline: "none", cursor: "pointer", background: "transparent", colorScheme: "dark" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
        <button onClick={onCancel} style={{ padding: "8px 18px", borderRadius: 10, border: `1px solid ${T.border}`, background: "transparent", color: T.textSec, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: FONT }}>Отмена</button>
        <button onClick={submit} style={{ padding: "8px 22px", borderRadius: 10, border: "none", background: T.accent, color: "#0D0D0D", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: FONT, opacity: title.trim() ? 1 : 0.4, transition: "opacity 0.15s" }}>Добавить</button>
      </div>
    </div>
  );
};

/* ─── Login Screen ─── */
const LoginScreen = ({ onLogin, loading: authLoading }) => (
  <div style={{
    minHeight: "100vh", background: T.bg, display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: FONT, padding: 20,
  }}>
    <div style={{ textAlign: "center", maxWidth: 360, animation: "fadeIn 0.4s ease" }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>
        <span style={{ color: T.accent }}>●</span>
      </div>
      <h1 style={{ fontSize: 28, fontWeight: 700, color: T.text, fontFamily: FONT_DISPLAY, marginBottom: 8 }}>Задачи</h1>
      <p style={{ fontSize: 14, color: T.textMuted, marginBottom: 32, lineHeight: 1.5 }}>
        Войдите через Google, чтобы синхронизировать задачи между всеми устройствами
      </p>
      <button onClick={onLogin} disabled={authLoading} style={{
        display: "inline-flex", alignItems: "center", gap: 10,
        padding: "12px 28px", borderRadius: 12, border: `1px solid ${T.border}`,
        background: T.surface, color: T.text, fontSize: 15, fontWeight: 600,
        cursor: authLoading ? "wait" : "pointer", fontFamily: FONT,
        transition: "all 0.15s", opacity: authLoading ? 0.5 : 1,
      }}
      onMouseEnter={e => !authLoading && (e.currentTarget.style.background = T.card)}
      onMouseLeave={e => e.currentTarget.style.background = T.surface}
      >
        <Icons.Google />
        {authLoading ? "Вход..." : "Войти через Google"}
      </button>
    </div>
  </div>
);

/* ─── Main App ─── */
export default function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [editingTask, setEditingTask] = useState(null);

  // Listen to auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthChecked(true);
    });
    return unsubscribe;
  }, []);

  // Real-time Firestore listener
  useEffect(() => {
    if (!user) { setTasks([]); return; }
    const q = query(collection(db, "users", user.uid, "tasks"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTasks(data);
    }, (err) => {
      console.error("Firestore error:", err);
    });
    return unsubscribe;
  }, [user]);

  const handleLogin = async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Login error:", err);
    }
    setAuthLoading(false);
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  // Firestore CRUD
  const tasksCol = useCallback(() => {
    if (!user) return null;
    return collection(db, "users", user.uid, "tasks");
  }, [user]);

  const addTask = async (task) => {
    setShowForm(false);
    if (!user) return;
    await setDoc(doc(db, "users", user.uid, "tasks", task.id), task);
  };

  const updateTask = async (updated) => {
    if (!user) return;
    await setDoc(doc(db, "users", user.uid, "tasks", updated.id), updated);
  };

  const deleteTask = async (id) => {
    if (!user) return;
    await deleteDoc(doc(db, "users", user.uid, "tasks", id));
  };

  const clearDone = async () => {
    if (!user) return;
    const batch = writeBatch(db);
    tasks.filter(t => t.done).forEach(t => {
      batch.delete(doc(db, "users", user.uid, "tasks", t.id));
    });
    await batch.commit();
  };

  const handleEditSave = (updated) => { updateTask(updated); setEditingTask(null); };

  // Filter & sort
  let filtered = tasks.filter(t => {
    if (filter === "active") return !t.done;
    if (filter === "done") return t.done;
    return true;
  });

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  filtered.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (sortBy === "priority") return priorityOrder[a.priority] - priorityOrder[b.priority];
    if (sortBy === "deadline") {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return a.deadline.localeCompare(b.deadline);
    }
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  const activeCount = tasks.filter(t => !t.done).length;
  const doneCount = tasks.filter(t => t.done).length;

  // Loading
  if (!authChecked) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: T.bg, fontFamily: FONT }}>
        <div style={{ color: T.textMuted, fontSize: 15 }}>Загрузка...</div>
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return <LoginScreen onLogin={handleLogin} loading={authLoading} />;
  }

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: FONT }}>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        input[type="date"]::-webkit-calendar-picker-indicator { opacity: 0.4; cursor: pointer; filter: invert(1); }
        * { box-sizing: border-box; }
        ::placeholder { color: ${T.textMuted}; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 3px; }
        select option { background: ${T.surface}; color: ${T.text}; }
      `}</style>

      {editingTask && <EditModal task={editingTask} onSave={handleEditSave} onClose={() => setEditingTask(null)} />}

      <div style={{ maxWidth: 560, margin: "0 auto", padding: "28px 16px 100px" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: 30, fontWeight: 700, color: T.text, margin: 0, fontFamily: FONT_DISPLAY, letterSpacing: -0.5 }}>
              <span style={{ color: T.accent }}>●</span> Задачи
            </h1>
            <p style={{ fontSize: 13, color: T.textMuted, margin: "6px 0 0", fontWeight: 400 }}>
              {activeCount > 0 ? `${activeCount} активных` : "Всё выполнено"}
              {doneCount > 0 && ` · ${doneCount} готово`}
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {user.photoURL && (
              <img src={user.photoURL} alt="" style={{ width: 28, height: 28, borderRadius: "50%", border: `1px solid ${T.border}` }} />
            )}
            <button onClick={handleLogout} title="Выйти" style={{
              background: "none", border: "none", color: T.textMuted, cursor: "pointer",
              display: "flex", padding: 4, transition: "color 0.15s",
            }}
            onMouseEnter={e => e.currentTarget.style.color = T.danger}
            onMouseLeave={e => e.currentTarget.style.color = T.textMuted}
            ><Icons.Logout /></button>
          </div>
        </div>

        {/* Filters */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", gap: 3, background: T.surface, borderRadius: 10, padding: 3, border: `1px solid ${T.border}` }}>
            {[{ key: "all", label: "Все" }, { key: "active", label: "Активные" }, { key: "done", label: "Готовые" }].map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)} style={{
                padding: "6px 14px", borderRadius: 8, border: "none",
                background: filter === f.key ? T.accent : "transparent",
                color: filter === f.key ? "#0D0D0D" : T.textMuted,
                fontWeight: filter === f.key ? 700 : 400,
                fontSize: 12, cursor: "pointer", fontFamily: FONT, transition: "all 0.15s",
              }}>{f.label}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <span style={{ color: T.textMuted, display: "flex" }}><Icons.Filter /></span>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{
              border: "none", background: "transparent", fontSize: 12,
              color: T.textSec, fontFamily: FONT, cursor: "pointer", outline: "none", fontWeight: 500,
            }}>
              <option value="date">По дате</option>
              <option value="priority">По приоритету</option>
              <option value="deadline">По дедлайну</option>
            </select>
          </div>
        </div>

        {/* New task */}
        {showForm ? (
          <div style={{ marginBottom: 14 }}><NewTaskForm onAdd={addTask} onCancel={() => setShowForm(false)} /></div>
        ) : (
          <button onClick={() => setShowForm(true)} style={{
            width: "100%", padding: "13px 18px", borderRadius: 14,
            border: `1.5px dashed ${T.border}`, background: "transparent",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            color: T.textMuted, fontSize: 14, fontWeight: 500, cursor: "pointer",
            fontFamily: FONT, marginBottom: 14, transition: "all 0.15s",
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = T.accent; e.currentTarget.style.color = T.accent; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.textMuted; }}
          ><Icons.Plus /> Новая задача</button>
        )}

        {/* Task list */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "48px 20px", color: T.textMuted, animation: "fadeIn 0.3s ease" }}>
              <div style={{ fontSize: 36, marginBottom: 10, opacity: 0.5 }}>✓</div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>
                {filter === "done" ? "Нет завершённых" : filter === "active" ? "Всё выполнено!" : "Добавьте первую задачу!"}
              </div>
            </div>
          )}
          {filtered.map(task => (
            <TaskCard key={task.id} task={task} onUpdate={updateTask} onDelete={deleteTask} onEdit={setEditingTask} />
          ))}
        </div>

        {doneCount > 0 && filter !== "active" && (
          <button onClick={clearDone} style={{
            display: "block", margin: "18px auto 0", padding: "7px 16px",
            borderRadius: 10, border: `1px solid ${T.border}`, background: "transparent",
            color: T.textMuted, fontSize: 12, fontWeight: 500, cursor: "pointer",
            fontFamily: FONT, transition: "all 0.15s",
          }}
          onMouseEnter={e => { e.currentTarget.style.color = T.danger; e.currentTarget.style.borderColor = T.danger; }}
          onMouseLeave={e => { e.currentTarget.style.color = T.textMuted; e.currentTarget.style.borderColor = T.border; }}
          >Очистить завершённые</button>
        )}
      </div>
    </div>
  );
}
