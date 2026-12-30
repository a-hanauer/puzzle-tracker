// Jogos do Dia na nuvem (Firebase, projeto "Puzzle Tracker"), desde 09/11/2026.
// - Conta: anônima, criada na hora (sem cadastro); pode ganhar e-mail e senha para entrar em outro aparelho.
// - Progresso: cada chave dos jogos salva no aparelho (os mesmos prefixos do backup) tem uma cópia em
//   users/{uid}/prog/{chave}. Envia o que mudou; recebe o que mudou em outro aparelho e junta sem perder nada.
// - Ranking: grupos de amigos por código de convite (grupos/{cod}); cada resultado do dia vai para
//   grupos/{cod}/res/{dia_jogo_uid}. As regras do banco (firestore.rules) garantem que cada um só grava o seu.
// O painel (index.html) fala com este módulo por window.nuvem; sem internet, nada quebra: tudo continua local.
// Desde 22/11/2026 os jogos da casa também carregam este módulo (comum/recorde.js, só para quem tem grupo): mandam o
// resultado na hora em que a partida termina e ouvem ao vivo os resultados de hoje do grupo (ouvirDia).
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInAnonymously, EmailAuthProvider, linkWithCredential,
  signInWithEmailAndPassword, signInWithCredential, getAdditionalUserInfo, signOut, sendPasswordResetEmail, reauthenticateWithCredential, deleteUser,
  OAuthProvider, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, getDocs, query, where, writeBatch, deleteDoc,
  arrayUnion, arrayRemove, deleteField, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyDgguzFL-6FtOwaKo0x0r5OBI5uhsrG2qA",
  authDomain: "puzzle-tracker-c683a.firebaseapp.com",
  projectId: "puzzle-tracker-c683a",
  storageBucket: "puzzle-tracker-c683a.firebasestorage.app",
  messagingSenderId: "737948537482",
  appId: "1:737948537482:web:ec0e6648c063809ea85373",
});
const auth = getAuth(app), db = getFirestore(app);
auth.languageCode = "pt-BR";   // e-mails do Firebase (recuperar a senha) em português

const LS = "jogosDoDia.nuvem";   // { uid, apelido, grupos: [{cod, nome}], env: {chave: hash}, pull: ms, res: {id: hash} }
const ler = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
const gravar = s => { try { localStorage.setItem(LS, JSON.stringify(s)); } catch {} };
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + s.length; };
const idChave = k => encodeURIComponent(k).replace(/\./g, "%2E");
const ouvintes = new Set();
const avisa = () => ouvintes.forEach(f => { try { f(); } catch {} });

let user = null, prefixos = [], fundir = null, sincronizando = null, ultimaSync = 0, erro = "", excluindo = false, trocando = false, enviando = null;
const pronto = new Promise(res => onAuthStateChanged(auth, u => { user = u; res(); avisa(); }));

