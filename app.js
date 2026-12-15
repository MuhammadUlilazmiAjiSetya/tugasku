"use strict";

const STORAGE_KEY = "tugasku.v1";
const $ = (id) => document.getElementById(id);

let state = loadState();
let deferredInstallPrompt = null;

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.agendas)) return parsed;
  } catch (_) { /* data rusak: mulai kosong */ }
  return { tasks: [], agendas: [] };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
  hour: "2-digit", minute: "2-digit"
});
const dateFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function dayDiff(target) {
  return Math.round((startOfDay(target) - startOfDay(new Date())) / 86400000);
}

function dueLabel(deadline, done) {
  if (done) return { text: "Selesai", cls: "finished" };
  const diff = dayDiff(deadline);
  const past = new Date(deadline) < new Date();
  if (past && diff < 0) return { text: `Lewat ${Math.abs(diff)} hari`, cls: "overdue" };
  if (past) return { text: "Deadline lewat hari ini", cls: "overdue" };
  if (diff === 0) return { text: "Deadline hari ini", cls: "due" };
  if (diff === 1) return { text: "Deadline besok", cls: "due" };
  return { text: `${diff} hari lagi`, cls: "due" };
}

function priorityClass(priority) {
  if (priority === "Tinggi") return "high";
  if (priority === "Rendah") return "low";
  return "medium";
}

function renderStats() {
  const now = new Date();
  const in3Days = new Date(now.getTime() + 3 * 86400000);
  $("statOpen").textContent = state.tasks.filter((t) => !t.done).length;
  $("statSoon").textContent = state.tasks.filter((t) =>
    !t.done && new Date(t.deadline) >= startOfDay(now) && new Date(t.deadline) <= in3Days
  ).length;
  $("statAgenda").textContent = state.agendas.filter((a) =>
    !a.done && agendaDateTime(a) >= startOfDay(now)
  ).length;
  $("statDone").textContent = state.tasks.filter((t) => t.done).length;
}

function agendaDateTime(a) {
  return new Date(`${a.date}T${a.time || "00:00"}`);
}

function renderCourses() {
  const courses = [...new Set(state.tasks.map((t) => t.course).filter(Boolean))].sort();
  $("courseList").innerHTML = courses.map((c) => `<option value="${escapeHtml(c)}">`).join("");
}

function renderTasks() {
  const query = $("taskSearch").value.trim().toLowerCase();
  const filter = $("taskFilter").value;
  const now = new Date();

  const tasks = state.tasks
    .filter((t) => {
      if (filter === "open" && t.done) return false;
      if (filter === "done" && !t.done) return false;
      if (filter === "overdue" && (t.done || new Date(t.deadline) >= now)) return false;
      if (!query) return true;
      return `${t.title} ${t.course} ${t.notes || ""}`.toLowerCase().includes(query);
    })
    .sort((a, b) => Number(a.done) - Number(b.done) || new Date(a.deadline) - new Date(b.deadline));

  $("taskEmpty").hidden = tasks.length > 0;
  $("taskList").innerHTML = tasks.map((t) => {
    const due = dueLabel(t.deadline, t.done);
    return `
      <article class="card ${t.done ? "done" : ""}">
        <button class="toggle" type="button" data-action="toggle-task" data-id="${t.id}"
          aria-label="${t.done ? "Tandai belum selesai" : "Tandai selesai"}">${t.done ? "✓" : ""}</button>
        <div>
          <h3>${escapeHtml(t.title)}</h3>
          <div class="meta">Deadline: ${escapeHtml(dateTimeFmt.format(new Date(t.deadline)))} WIB</div>
          ${t.notes ? `<div class="notes">${escapeHtml(t.notes)}</div>` : ""}
          <div class="badges">
            <span class="badge course">${escapeHtml(t.course)}</span>
            <span class="badge ${priorityClass(t.priority)}">Prioritas ${escapeHtml(t.priority)}</span>
            <span class="badge ${due.cls}">${escapeHtml(due.text)}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="small-btn" type="button" data-action="edit-task" data-id="${t.id}">Edit</button>
          <button class="small-btn danger" type="button" data-action="delete-task" data-id="${t.id}">Hapus</button>
        </div>
      </article>`;
  }).join("");
}

