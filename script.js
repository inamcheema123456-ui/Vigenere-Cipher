const A = 65;
const $ = (id) => document.getElementById(id);
const FREQ = [
  8.167, 1.492, 2.782, 4.253, 12.702, 2.228, 2.015, 6.094, 6.966, 0.153, 0.772,
  4.025, 2.406, 6.749, 7.507, 1.929, 0.095, 5.987, 6.327, 9.056, 2.758, 0.978,
  2.36, 0.15, 1.974, 0.074,
];
const METHODS = {
  classic: "Classic Vigenère",
  auto: "Autokey",
  beaufort: "Beaufort",
};
const clean = (s) => s.toUpperCase().replace(/[^A-Z]/g, "");
const mod = (n) => ((n % 26) + 26) % 26;
const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const L26 = (n) => String.fromCharCode(A + n);

/* ---------- Core cipher (classic, autokey, beaufort) ---------- */
function vig(text, key, dec, m) {
  const k = clean(key)
    .split("")
    .map((c) => c.charCodeAt(0) - A);
  let i = 0,
    out = "",
    rows = [];
  if (!k.length) return { out: "", rows };
  for (const ch of text) {
    const u = ch.toUpperCase();
    if (u.length !== 1 || u < "A" || u > "Z") {
      out += ch;
      continue;
    }
    const c = u.charCodeAt(0) - A;
    const kv = m === "auto" ? k[i] : k[i % k.length];
    let raw, calc;
    if (m === "beaufort") {
      raw = kv - c;
      calc = kv + "−" + c;
    } else if (dec) {
      raw = c - kv;
      calc = c + "−" + kv;
    } else {
      raw = c + kv;
      calc = c + "+" + kv;
    }
    const r = mod(raw);
    if (m === "auto") k.push(dec ? r : c);
    const o = L26(r);
    out += ch === u ? o : o.toLowerCase();
    rows.push([u, L26(kv), calc + "=" + raw + "→" + r, o]);
    i++;
  }
  return { out, rows };
}

/* ---------- Cipher Studio flow ---------- */
let mode = null,
  method = null;
const hist = [];
function pick(sel, btn) {
  document
    .querySelectorAll(sel)
    .forEach((b) => b.classList.toggle("sel", b === btn));
}
function updateS3() {
  if (!mode || !method) return;
  $("s3").classList.remove("hide");
  $("s3t").textContent =
    (mode === "enc" ? "Encrypt" : "Decrypt") + " with " + METHODS[method];
  $("txtL").textContent = mode === "enc" ? "Plaintext" : "Ciphertext";
}
document.querySelectorAll("[data-mode]").forEach(
  (b) =>
    (b.onclick = () => {
      mode = b.dataset.mode;
      pick("[data-mode]", b);
      $("s2").classList.remove("hide");
      updateS3();
    }),
);
document.querySelectorAll("[data-method]").forEach(
  (b) =>
    (b.onclick = () => {
      method = b.dataset.method;
      pick("[data-method]", b);
      updateS3();
    }),
);