// ---------- progresso ----------
function chavesLocais() {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k !== LS && !/^jogosDoDia\.(fora|grupo|rankVisto|reentrar)$/.test(k) && prefixos.some(p => k.startsWith(p))) out[k] = localStorage.getItem(k);
  }
  return out;
}
const ehObj = x => !!x && typeof x === "object" && !Array.isArray(x);
// estatísticas de um jogo (30/12/2026): soma os dias dos dois lados e refaz a conta (jogos, sequência, recorde). Sanduba e 5PILA só guardam
// contadores: fica o maior de cada, e a sequência de quem jogou por último
function juntaStats(a, b) {
  const m = { ...b, ...a }, mapas = ["times", "inc", "pts", "tries", "won"].filter(c => ehObj(a[c]) || ehObj(b[c]));
  if (mapas.length) {
    for (const c of mapas) m[c] = { ...(b[c] || {}), ...(a[c] || {}) };
    if ("streak" in m) {
      const dias = [...new Set(mapas.flatMap(c => Object.keys(m[c])))].map(Number).sort((x, y) => x - y);
      let run = 0, best = 0, ant = null;
      for (const d of dias) { run = d - 1 === ant ? run + 1 : 1; best = Math.max(best, run); ant = d; }
      Object.assign(m, { played: dias.length, streak: run, best: Math.max(best, a.best || 0, b.best || 0), lastDay: ant || 0 });
    }
    return m;
  }
  const n = s => { const p = String(s || "").match(/\d+/g) || []; return p.reduce((t, x) => t * 100 + +x, 0); };
  const ultimo = x => n(Object.entries(x).find(([c]) => /^last/i.test(c))?.[1]);
  const novo = ultimo(a) >= ultimo(b) ? a : b;
  Object.assign(m, novo);
  for (const c of ["played", "wins", "best", "maxStreak"]) if (c in a || c in b) m[c] = Math.max(a[c] || 0, b[c] || 0);
  const maior = (a.played || 0) >= (b.played || 0) ? a : b;
  if (maior.dist) m.dist = maior.dist;
  return m;
}
// junta duas versões da mesma chave quando as duas mudaram (o painel ensina a juntar as suas; senão, fica a "maior").
// conta = acabou de entrar numa conta que já existia: nas preferências, vale o que está na conta
function junta(k, local, remoto, conta) {
  if (fundir) { try { const r = fundir(k, local, remoto, conta); if (r != null) return r; } catch {} }
  try {
    const a = JSON.parse(local), b = JSON.parse(remoto);
    if (/(:|-)stats(:|$)/.test(k) && ehObj(a) && ehObj(b)) return JSON.stringify(juntaStats(a, b));
    if (k === "jogosDoDia.bloqueados" && Array.isArray(a) && Array.isArray(b)) return JSON.stringify([...a, ...b.filter(x => !a.some(y => y.uid === x.uid))]);
    if (conta && !(a && b && typeof a === "object" && typeof b === "object")) return remoto;
    if (a && b && typeof a === "object" && typeof b === "object") {
      if (!!a.done !== !!b.done) return a.done ? local : remoto;     // partida terminada vale mais
      if (Array.isArray(a.found) && Array.isArray(b.found)) {         // Gerânio: soma as achadas
        const m = { ...b, ...a, found: [...new Set([...b.found, ...a.found])], raras: [...new Set([...(b.raras || []), ...(a.raras || [])])] };
        return JSON.stringify(m);
      }
    }
  } catch { if (conta) return remoto; }   // texto simples (tema, por exemplo)
  return local.length >= remoto.length ? local : remoto;
}
async function sincroniza() {
  if (excluindo || trocando || !user || !navigator.onLine) return;
  const s = ler(); s.env ||= {};
  const col = collection(db, "users", user.uid, "prog");
  // 1) recebe o que mudou desde a última vez
  const desde = s.pull || 0, agora = Date.now();
  const snap = await getDocs(desde ? query(col, where("t", ">", desde - 60000)) : col);
  snap.forEach(d => {
    const { k, v } = d.data(); if (!k || v == null) return;
    const local = localStorage.getItem(k), env = s.env[k];
    if (local === v) { s.env[k] = hash(v); return; }
    if (local == null || hash(local) === env) { localStorage.setItem(k, v); s.env[k] = hash(v); }   // aqui não mudou: fica a de lá
    else { const m = junta(k, local, v, s.entrou); localStorage.setItem(k, m); if (m === v) s.env[k] = hash(v); }   // mudou dos dois lados
  });
  s.pull = agora;
  // 2) envia o que mudou aqui (em lotes de até 400)
  const locais = chavesLocais(), mudou = Object.entries(locais).filter(([k, v]) => s.env[k] !== hash(v));
  for (let i = 0; i < mudou.length; i += 400) {
    const b = writeBatch(db);
    for (const [k, v] of mudou.slice(i, i + 400)) {
      if (v.length > 190000) continue;
      b.set(doc(col, idChave(k)), { k, v, t: Date.now() });
    }
    await b.commit();
    for (const [k, v] of mudou.slice(i, i + 400)) s.env[k] = hash(v);
  }
  const fica = { ...ler(), env: s.env, pull: s.pull }; delete fica.entrou; gravar(fica);   // relê: um grupo pode ter entrado enquanto isto rodava
  ultimaSync = Date.now();
  return snap.size;
}