function renderAgendas() {
  const query = $("agendaSearch").value.trim().toLowerCase();
  const filter = $("agendaFilter").value;
  const today = startOfDay(new Date());

  const agendas = state.agendas
    .filter((a) => {
      if (filter === "upcoming" && (a.done || agendaDateTime(a) < today)) return false;
      if (filter === "done" && !a.done) return false;
      if (!query) return true;
      return `${a.title} ${a.location || ""} ${a.notes || ""}`.toLowerCase().includes(query);
    })
    .sort((a, b) => Number(a.done) - Number(b.done) || agendaDateTime(a) - agendaDateTime(b));

  $("agendaEmpty").hidden = agendas.length > 0;
  $("agendaList").innerHTML = agendas.map((a) => {
    const when = agendaDateTime(a);
    const diff = dayDiff(when);
    const label = a.done ? "Selesai"
      : diff < 0 ? `${Math.abs(diff)} hari lalu`
      : diff === 0 ? "Hari ini"
      : diff === 1 ? "Besok"
      : `${diff} hari lagi`;
    return `
      <article class="card ${a.done ? "done" : ""}">
        <button class="toggle" type="button" data-action="toggle-agenda" data-id="${a.id}"
          aria-label="${a.done ? "Tandai belum selesai" : "Tandai selesai"}">${a.done ? "✓" : ""}</button>
        <div>
          <h3>${escapeHtml(a.title)}</h3>
          <div class="meta">${escapeHtml(dateFmt.format(when))} · pukul ${escapeHtml(a.time)} WIB${a.location ? ` · ${escapeHtml(a.location)}` : ""}</div>
          ${a.notes ? `<div class="notes">${escapeHtml(a.notes)}</div>` : ""}
          <div class="badges">
            <span class="badge ${a.done ? "finished" : "due"}">${escapeHtml(label)}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="small-btn" type="button" data-action="edit-agenda" data-id="${a.id}">Edit</button>
          <button class="small-btn danger" type="button" data-action="delete-agenda" data-id="${a.id}">Hapus</button>
        </div>
      </article>`;
  }).join("");
}

function render() {
  renderStats();
  renderCourses();
  renderTasks();
  renderAgendas();
}

function toLocalInputValue(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function openTaskForm(task) {
  $("taskForm").reset();
  $("taskId").value = task?.id || "";
  $("taskDialogTitle").textContent = task ? "Edit Tugas" : "Tambah Tugas";
  $("taskTitle").value = task?.title || "";
  $("taskCourse").value = task?.course || "";
  const fallback = new Date(Date.now() + 86400000);
  fallback.setHours(23, 59, 0, 0);
  $("taskDeadline").value = task ? toLocalInputValue(new Date(task.deadline)) : toLocalInputValue(fallback);
  $("taskPriority").value = task?.priority || "Sedang";
  $("taskNotes").value = task?.notes || "";
  $("taskDone").checked = Boolean(task?.done);
  $("taskDialog").showModal();
  $("taskTitle").focus();
}

function openAgendaForm(agenda) {
  $("agendaForm").reset();
  $("agendaId").value = agenda?.id || "";
  $("agendaDialogTitle").textContent = agenda ? "Edit Agenda" : "Tambah Agenda";
  $("agendaTitle").value = agenda?.title || "";
  $("agendaDate").value = agenda?.date || toLocalInputValue(new Date()).slice(0, 10);
  $("agendaTime").value = agenda?.time || "08:00";
  $("agendaLocation").value = agenda?.location || "";
  $("agendaNotes").value = agenda?.notes || "";
  $("agendaDone").checked = Boolean(agenda?.done);
  $("agendaDialog").showModal();
  $("agendaTitle").focus();
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === tab));
    $("panel-tasks").hidden = tab.dataset.tab !== "tasks";
    $("panel-agendas").hidden = tab.dataset.tab !== "agendas";
  });
});

