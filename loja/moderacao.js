// Proteção de apelidos e grupos (30/12/2026), só na versão da App Store: a Apple pede filtro, denúncia, bloqueio e contato em todo app onde
// uma pessoa vê o que a outra escreve (diretriz 1.2). monta.mjs copia este arquivo para comum/ e envolve o window.nuvem com modera().
// - Filtro: apelido e nome de grupo ofensivos não são aceitos; os que já existem (ou vêm da web) aparecem como "Participante" e "Grupo".
// - Bloqueio: a pessoa some do ranking, dos perfis e do fim dos jogos deste usuário (lista em jogosDoDia.bloqueados, que acompanha a conta).
//   Se quem bloqueia criou o grupo, ela também sai dele e não volta com o código (banidos, conferido em firestore.rules).
// - Denúncia: denuncias/{grupo_quem_alvo}, que ninguém lê pelo app. suspensos/{uid}, criado à mão no console, impede a conta de criar grupo,
//   entrar em grupo e mudar de nome.
import { getFirestore, doc, setDoc, updateDoc, arrayUnion, arrayRemove, deleteField } from "./firebase.js";

// palavra inteira: as que também são pedaço de palavra comum (puta em computador, pica em picasso)
const INTEIRAS = `puta puto putas putos putinha putinho putona cu cuzao cuzinho cuzuda pica picas picao rola rolas rolao porra merda foda foder fode fodido fodida
  bicha bichas bichona bixa boiola baitola viado viadinho viadao veado sapatao traveco xota xoxota xereca xana xoroca tcheca vadia vadias quenga
  retardado retardada mongol mongoloide aleijado esporra gozada gozei tesao tesuda tesudo suruba surubas siririca sirica
  nazi nazista fdp vsf vtnc tnc pqp pnc krl krlh nigga nigger faggot fag bitch slut whore cunt dick cock pussy penis vagina anus hentai porno porn sexo nude nudes xvideos
  peituda rabuda bucetuda pirocudo pirocuda lolicon`.split(/\s+/);
// pedaço: valem em qualquer lugar, também com espaço ou ponto no meio
const TRECHOS = `caralh buceta bucet piroca boquet punhet arrombad estupr pedofil hitler fodase vagabund filhodaputa filhadaputa filhodeputa
  vaitomar tomarnocu vaisefod sefoder chupameu chupaminha macacofedorento pornhub motherfuck fuckyou whitepower heilh`.split(/\s+/);
const TROCAS = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", "@": "a", $: "s", "!": "i" };
// letra repetida não escapa (putaaa), mas "rr" continua pedindo as duas (porra não é pora)
const re = p => p.replace(/(.)\1*/g, m => (m.length > 1 ? `${m[0]}{${m.length},}` : m + "+"));
const RI = new RegExp(`^(${INTEIRAS.map(re).join("|")})$`), RT = new RegExp(TRECHOS.map(re).join("|"));
export function ofensivo(txt) {
  const partes = String(txt || "").normalize("NFKD").replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, "").toLowerCase().split(/[^a-z0-9@$!]+/)
    .map(p => (/[a-z]/.test(p) ? p.replace(/!+$/, "").replace(/[0134578@$!]/g, c => TROCAS[c] || c) : p)).filter(Boolean);
  if (partes.some(p => RI.test(p) || RI.test(p.replace(/[0-9]+$/, "")))) return true;
  const junto = partes.join("");
  if (RT.test(junto)) return true;
  // letras soltas: "p u t a", "p.u.t.a"
  return partes.length > 1 && partes.every(p => p.length === 1) && RI.test(junto);
}
export const AVISO_NOME = "Escolha outro nome: esse pode ofender alguém.";
const confere = t => { if (ofensivo(t)) throw new Error(AVISO_NOME); };
const nomeLimpo = (t, no) => (ofensivo(t) ? no : t);