// ---------- ranking ----------
const ALFA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
// Segurança: o dono de um grupo consegue gravar qualquer texto em "membros"/"nomes" e esses ids vão para atributos do
// HTML do ranking. Só passam ids no formato do Firebase Auth (letras e números); o resto é descartado na chegada.
const UID_OK = /^[A-Za-z0-9]{1,128}$/;
const limpaGrupo = g => {
  if (!g) return g;
  const membros = (Array.isArray(g.membros) ? g.membros : []).filter(u => typeof u === "string" && UID_OK.test(u));
  const nomes = {};
  for (const [k, v] of Object.entries(g.nomes && typeof g.nomes === "object" ? g.nomes : {})) if (UID_OK.test(k)) nomes[k] = String(v ?? "").slice(0, 40);
  return { ...g, membros, nomes, dono: UID_OK.test(g.dono || "") ? g.dono : "", nome: String(g.nome ?? "").slice(0, 40) };
};
const limpaRes = l => l.filter(r => r && typeof r.uid === "string" && UID_OK.test(r.uid));

const codigo = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => ALFA[b % ALFA.length]).join("");
// Passe (30/11/2026): um segredo aleatório desta conta, guardado no aparelho e no backup, com uma cópia em grupos/{cod}/chaves/{uid}
// (ninguém lê). Quem importa o backup num atalho novo (outra conta anônima) mostra o passe e assume o lugar da conta antiga no
// grupo, em vez de virar outro participante (assumir, abaixo; as regras conferem o passe).
const passeNovo = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => ALFA[b % ALFA.length]).join("");
function passe() { const s = ler(); if (!s.passe) { s.passe = passeNovo(); gravar(s); } return s.passe; }
async function guardaChave(cod) {
  try { await setDoc(doc(db, "grupos", cod, "chaves", user.uid), { s: passe() }); const s = ler(); s.chaves = { ...(s.chaves || {}), [cod]: 1 }; gravar(s); }
  catch (e) { console.warn("nuvem: chave", cod, e); }
}
const apagaLotes = async docs => { for (let i = 0; i < docs.length; i += 400) { const b = writeBatch(db); docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); } };
const apagaMeusRes = async cod => apagaLotes((await getDocs(query(collection(db, "grupos", cod, "res"), where("uid", "==", user.uid)))).docs);
// sai de um grupo sem deixar nada (29/12/2026): apaga os meus resultados, o passe e o apelido; o grupo passa para outra pessoa se eu
// era quem editava, e some se eu era a única. Se voltar com o código, o histórico sobe de novo.
async function deixaGrupo(cod) {
  const ref = doc(db, "grupos", cod), eu = user.uid, d = await getDoc(ref);
  if (!d.exists()) return;
  await apagaMeusRes(cod);
  for (const x of ["trocas", "chaves"]) await deleteDoc(doc(db, "grupos", cod, x, eu)).catch(e => console.warn("nuvem:", x, e));
  const g = d.data(), outros = (g.membros || []).filter(u => u !== eu);
  if (outros.length === (g.membros || []).length) return;   // já não estava no grupo
  if (!outros.length) return deleteDoc(ref);
  const upd = { membros: arrayRemove(eu), [`nomes.${eu}`]: deleteField() };
  if (g.dono === eu) upd.dono = outros[0];
  await updateDoc(ref, upd);
}
async function perfil() {
  if (!user) return ler();
  const d = await getDoc(doc(db, "users", user.uid)), s = ler();
  if (d.exists()) {
    const p = d.data();
    s.apelido = p.apelido || s.apelido;
    if (Array.isArray(p.grupos)) s.grupos = p.grupos;
  }
  s.uid = user.uid; gravar(s); avisa();
  return s;
}
async function salvaPerfil(s) { gravar(s); await setDoc(doc(db, "users", user.uid), { apelido: s.apelido || "", grupos: s.grupos || [] }, { merge: true }); avisa(); }   // grava aqui primeiro: depois da espera, s já pode estar velho
// Envia os resultados que ainda não foram (ou mudaram). Lotes pequenos: cada gravação confere nas regras se a pessoa é do
// grupo (um get() no grupo), e o banco recusa o lote inteiro se passar de 20 consultas — com lotes de 100, o histórico dos
// dias anteriores nunca subia. Se um lote falhar, tenta um a um, para um resultado estranho não segurar os outros.
const RES_V = 3;   // subir para reenviar tudo de todo mundo (3: 10/11/2026, para garantir o histórico antigo de todos)
function enviaResultados(lista) { const p = enviaRes(lista).finally(() => { if (enviando === p) enviando = null; }); return (enviando = p); }
async function enviaRes(lista) {
  const s = ler(); if (excluindo || trocando || !user || !s.grupos?.length || !navigator.onLine) return;
  if (s.resV !== RES_V) { s.res = {}; s.resV = RES_V; }
  s.res ||= {};
  const marca = r => hash(JSON.stringify(r) + s.apelido + s.grupos.map(g => g.cod).join());
  const ok = r => typeof r.valor === "number" && r.valor >= 0 && r.valor < 100000 && /^\d{4}-\d\d-\d\d$/.test(r.dia) && (r.jogo || "").length <= 24;
  const novos = lista.filter(r => ok(r) && s.res[`${r.dia}_${r.jogo}`] !== marca(r))
    .sort((a, b) => b.dia.localeCompare(a.dia));   // os mais recentes primeiro
  const grava = (b, r) => { for (const g of s.grupos)
    b.set(doc(db, "grupos", g.cod, "res", `${r.dia}_${r.jogo}_${user.uid}`), { ...r, dica: !!r.dica, uid: user.uid, apelido: s.apelido || "", t: Date.now() }); };
  const porLote = Math.max(1, Math.floor(8 / s.grupos.length));
  let falhas = 0;
  for (let i = 0; i < novos.length; i += porLote) {
    const parte = novos.slice(i, i + porLote);
    try { const b = writeBatch(db); parte.forEach(r => grava(b, r)); await b.commit(); parte.forEach(r => s.res[`${r.dia}_${r.jogo}`] = marca(r)); }
    catch (e) {
      for (const r of parte) {
        try { const b = writeBatch(db); grava(b, r); await b.commit(); s.res[`${r.dia}_${r.jogo}`] = marca(r); }
        catch (e2) { falhas++; console.warn("nuvem: resultado recusado", r, e2); }
      }
    }
    if (i % 80 === 0) gravar({ ...ler(), res: s.res, resV: s.resV });   // guarda o avanço no caminho
  }
  // resumo do que está na nuvem (Ajustes → Conta na nuvem): quantos dias de resultado e desde quando
  const marcados = Object.keys(s.res), desde = marcados.map(k => k.slice(0, 10)).sort()[0] || "";
  const envio = { t: Date.now(), total: marcados.length, desde, agora: novos.length - falhas, falhas };
  gravar({ ...ler(), res: s.res, resV: s.resV, envio });
  return envio;
}

