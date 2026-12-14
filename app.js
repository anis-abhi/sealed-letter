const EMAIL = "anisavi@std.cu.ac.bd";
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if(cls) e.className = cls; if(text) e.textContent = text; return e; };
const mail = (subject, body) => "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

/* service topics open an email with the subject filled in */
$$("[data-service]").forEach(box => box.querySelectorAll("a").forEach(a => {
  const s = box.dataset.service + " - " + a.textContent;
  a.href = mail(s, "Hello Anis,\n\nI need help with: " + a.textContent + "\n\n");
}));

$("#request").onsubmit = e => {
  e.preventDefault();
  const kind = $("#kind").value, topic = $("#topic").value.trim(), who = $("#who").value.trim();
  location.href = mail(kind + " request - " + topic, "Hello Anis,\n\nPlease send me " + kind + " on: " + topic + "\n\n" + who);
};

$("#copy").onclick = async () => {
  try{ await navigator.clipboard.writeText(EMAIL); $("#copy").textContent = "Copied ✓"; }
  catch(e){ $("#copy").textContent = EMAIL; }
};

/* photo slider: photo1.jpg, photo2.jpg, photo3.jpg */
Promise.all([1,2,3].map(n => new Promise(done => {
  const i = new Image(); i.alt = "Anis Avi, photo " + n;
  i.onload = () => done(i); i.onerror = () => done(null); i.src = "photo" + n + ".jpg";
}))).then(all => {
  const imgs = all.filter(Boolean);
  if(!imgs.length) return;
  $("#photo .initial").remove();
  imgs.forEach(i => $("#photo").prepend(i));
  const dots = imgs.map(() => $(".dots").appendChild(el("i")));
  let at = 0;
  const show = n => { at = n % imgs.length; imgs.forEach((im,k) => { im.classList.toggle("show", k === at); dots[k].classList.toggle("on", k === at); }); };
  show(0);
  if(imgs.length > 1){ setInterval(() => show(at + 1), 3500); $("#photo").onclick = () => show(at + 1); }
});

/* journal and files come from data.json (edited with admin.html) */
function fill(id, list, make){
  const box = $("#" + id);
  if(!list || !list.length) return box.append(el("div","item empty","Coming soon"));
  list.forEach(x => box.append(make(x)));
}
const when = d => d ? new Date(d + "T00:00").toLocaleDateString("en-GB", {day:"numeric", month:"short", year:"numeric"}) : "";
function entry(title, date, extra, stars){
  const d = el("div","item");
  d.append(el("h3","",title));
  if(stars) d.append(el("div","stars","★".repeat(stars) + "☆".repeat(5 - stars)));
  if(extra) d.append(el("p","sub",extra));
  if(date) d.append(el("span","label",when(date)));
  return d;
}
const file = f => { const a = el("a","item file"); a.href = f.file; a.target = "_blank"; a.append(el("span","",f.title), el("span","","↓")); return a; };

fetch("data.json", {cache:"no-store"}).then(r => r.json()).catch(() => ({})).then(d => {
  fill("books", d.books, b => entry(b.title, b.date, b.note));
  fill("movies", d.movies, m => entry(m.title, m.date, m.note, Math.max(0, Math.min(5, +m.rating || 0))));
  fill("places", d.places, p => entry(p.title, p.date, p.note));
  fill("pdfs", d.pdfs, file);
  fill("notes", d.notes, file);
});

function tick(){
  const d = new Date(), z = {timeZone:"Asia/Dhaka"};
  $("#time").textContent = d.toLocaleTimeString("en-GB", {...z, hour:"2-digit", minute:"2-digit"});
  $("#day").textContent = d.toLocaleDateString("en-GB", {...z, weekday:"long"});
}
tick(); setInterval(tick, 10000);

function setTheme(t){ document.documentElement.dataset.theme = t; $("#mode").textContent = t === "dark" ? "Light mode" : "Dark mode"; }
let saved; try{ saved = localStorage.getItem("theme"); }catch(e){}
setTheme(saved || (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light"));
$$("[data-theme-btn]").forEach(b => b.onclick = () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(t); try{ localStorage.setItem("theme", t); }catch(e){}
});

const show = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.add("in"); show.unobserve(e.target); } }), {threshold:.05});
$$(".reveal").forEach(e => show.observe(e));
const spy = new IntersectionObserver(es => es.forEach(e => {
  if(e.isIntersecting) $$(".dock a").forEach(a => a.classList.toggle("on", a.hash === "#" + e.target.id));
}), {rootMargin:"-40% 0px -55% 0px"});
$$("#home,section").forEach(s => spy.observe(s));