document.addEventListener("click", (event) => {
  const opener = event.target.closest("[data-open]");
  if (opener) {
    if (opener.dataset.open === "task") openTaskForm();
    else openAgendaForm();
    return;
  }

  const closer = event.target.closest("[data-close]");
  if (closer) {
    closer.closest("dialog").close();
    return;
  }

  const btn = event.target.closest("[data-action]");
  if (!btn) return;
  const { action, id } = btn.dataset;

  if (action === "toggle-task") {
    const task = state.tasks.find((t) => t.id === id);
    if (task) task.done = !task.done;
  } else if (action === "edit-task") {
    openTaskForm(state.tasks.find((t) => t.id === id));
    return;
  } else if (action === "delete-task") {
    const task = state.tasks.find((t) => t.id === id);
    if (!task || !confirm(`Hapus tugas "${task.title}"?`)) return;
    state.tasks = state.tasks.filter((t) => t.id !== id);
  } else if (action === "toggle-agenda") {
    const agenda = state.agendas.find((a) => a.id === id);
    if (agenda) agenda.done = !agenda.done;
  } else if (action === "edit-agenda") {
    openAgendaForm(state.agendas.find((a) => a.id === id));
    return;
  } else if (action === "delete-agenda") {
    const agenda = state.agendas.find((a) => a.id === id);
    if (!agenda || !confirm(`Hapus agenda "${agenda.title}"?`)) return;
    state.agendas = state.agendas.filter((a) => a.id !== id);
  } else {
    return;
  }

  saveState();
  render();
});

$("taskForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = {
    id: $("taskId").value || uid(),
    title: $("taskTitle").value.trim(),
    course: $("taskCourse").value.trim(),
    deadline: new Date($("taskDeadline").value).toISOString(),
    priority: $("taskPriority").value,
    notes: $("taskNotes").value.trim(),
    done: $("taskDone").checked
  };
  const index = state.tasks.findIndex((t) => t.id === data.id);
  if (index >= 0) state.tasks[index] = data;
  else state.tasks.push(data);
  saveState();
  render();
  $("taskDialog").close();
});

$("agendaForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = {
    id: $("agendaId").value || uid(),
    title: $("agendaTitle").value.trim(),
    date: $("agendaDate").value,
    time: $("agendaTime").value,
    location: $("agendaLocation").value.trim(),
    notes: $("agendaNotes").value.trim(),
    done: $("agendaDone").checked
  };
  const index = state.agendas.findIndex((a) => a.id === data.id);
  if (index >= 0) state.agendas[index] = data;
  else state.agendas.push(data);
  saveState();
  render();
  $("agendaDialog").close();
});

$("taskSearch").addEventListener("input", renderTasks);
$("taskFilter").addEventListener("change", renderTasks);
$("agendaSearch").addEventListener("input", renderAgendas);
$("agendaFilter").addEventListener("change", renderAgendas);

$("seedBtn").addEventListener("click", () => {
  const tomorrow = new Date(Date.now() + 86400000);
  tomorrow.setHours(23, 59, 0, 0);
  const nextWeek = new Date(Date.now() + 6 * 86400000);
  nextWeek.setHours(23, 59, 0, 0);
  state.tasks.push(
    { id: uid(), title: "Contoh: kerjakan laporan", course: "Analisis Proses Bisnis",
      deadline: tomorrow.toISOString(), priority: "Tinggi", notes: "Ini contoh, silakan edit atau hapus.", done: false },
    { id: uid(), title: "Contoh: baca materi minggu depan", course: "Sistem Informasi",
      deadline: nextWeek.toISOString(), priority: "Rendah", notes: "", done: false }
  );
  const agendaDay = new Date(Date.now() + 2 * 86400000);
  state.agendas.push({
    id: uid(), title: "Contoh: diskusi kelompok",
    date: toLocalInputValue(agendaDay).slice(0, 10), time: "19:00",
    location: "Kampus", notes: "Ini contoh, silakan edit atau hapus.", done: false
  });
  saveState();
  render();
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  $("installBtn").hidden = false;
});

$("installBtn").addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  $("installBtn").hidden = true;
});

window.addEventListener("appinstalled", () => {
  $("installBtn").hidden = true;
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* tetap bisa dipakai tanpa offline */ });
  });
}

render();

/* Tombol Pasang disembunyikan kalau aplikasi sudah terpasang
   (dibuka dari ikon layar utama / mode standalone). */
(function hideInstallButtonWhenInstalled() {
  const btn = document.getElementById("installBtn");
  if (!btn) return;
  const isInstalled = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches ||
    window.navigator.standalone === true;
  const apply = () => { if (isInstalled()) { btn.hidden = true; document.querySelectorAll(".shortcut-note").forEach((n) => { n.hidden = true; }); } };
  apply();
  window.addEventListener("appinstalled", () => { btn.hidden = true; document.querySelectorAll(".shortcut-note").forEach((n) => { n.hidden = true; }); });
  ["standalone","fullscreen","minimal-ui"].forEach((mode) => {
    const mq = window.matchMedia(`(display-mode: ${mode})`);
    if (mq.addEventListener) mq.addEventListener("change", apply);
  });
})();