// ---------- entrar com Apple, Google ou e-mail (30/12/2026) ----------
const provedores = () => (user?.providerData || []).map(p => p.providerId);
// prova = { prov: "apple" | "google", idToken, nonce, accessToken, code, nome }, que vem do iPhone (LoginPlugin.swift)
const credencial = p => p.prov === "apple" ? new OAuthProvider("apple.com").credential({ idToken: p.idToken, rawNonce: p.nonce }) : GoogleAuthProvider.credential(p.idToken, p.accessToken || null);
// passa deste aparelho para uma conta que já existe, sem perder nada: o progresso daqui fica e se junta ao da conta (s.env vazio = compara
// tudo); se a conta daqui era a anônima e tinha grupos, a outra assume o lugar dela (jogosDoDia.reentrar, o mesmo caminho do backup,
// que o painel tenta de novo se faltar internet)
async function trocaConta(entra) {
  if (sincronizando) await sincronizando;
  if (enviando) await enviando.catch(() => {});
  const era = ler(), uidEra = user?.isAnonymous ? user.uid : "";
  if (uidEra && era.grupos?.length) for (const g of era.grupos) { await guardaChave(g.cod); if (!ler().chaves?.[g.cod]) throw new Error("offline"); }
  trocando = true;
  try {
    user = (await entra()).user;
    if (user.uid !== uidEra) {
      if (uidEra && era.grupos?.length) localStorage.setItem("jogosDoDia.reentrar", JSON.stringify({ uid: uidEra, passe: ler().passe, apelido: era.apelido || "", grupos: era.grupos }));
      localStorage.removeItem("jogosDoDia.grupo");
      gravar({ uid: user.uid, apelido: era.apelido || "", entrou: 1 });
    }
  } finally { trocando = false; }
  const s = await perfil();
  if (s.apelido) await salvaPerfil(s);
}