function renderHist() {
  $("hist").innerHTML = hist.length
    ? hist
        .map(
          (x) =>
            '<div class="hcard"><div class="ht"><b>' +
            (x.mode === "enc" ? "ENCRYPT" : "DECRYPT") +
            "</b> · " +
            METHODS[x.method] +
            " · key " +
            esc(x.key) +
            " · " +
            x.t +
            "</div>" +
            '<div class="hl">' +
            (x.mode === "enc" ? "PLAINTEXT" : "CIPHERTEXT") +
            '</div><div class="hv">' +
            esc(x.inp) +
            "</div>" +
            '<div class="hl">' +
            (x.mode === "enc" ? "CIPHERTEXT" : "PLAINTEXT") +
            '</div><div class="hv ok">' +
            esc(x.out) +
            "</div></div>",
        )
        .join("")
    : '<p class="note">No operations yet. Your encryptions and decryptions will appear here.</p>';
}
$("go").onclick = () => {
  const txt = $("txt").value,
    key = $("key").value;
  if (!clean(txt)) {
    $("res").textContent = "Enter a message with at least one letter.";
    return;
  }
  if (!clean(key)) {
    $("res").textContent = "Enter a key using letters A-Z.";
    return;
  }
  const dec = mode === "dec",
    r = vig(txt, key, dec, method),
    s = r.rows.slice(0, 24);
  $("res").textContent = r.out;
  const row = (h, f) => "<tr><th>" + h + "</th>" + s.map(f).join("") + "</tr>";
  $("steps").innerHTML =
    "<tr><th>#</th>" +
    s.map((_, i) => "<th>" + (i + 1) + "</th>").join("") +
    "</tr>" +
    row(dec ? "Cipher" : "Plain", (x) => "<td>" + x[0] + "</td>") +
    row("Key", (x) => "<td>" + x[1] + "</td>") +
    row("Calc", (x) => "<td>" + x[2] + "</td>") +
    row(dec ? "Plain" : "Cipher", (x) => "<td><b>" + x[3] + "</b></td>");
  hist.unshift({
    mode,
    method,
    key: clean(key),
    inp: txt,
    out: r.out,
    t: new Date().toLocaleTimeString(),
  });
  if (hist.length > 20) hist.pop();
  renderHist();
};
$("clr").onclick = () => {
  hist.length = 0;
  renderHist();
};
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("res").textContent);
    $("copy").textContent = "Copied";
  } catch (e) {
    $("copy").textContent = "Copy failed";
  }
  setTimeout(() => ($("copy").textContent = "Copy result"), 1500);
};
renderHist();

/* ---------- Tableau ---------- */
function drawTab() {
  const p = clean($("tp").value)[0],
    k = clean($("tk").value)[0];
  const pc = p ? p.charCodeAt(0) - A : -1,
    kc = k ? k.charCodeAt(0) - A : -1;
  let h = "<tr><th></th>";
  for (let c = 0; c < 26; c++) h += "<th>" + L26(c) + "</th>";
  h += "</tr>";
  for (let r = 0; r < 26; r++) {
    h += "<tr><th>" + L26(r) + "</th>";
    for (let c = 0; c < 26; c++) {
      const cls =
        r === kc && c === pc ? "hit" : r === kc || c === pc ? "hr" : "";
      h += '<td class="' + cls + '">' + L26((r + c) % 26) + "</td>";
    }
    h += "</tr>";
  }
  $("tab").innerHTML = h;
  $("tres").textContent =
    p && k
      ? "Plaintext " +
        p +
        " + key " +
        k +
        " = ciphertext " +
        L26((pc + kc) % 26)
      : "Enter one letter in each box.";
}
$("tp").oninput = $("tk").oninput = drawTab;
drawTab();