const LB = "jogosDoDia.bloqueados";   // [{ uid, nome, cod, dono }] — dono: foi tirada de um grupo meu
const bloqueados = () => { try { const l = JSON.parse(localStorage.getItem(LB)); return Array.isArray(l) ? l.filter(x => x && typeof x.uid === "string") : []; } catch { return []; } };
const online = () => { if (!navigator.onLine) throw new Error("offline"); };   // sem internet o Firestore esperaria para sempre

// tira quem está bloqueado e troca os nomes ofensivos, antes de qualquer tela ver
function limpa(dados) {
  if (!dados) return dados;
  const fora = new Set(bloqueados().map(b => b.uid)), g = dados.grupo;
  const res = (dados.res || []).filter(r => !fora.has(r.uid)).map(r => ({ ...r, apelido: nomeLimpo(r.apelido, "Participante") }));
  if (!g) return { ...dados, res };
  const nomes = {};
  for (const [u, n] of Object.entries(g.nomes || {})) if (!fora.has(u)) nomes[u] = nomeLimpo(n, "Participante");
  return { ...dados, res, grupo: { ...g, nome: nomeLimpo(g.nome, "Grupo"), membros: (g.membros || []).filter(u => !fora.has(u)), nomes } };
}

export function modera(n) {
  const o = Object.create(null), db = getFirestore();
  for (const k of ["entrar", "mudaApelido", "criarGrupo", "renomearGrupo", "resultados", "ouvirDia", "cacheGrupo"]) o[k] = n[k].bind(n);
  const estado = Object.getOwnPropertyDescriptor(n, "estado").get;
  Object.defineProperty(n, "estado", { get() { const e = estado.call(n); return { ...e, grupos: e.grupos.map(g => ({ ...g, nome: nomeLimpo(g.nome, "Grupo") })) }; } });
  return Object.assign(n, {
    async entrar(a) { confere(a); return o.entrar(a); },
    async mudaApelido(a) { confere(a); return o.mudaApelido(a); },
    async criarGrupo(nome) { confere(nome); return o.criarGrupo(nome); },
    async renomearGrupo(cod, nome) { confere(nome); return o.renomearGrupo(cod, nome); },
    async resultados(...a) { return limpa(await o.resultados(...a)); },
    ouvirDia: (cod, dia, cb) => o.ouvirDia(cod, dia, d => cb(limpa(d))),
    cacheGrupo: (cod, dia, d) => o.cacheGrupo(cod, dia, limpa(d)),
    bloqueados,
    // uma denúncia por pessoa denunciada (ou pelo grupo, alvo "grupo"); mandar de novo troca o motivo
    async denunciar(cod, alvo, motivo, nome, grupo) {
      online();
      const eu = n.estado.uid;
      await setDoc(doc(db, "denuncias", `${cod}_${eu}_${alvo}`), { cod, de: eu, alvo, motivo, nome: String(nome || "").slice(0, 40), grupo: String(grupo || "").slice(0, 40), t: Date.now() });
    },
    async bloquear(cod, uid, nome, souDono) {
      if (souDono) { online(); await updateDoc(doc(db, "grupos", cod), { membros: arrayRemove(uid), [`nomes.${uid}`]: deleteField(), banidos: arrayUnion(uid) }); }
      localStorage.setItem(LB, JSON.stringify([...bloqueados().filter(b => b.uid !== uid), { uid, nome: String(nome || "?").slice(0, 40), ...(souDono ? { cod, dono: true } : {}) }]));
      localStorage.removeItem("jogosDoDia.grupo");
    },
    // desbloquear: volta a aparecer; se saiu de um grupo meu, pode entrar de novo com o código
    async desbloquear(uid) {
      const b = bloqueados().find(x => x.uid === uid);
      if (b?.dono) { online(); await updateDoc(doc(db, "grupos", b.cod), { banidos: arrayRemove(uid) }).catch(e => { if (!["permission-denied", "not-found"].includes(e.code)) throw e; }); }   // o grupo já não é meu
      localStorage.setItem(LB, JSON.stringify(bloqueados().filter(x => x.uid !== uid)));
    },
  });
}