window.nuvem = {
  pronto,
  // configura: prefixos das chaves dos jogos e, opcional, como juntar uma chave que mudou dos dois lados
  configura(opts) { prefixos = opts.prefixos || prefixos; fundir = opts.fundir || fundir; },
  ouvir(f) { ouvintes.add(f); return () => ouvintes.delete(f); },
  get estado() {
    const s = ler();
    return { conectado: !!user, anonimo: !!user?.isAnonymous, email: user?.email || "", provs: provedores(), uid: user?.uid || "",
      apelido: s.apelido || "", grupos: s.grupos || [], ultimaSync, erro, envio: s.envio || null };
  },
  // entra sem cadastro (cria a conta anônima na primeira vez) e guarda o apelido
  async entrar(apelido) {
    await pronto;
    if (!user) user = (await signInAnonymously(auth)).user;
    const s = await perfil();
    if (apelido) { s.apelido = apelido.trim().slice(0, 20); await salvaPerfil(s); }
    await this.sincroniza();
    return this.estado;
  },
  async sincroniza() {
    if (sincronizando) return sincronizando;
    sincronizando = sincroniza().then(n => { erro = ""; return n; }).catch(e => { erro = e.code || e.message || String(e); console.warn("nuvem", e); })
      .finally(() => { sincronizando = null; avisa(); });
    return sincronizando;
  },
  async criarGrupo(nome) {
    const s = ler(), cod = codigo();
    await setDoc(doc(db, "grupos", cod), { nome: (nome || "Amigos").slice(0, 40), dono: user.uid, membros: [user.uid], nomes: { [user.uid]: s.apelido || "" } });
    s.grupos = [...(s.grupos || []).filter(g => g.cod !== cod), { cod, nome: nome || "Amigos" }];
    await salvaPerfil(s);
    await guardaChave(cod);
    return cod;
  },
  async entrarGrupo(cod) {
    cod = (cod || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const ref = doc(db, "grupos", cod), d = await getDoc(ref);
    if (!d.exists()) throw new Error("Não achei um grupo com esse código.");
    const s = ler();
    await updateDoc(ref, { membros: arrayUnion(user.uid), [`nomes.${user.uid}`]: s.apelido || "" });
    s.grupos = [...(s.grupos || []).filter(g => g.cod !== cod), { cod, nome: d.data().nome || "Amigos" }];
    s.res = {};   // manda de novo os resultados, agora também para este grupo
    await salvaPerfil(s);
    await guardaChave(cod);
    return d.data().nome;
  },
  // assume o lugar de outra conta (a do atalho antigo) num grupo, com o passe dela (vem no backup): troca o id nos membros, no
  // apelido e no dono, e apaga os resultados antigos (os desta conta sobem de novo com o histórico). Devolve false se não deu.
  async assumir(cod, velho, passeVelho) {
    cod = (cod || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!user || !velho || velho === user.uid || !passeVelho) return false;
    const ref = doc(db, "grupos", cod), d = await getDoc(ref);
    if (!d.exists()) throw new Error("Não achei um grupo com esse código.");
    const g = d.data(), membros = g.membros || [];
    if (!membros.includes(velho)) return false;
    await setDoc(doc(db, "grupos", cod, "trocas", user.uid), { de: velho, s: passeVelho });
    const s = ler(), novos = membros.includes(user.uid) ? membros.filter(u => u !== velho) : membros.map(u => u === velho ? user.uid : u);
    const upd = { membros: novos, [`nomes.${velho}`]: deleteField(), [`nomes.${user.uid}`]: s.apelido || g.nomes?.[velho] || "" };
    if (g.dono === velho) upd.dono = user.uid;
    await updateDoc(ref, upd);
    try {
      const velhos = await getDocs(query(collection(db, "grupos", cod, "res"), where("uid", "==", velho)));
      for (let i = 0; i < velhos.docs.length; i += 400) { const b = writeBatch(db); velhos.docs.slice(i, i + 400).forEach(x => b.delete(x.ref)); await b.commit(); }
    } catch (e) { console.warn("nuvem: resultados antigos", e); }
    const s2 = ler();   // relê: a sincronização pode ter gravado no meio
    s2.grupos = [...(s2.grupos || []).filter(x => x.cod !== cod), { cod, nome: g.nome || "Amigos" }];
    s2.res = {};
    await salvaPerfil(s2);
    await guardaChave(cod);
    return true;
  },
  passe,
  async sairGrupo(cod) {
    const s = ler();
    try { await deixaGrupo(cod); } catch (e) { console.warn("nuvem: sair", e); await updateDoc(doc(db, "grupos", cod), { membros: arrayRemove(user.uid), [`nomes.${user.uid}`]: deleteField() }).catch(() => {}); }
    s.grupos = (s.grupos || []).filter(g => g.cod !== cod);
    await salvaPerfil(s);
  },
  // só quem criou o grupo: muda o nome e tira pessoas (as regras do banco conferem)
  async renomearGrupo(cod, nome) {
    nome = (nome || "").trim().slice(0, 40); if (!nome) return;
    await updateDoc(doc(db, "grupos", cod), { nome });
    const s = ler(); s.grupos = (s.grupos || []).map(g => g.cod === cod ? { ...g, nome } : g); await salvaPerfil(s);
  },
  async removerMembro(cod, uid) { await updateDoc(doc(db, "grupos", cod), { membros: arrayRemove(uid), [`nomes.${uid}`]: deleteField() }); },
  // confere os grupos guardados: traz o nome novo e esquece os grupos de onde a pessoa foi removida
  async confereGrupos() {
    const s = ler(); if (!user || !s.grupos?.length || !navigator.onLine) return;
    let mudou = false; const fica = [];
    for (const g of s.grupos) {
      try {
        const d = await getDoc(doc(db, "grupos", g.cod));
        if (!d.exists() || !(d.data().membros || []).includes(user.uid)) { mudou = true; if (d.exists()) await apagaMeusRes(g.cod); continue; }
        const nome = d.data().nome; if (nome && nome !== g.nome) { g.nome = nome; mudou = true; }
      } catch {}
      fica.push(g);
    }
    if (mudou) { const s2 = ler(); s2.grupos = [...fica, ...(s2.grupos || []).filter(g => !s.grupos.some(x => x.cod === g.cod))]; await salvaPerfil(s2); }   // e os que entraram enquanto conferia
    const ch = ler().chaves || {};
    for (const g of fica) if (!ch[g.cod]) await guardaChave(g.cod);   // quem já estava no grupo antes do passe (30/11/2026)
  },
  async mudaApelido(apelido) { const s = ler(); s.apelido = apelido.trim().slice(0, 20); s.res = {}; await salvaPerfil(s); },
  enviaResultados,
  // manda de novo todo o histórico para os grupos (Ajustes → "Enviar meu histórico de novo")
  async reenviaTudo(lista) { const s = ler(); s.res = {}; gravar(s); return enviaResultados(lista); },
  // resultados do grupo entre dois dias (inclusive), já com os nomes dos membros
  async resultados(cod, de, ate) {
    const g = await getDoc(doc(db, "grupos", cod));
    const q = de === ate ? query(collection(db, "grupos", cod, "res"), where("dia", "==", de))
      : query(collection(db, "grupos", cod, "res"), where("dia", ">=", de), where("dia", "<=", ate));
    const r = await getDocs(q);
    return { grupo: g.exists() ? limpaGrupo(g.data()) : null, res: limpaRes(r.docs.map(d => d.data())) };
  },
  // resultados de um dia do grupo, ao vivo: cb({ grupo, res }) agora e a cada mudança (alguém terminou um jogo, entrou,
  // mudou o apelido). Devolve a função que para de ouvir. Sem internet, o Firestore espera e retoma sozinho.
  ouvirDia(cod, dia, cb) {
    let grupo, res, vivo = true;
    const manda = () => { if (vivo && grupo !== undefined && res !== undefined) cb({ grupo, res }); };
    const erro = e => console.warn("nuvem: ouvir", e);
    const p1 = onSnapshot(doc(db, "grupos", cod), d => { grupo = d.exists() ? limpaGrupo(d.data()) : null; manda(); }, erro);
    const p2 = onSnapshot(query(collection(db, "grupos", cod, "res"), where("dia", "==", dia)), q => { res = limpaRes(q.docs.map(d => d.data())); manda(); }, erro);
    return () => { vivo = false; p1(); p2(); };
  },
  // guarda os resultados de hoje do grupo em "jogosDoDia.grupo" (o painel e o fim de cada jogo leem dali)
  cacheGrupo(cod, dia, dados) {
    const g = limpaGrupo(dados.grupo) || {};
    const quem = new Set(g.membros || []);   // só quem está no grupo (resultados de quem saiu ou trocou de conta ficam de fora; 30/11/2026)
    const res = limpaRes(dados.res).filter(r => r.dia === dia && quem.has(r.uid)).map(({ uid, apelido, jogo, tipo, valor, max, won, dica, t }) => ({ uid, apelido, jogo, tipo, valor, max, won, dica, t }));
    try { localStorage.setItem("jogosDoDia.grupo", JSON.stringify({ dia, cod, nome: g.nome || "", eu: user?.uid || ler().uid || "", membros: g.membros || [], nomes: g.nomes || {}, res })); } catch {}
  },
  // conta: liga e-mail e senha à conta anônima (para entrar em outro aparelho) ou entra numa conta que já existe
  async ligarEmail(email, senha) { await linkWithCredential(user, EmailAuthProvider.credential(email, senha)); await auth.currentUser.reload(); user = auth.currentUser; avisa(); },
  async entrarEmail(email, senha) {
    await pronto; await trocaConta(() => signInWithEmailAndPassword(auth, email, senha));   // recebe tudo e junta com o que tem aqui
    await this.sincroniza(); return this.estado;
  },
  // entra com Apple ou Google. Conta deste aparelho (anônima): liga a ela, e o id não muda (progresso e grupos ficam como estão). Se esse
  // Apple/Google já tem conta, entra nela e junta. Já com conta: liga mais um jeito de entrar. Devolve "nova", "ligou" ou "juntou".
  async entrarCom(prova) {
    await pronto;
    const cred = credencial(prova); let fim = "nova";
    if (user) {
      try { user = (await linkWithCredential(user, cred)).user; fim = "ligou"; }
      catch (e) {
        if (!user.isAnonymous || !/credential-already-in-use|email-already-in-use/.test(e.code || "")) throw e;
        // a Apple só aceita cada prova uma vez: o Firebase devolve outra no próprio erro
        const outra = (prova.prov === "apple" ? OAuthProvider : GoogleAuthProvider).credentialFromError(e) || cred;
        await trocaConta(() => signInWithCredential(auth, outra)); fim = "juntou";
      }
    } else await trocaConta(async () => { const r = await signInWithCredential(auth, cred); fim = getAdditionalUserInfo(r)?.isNewUser ? "nova" : "juntou"; return r; });
    const s = await perfil(), nome = (prova.nome || user.providerData.find(p => p.displayName)?.displayName || "").trim().split(/\s+/)[0];
    if (!s.apelido && nome) { s.apelido = nome.slice(0, 20); await salvaPerfil(s); }   // sugestão: só aparece para alguém se a pessoa entrar num grupo, e lá dá para trocar
    await this.sincroniza(); avisa();
    return fim;
  },
  // esqueci a senha: o Firebase manda um e-mail com um link para criar uma senha nova
  async recuperarSenha(email) { await sendPasswordResetEmail(auth, (email || "").trim()); },
  // apaga a conta e tudo o que é dela na nuvem (exigência da App Store, até para a conta anônima); o progresso deste aparelho fica.
  // Com e-mail, o Firebase pede a senha de novo; com Apple ou Google, a pessoa entra outra vez (prova, como em entrarCom), e o acesso do app
  // à conta Apple é cancelado, como a Apple pede. Se algo falhar no meio, dá para tentar de novo: a conta só sai no fim.
  async excluirConta(prova) {
    if (!user) return;
    if (!navigator.onLine) throw new Error("offline");
    if (!user.isAnonymous) {
      await reauthenticateWithCredential(user, prova?.idToken ? credencial(prova) : EmailAuthProvider.credential(user.email, prova || ""));
      if (prova?.code) {
        try {
          const r = await fetch(`https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=${app.options.apiKey}`, { method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ providerId: "apple.com", tokenType: "CODE", token: prova.code, idToken: await user.getIdToken() }) });
          if (!r.ok) console.warn("nuvem: cancelar o acesso da Apple", r.status, await r.text());
        } catch (e) { console.warn("nuvem: cancelar o acesso da Apple", e); }   // não impede de excluir
      }
    }
    if (sincronizando) await sincronizando;
    if (enviando) await enviando.catch(() => {});
    excluindo = true;
    try {
      const s = await perfil();
      for (const g of s.grupos || []) await deixaGrupo(g.cod);
      await apagaLotes((await getDocs(collection(db, "users", user.uid, "prog"))).docs);
      await deleteDoc(doc(db, "users", user.uid));
      try { await deleteUser(user); }
      catch (e) { if (!user.isAnonymous || e.code !== "auth/requires-recent-login") throw e; await signOut(auth); }   // anônima antiga: já sem nenhum dado, só o número
      ["nuvem", "grupo", "rankVisto", "reentrar"].forEach(k => localStorage.removeItem("jogosDoDia." + k));
      user = null; ultimaSync = 0; erro = "";
    } finally { excluindo = false; avisa(); }
  },
  async sair() {
    if (user && navigator.onLine) await this.sincroniza();   // o que foi jogado agora há pouco vai junto
    if (enviando) await enviando.catch(() => {});
    localStorage.removeItem("jogosDoDia.grupo"); await signOut(auth); gravar({}); user = null; avisa(); },
};
window.dispatchEvent(new Event("nuvem"));