/* ---------- Attack 1: Kasiski + IC + frequency analysis ---------- */
function ic(s) {
  const n = s.length;
  if (n < 2) return 0;
  const f = Array(26).fill(0);
  for (const c of s) f[c.charCodeAt(0) - A]++;
  return f.reduce((a, x) => a + x * (x - 1), 0) / (n * (n - 1));
}
function cols(s, L) {
  const c = Array.from({ length: L }, () => "");
  for (let i = 0; i < s.length; i++) c[i % L] += s[i];
  return c;
}
const avgIC = (s, L) => cols(s, L).reduce((a, x) => a + ic(x), 0) / L;
function kasiski(s) {
  const pos = {},
    fac = Array(21).fill(0);
  for (let i = 0; i + 3 <= s.length; i++)
    (pos[s.substr(i, 3)] = pos[s.substr(i, 3)] || []).push(i);
  let n = 0;
  for (const g in pos) {
    const p = pos[g];
    for (let i = 1; i < p.length; i++) {
      const d = p[i] - p[i - 1];
      n++;
      for (let f = 2; f <= 20; f++) if (d % f === 0) fac[f]++;
    }
  }
  return { fac, n };
}
function solveCol(c) {
  const N = c.length,
    o = Array(26).fill(0);
  for (const ch of c) o[ch.charCodeAt(0) - A]++;
  let best = 0,
    bs = Infinity;
  for (let s = 0; s < 26; s++) {
    let x = 0;
    for (let i = 0; i < 26; i++) {
      const e = (N * FREQ[i]) / 100;
      x += Math.pow(o[(i + s) % 26] - e, 2) / e;
    }
    if (x < bs) {
      bs = x;
      best = s;
    }
  }
  return best;
}
function bars(el, arr, lab) {
  const m = Math.max(...arr, 1);
  el.innerHTML = arr
    .map(
      (v, i) =>
        '<div style="height:' +
        (v / m) * 100 +
        '%"><span>' +
        lab[i] +
        "</span></div>",
    )
    .join("");
}
$("crack").onclick = () => {
  const raw = $("ct").value,
    s = clean(raw);
  if (s.length < 10) {
    alert("Need at least 10 letters. 200 or more gives reliable results.");
    return;
  }
  $("atk").classList.remove("hide");
  const k = kasiski(s);
  const top = k.fac
    .map((v, i) => [i, v])
    .filter((x) => x[0] >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  $("kas").textContent = k.n
    ? top
        .map(
          (x) =>
            "length " +
            x[0] +
            ": divides " +
            x[1] +
            " of " +
            k.n +
            " repeat distances",
        )
        .join("\n")
    : "No repeated trigrams found. The text may be too short.";
  const MAX = Math.min(16, Math.floor(s.length / 10));
  let best = 1,
    bi = 0,
    pickL = 0,
    h = "<tr><th>Key length</th>",
    v = "<tr><th>Avg IC</th>";
  for (let L = 1; L <= MAX; L++) {
    const x = avgIC(s, L);
    if (x > bi) {
      bi = x;
      best = L;
    }
    if (!pickL && x >= 0.058) pickL = L;
    h += "<th>" + L + "</th>";
    v +=
      '<td style="' +
      (x >= 0.058 ? "color:var(--ok);font-weight:600" : "") +
      '">' +
      x.toFixed(3) +
      "</td>";
  }
  $("ict").innerHTML = h + "</tr>" + v + "</tr>";
  const L = pickL || best,
    key = cols(s, L)
      .map((c) => L26(solveCol(c)))
      .join("");
  $("rkey").textContent = key + "  (length " + L + ")";
  $("rpt").textContent = vig(raw, key, true, "classic").out;
  const f = Array(26).fill(0);
  for (const c of s) f[c.charCodeAt(0) - A]++;
  const lab = [...Array(26)].map((_, i) => L26(i));
  bars($("fc"), f, lab);
  bars($("fe"), FREQ, lab);
};
$("sample").onclick = () => {
  const pt =
    "Cryptography is the practice of securing communication in the presence of adversaries. Long before computers existed, people protected military orders and diplomatic letters with substitution ciphers. The Vigenere cipher was believed unbreakable for roughly three hundred years because it hides the natural frequency of letters by using several different alphabets in turn. In eighteen sixty three a Prussian officer named Kasiski published a method that looks for repeated groups of letters in the ciphertext. The distances between those repeats are multiples of the length of the keyword. Once the length is known, every column of the message is simply a Caesar cipher, and ordinary frequency analysis solves it quickly. This is why modern systems rely on long random keys and carefully designed algorithms instead.";
  $("ct").value = vig(pt, "CIPHER", false, "classic").out;
};

/* ---------- Attack 2: Known-plaintext ---------- */
function kpRun() {
  const P = clean($("kpP").value),
    C = clean($("kpC").value),
    n = Math.min(P.length, C.length);
  if (!n) {
    $("kpS").textContent = "Enter plaintext and ciphertext (letters A-Z).";
    $("kpK").textContent = "";
    return;
  }
  const ks = [];
  for (let i = 0; i < n; i++) ks.push(mod(C.charCodeAt(i) - P.charCodeAt(i)));
  $("kpS").textContent = ks.map(L26).join("");
  let p = n;
  for (let q = 1; q <= n; q++) {
    let ok = true;
    for (let i = q; i < n; i++)
      if (ks[i] !== ks[i % q]) {
        ok = false;
        break;
      }
    if (ok) {
      p = q;
      break;
    }
  }
  $("kpK").textContent =
    ks.slice(0, p).map(L26).join("") +
    (p < n
      ? "  (length " + p + ", repeating pattern confirmed)"
      : "  (no repeat visible: may be only part of the key)");
}
$("kpGo").onclick = kpRun;
$("kpEx").onclick = () => {
  $("kpP").value = "ATTACKATDAWN";
  $("kpC").value = "LXFOPVEFRNHR";
  kpRun();
};

/* ---------- Attack 3: Brute force ---------- */
function bruteRun() {
  const raw = $("bfC").value,
    s = clean(raw),
    L = +$("bfL").value;
  if (s.length < 5) {
    alert("Enter at least 5 letters of ciphertext.");
    return;
  }
  $("bfO").textContent = "Running...";
  setTimeout(() => {
    const t0 = performance.now(),
      c = [...s.slice(0, 80)].map((ch) => ch.charCodeAt(0) - A),
      n = c.length;
    const exp = FREQ.map((f) => (n * f) / 100),
      key = Array(L).fill(0),
      total = Math.pow(26, L),
      cnt = new Array(26);
    let top = [];
    for (let t = 0; t < total; t++) {
      let x = t;
      for (let j = L - 1; j >= 0; j--) {
        key[j] = x % 26;
        x = (x - key[j]) / 26;
      }
      cnt.fill(0);
      for (let i = 0; i < n; i++) cnt[(c[i] - key[i % L] + 26) % 26]++;
      let chi = 0;
      for (let i = 0; i < 26; i++) {
        const d = cnt[i] - exp[i];
        chi += (d * d) / exp[i];
      }
      if (top.length < 5 || chi < top[top.length - 1][0]) {
        top.push([chi, key.slice()]);
        top.sort((a, b) => a[0] - b[0]);
        if (top.length > 5) top.pop();
      }
    }
    let out =
      "Tried " +
      total.toLocaleString() +
      " keys in " +
      Math.round(performance.now() - t0) +
      " ms.\n\n";
    top.forEach((r, i) => {
      const k = r[1].map(L26).join("");
      out +=
        i +
        1 +
        ". key " +
        k +
        " : " +
        vig(raw, k, true, "classic").out.slice(0, 70) +
        "\n";
    });
    $("bfO").textContent = out;
  }, 30);
}
$("bfGo").onclick = bruteRun;
$("bfEx").onclick = () => {
  $("bfL").value = "3";
  $("bfC").value = vig(
    "Meet me at the old bridge tonight after the lesson ends",
    "FOX",
    false,
    "classic",
  ).out;
  bruteRun();
};

/* ---------- Tabs and Home buttons ---------- */
function show(t) {
  document
    .querySelectorAll("#tabs button")
    .forEach((b) => b.setAttribute("aria-selected", b.dataset.t === t));
  document
    .querySelectorAll("main>section")
    .forEach((s) => s.classList.toggle("on", s.id === t));
  window.scrollTo(0, 0);
}
document
  .querySelectorAll("#tabs button")
  .forEach((b) => (b.onclick = () => show(b.dataset.t)));
document
  .querySelectorAll("[data-go]")
  .forEach((b) => (b.onclick = () => show(b.dataset.go)));
