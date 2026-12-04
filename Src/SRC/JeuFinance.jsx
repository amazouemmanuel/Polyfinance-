import { useState, useRef, useEffect } from "react";
import QuizFinance from "./QuizFinance";

// ============================================================
// 12 MOIS POUR RÉUSSIR — jeu éducatif PolyFinance
// Aucune donnée n'est enregistrée : tout vit en mémoire le temps de la partie.
// Les montants sont fictifs et servent uniquement à apprendre.
// ============================================================

const C = {
  navy: "#1B4D6E", navyDark: "#0F2E42", navyLight: "#245f85", teal: "#2AABAA", tealLight: "#3ECFCE", orange: "#F47B2A",
  bg: "#F5F8FA", white: "#FFFFFF", text: "#1a2a35", textMuted: "#6B8FA8", border: "rgba(27,77,110,0.12)",
  green: "#10b981", red: "#ef4444", amber: "#f59e0b",
};

/* ---------- MOTEUR DU JEU ---------- */
const REVENU = 220000;
const FIXES = 120000;
const TAUX_EPARGNE = 0.005; // 0,5 % par mois, dans le jeu
const TAUX_USURIER = 0.15;  // prêteur informel : très cher
const TAUX_CREDIT = 0.02;   // crédit classique
const REMB_MAX = 25000;
const NB_MOIS = 12;

const BADGES = {
  anti: { nom: "Anti-arnaque", icone: "🛡️", desc: "Tu as refusé un placement miracle." },
  code: { nom: "Code secret protégé", icone: "🔐", desc: "Tu n'as pas donné ton code à un faux conseiller." },
  comptes: { nom: "Comptes séparés", icone: "🧾", desc: "Tu as séparé l'argent du commerce et le tien." },
  patience: { nom: "Patience d'or", icone: "⏳", desc: "Tu as résisté à un achat coup de tête." },
  diversif: { nom: "Investisseur malin", icone: "📈", desc: "Tu as diversifié ton placement." },
  limites: { nom: "Limites claires", icone: "🤝", desc: "Tu sais dire non sans te fâcher." },
  prime: { nom: "Prime bien utilisée", icone: "🎁", desc: "Tu as épargné une partie de ta prime." },
  urgence: { nom: "Fonds d'urgence", icone: "🧯", desc: "Tu as payé un imprévu sans t'endetter." },
};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const arrondi = (x) => Math.round(x);
const fmt = (v) => new Intl.NumberFormat("fr-FR").format(Math.round(Number(v) || 0)) + " F";
const dettes = (s) => s.detteU + s.detteC;

function etatInitial() { return { mois: 1, epargne: 0, detteU: 0, detteC: 0, bonheur: 60, badges: [], hist: [] }; }
function payer(s, m) {
  const pris = Math.min(s.epargne, m);
  return { ...s, epargne: s.epargne - pris, detteU: s.detteU + (m - pris) };
}
function humeur(s, d) { return { ...s, bonheur: clamp(s.bonheur + d, 0, 100) }; }
function badge(s, id) { return s.badges.includes(id) ? s : { ...s, badges: [...s.badges, id] }; }

// Chaque événement : 3 choix. run(s) renvoie [nouvel état, message]. bon = meilleure option.
const EVENEMENTS = [
  {
    icone: "🧊", titre: "Le frigo tombe en panne",
    texte: "Réparation : 80 000 F. Tout de suite, sinon la nourriture est perdue.",
    lecon: "Un fonds d'urgence évite d'emprunter cher pour un imprévu : vise 3 à 6 mois de dépenses.",
    choix: [
      { t: "Je paie avec mon épargne", bon: true, run: (s) => { const reste = Math.max(0, 80000 - s.epargne); const n = payer(s, 80000); return [reste === 0 ? badge(n, "urgence") : n, reste === 0 ? "Tu as payé sans dette. C'est le rôle de l'épargne." : "Ton épargne ne suffit pas : le reste part en dette chez un prêteur."]; } },
      { t: "J'emprunte au prêteur du quartier", bon: false, run: (s) => [humeur({ ...s, detteU: s.detteU + 80000 }, -4), "Le prêteur informel prend 15 % d'intérêt par mois. La dette grossit vite."] },
      { t: "Je vis sans frigo ce mois-ci", bon: false, run: (s) => [humeur(payer(s, 30000), -10), "Nourriture gâchée et stress : l'imprévu te coûte quand même."] },
    ],
  },
  {
    icone: "📞", titre: "Un appel « de ton opérateur »",
    texte: "« Ton compte va être bloqué. Donne-moi ton code secret pour le sauver. »",
    lecon: "Un vrai service client ne te demande jamais ton code secret. Raccroche et rappelle toi-même le numéro officiel.",
    choix: [
      { t: "Je donne mon code pour éviter le blocage", bon: false, run: (s) => [humeur(payer(s, 60000), -8), "Le fraudeur vide ton compte en quelques minutes."] },
      { t: "Je raccroche et je rappelle le numéro officiel", bon: true, run: (s) => [humeur(badge(s, "code"), 3), "Bien joué. Aucun service sérieux ne demande ton code."] },
      { t: "Je donne seulement les premiers chiffres", bon: false, run: (s) => [humeur(payer(s, 25000), -4), "Même une partie du code aide les fraudeurs."] },
    ],
  },
  {
    icone: "💸", titre: "Un placement qui double ton argent",
    texte: "Un ami jure qu'il double ton argent en deux semaines. Il a déjà été payé.",
    lecon: "Un rendement énorme et garanti, c'est presque toujours une pyramide. Les premiers paiements servent à attirer de nouvelles victimes.",
    choix: [
      { t: "Je refuse et je vérifie si c'est reconnu par les autorités", bon: true, run: (s) => [humeur(badge(s, "anti"), 2), "Bon réflexe : un gain garanti très élevé est un signal d'alerte."] },
      { t: "Je mets 40 000 F pour tester", bon: false, run: (s) => [humeur(payer(s, 40000), -4), "Après un premier petit paiement, tout a disparu."] },
      { t: "Je mets 100 000 F pour gagner gros", bon: false, run: (s) => [humeur(payer(s, 100000), -9), "Les derniers entrés perdent tout. C'est le schéma d'une pyramide."] },
    ],
  },
  {
    icone: "📱", titre: "Téléphone dernier cri",
    texte: "Un magasin te propose un téléphone à 150 000 F à crédit : mensualités « faciles ».",
    lecon: "Ne finance pas à crédit un bien qui perd de la valeur. Le crédit coûte plus que le prix affiché.",
    choix: [
      { t: "Je le prends à crédit (180 000 F à rembourser)", bon: false, run: (s) => [humeur({ ...s, detteC: s.detteC + 180000 }, 6), "Tu es content, mais tu paies 30 000 F de plus et les mensualités pèsent."] },
      { t: "J'achète un modèle moins cher, comptant, à 60 000 F", bon: true, run: (s) => [humeur(payer(s, 60000), 4), "Tu as un bon téléphone et aucune dette."] },
      { t: "Je garde mon téléphone actuel", bon: true, run: (s) => [humeur(s, 2), "Rien dépensé, rien emprunté. Ton budget respire."] },
    ],
  },
  {
    icone: "🎁", titre: "Tu reçois une prime de 120 000 F",
    texte: "Ton patron te verse une prime exceptionnelle. Que fais-tu ?",
    lecon: "Une rentrée exceptionnelle se partage : une grosse part à l'épargne, un peu pour te faire plaisir.",
    choix: [
      { t: "Je dépense tout, je l'ai bien mérité", bon: false, run: (s) => [humeur(s, 10), "Super moment, mais il ne reste rien."] },
      { t: "Je mets 80 000 F de côté et je me fais plaisir avec 40 000 F", bon: true, run: (s) => [humeur(badge({ ...s, epargne: s.epargne + 80000 }, "prime"), 5), "L'équilibre parfait entre sécurité et plaisir."] },
      { t: "Je mets tout sur le conseil d'un inconnu en ligne", bon: false, run: (s) => { if (Math.random() < 0.3) return [humeur({ ...s, epargne: s.epargne + 120000 }, 6), "Tu as eu de la chance cette fois (une chance sur trois). Ce n'est pas une stratégie."]; return [humeur(s, -8), "Tout est perdu. Un conseil inconnu n'est pas un plan."]; } },
    ],
  },
  {
    icone: "🏥", titre: "Frais de santé : 100 000 F",
    texte: "Une dépense médicale imprévue pour toi ou un proche.",
    lecon: "La santé ne se reporte pas : c'est exactement pour ça qu'on garde une épargne de précaution.",
    choix: [
      { t: "Je paie avec mon épargne", bon: true, run: (s) => { const reste = Math.max(0, 100000 - s.epargne); const n = payer(s, 100000); return [reste === 0 ? badge(n, "urgence") : n, reste === 0 ? "Tu fais face sans t'endetter." : "L'épargne ne couvre pas tout : le reste va chez le prêteur."]; } },
      { t: "J'emprunte au prêteur du quartier", bon: false, run: (s) => [humeur({ ...s, detteU: s.detteU + 100000 }, -5), "Intérêt de 15 % par mois : la dette devient vite un poids."] },
      { t: "Je ne soigne qu'à moitié pour économiser", bon: false, run: (s) => [humeur(payer(s, 40000), -15), "Tu économises peu aujourd'hui et tu paies plus cher demain."] },
    ],
  },
  {
    icone: "🏪", titre: "Ton activité du week-end",
    texte: "Tu vends des boissons le week-end : 70 000 F de recettes ce mois. Que fais-tu ?",
    lecon: "Sépare toujours l'argent de l'activité et ton argent perso. Note chaque vente : c'est la seule façon de connaître ton vrai bénéfice.",
    choix: [
      { t: "Je mélange tout avec mes dépenses perso", bon: false, run: (s) => [humeur({ ...s, epargne: s.epargne + 10000 }, 4), "Tu ne sais plus ce que tu as vraiment gagné. Il ne reste presque rien."] },
      { t: "Je sépare, je note chaque vente et je me verse un salaire fixe", bon: true, run: (s) => [humeur(badge({ ...s, epargne: s.epargne + 60000 }, "comptes"), 3), "Tu connais ton vrai bénéfice. (PolyFinance GF fait exactement ça.)"] },
      { t: "Je réinvestis tout dans du stock", bon: false, run: (s) => [humeur({ ...s, epargne: s.epargne + 30000 }, 1), "Réinvestir est bien, mais sans règle tu n'as plus de coussin."] },
    ],
  },
  {
    icone: "🤝", titre: "Un ami te demande 50 000 F",
    texte: "Il promet de rembourser « bientôt ». Il n'a pas de papier à signer.",
    lecon: "Ne prête que ce que tu peux te permettre de perdre. Dire non poliment protège aussi l'amitié.",
    choix: [
      { t: "Je prête les 50 000 F sans rien noter", bon: false, run: (s) => [humeur(payer(s, 50000), 2), "Ce prêt n'a jamais été remboursé."] },
      { t: "Je prête 15 000 F, une somme que je peux perdre", bon: true, run: (s) => [humeur(payer(s, 15000), 3), "Tu aides sans te mettre en danger."] },
      { t: "Je refuse poliment, en expliquant mon budget", bon: true, run: (s) => [humeur(badge(s, "limites"), -1), "Un peu gênant, mais ton budget est protégé."] },
    ],
  },
  {
    icone: "👟", titre: "Soldes à -50 %",
    texte: "Des baskets à 45 000 F au lieu de 90 000 F. Tu n'en avais pas prévu l'achat.",
    lecon: "Une promo n'est une économie que si tu avais déjà prévu d'acheter. Attends 24 heures avant un achat coup de tête.",
    choix: [
      { t: "Je les achète tout de suite", bon: false, run: (s) => [humeur(payer(s, 45000), 8), "Plaisir immédiat, mais ce n'était pas dans le budget."] },
      { t: "J'attends 24 h et je vérifie mon budget", bon: true, run: (s) => [humeur(badge(s, "patience"), 2), "Le coup de cœur est passé : tu gardes ton argent."] },
      { t: "J'achète en trois fois à crédit", bon: false, run: (s) => [humeur({ ...s, detteC: s.detteC + 50000 }, 6), "« En plusieurs fois » reste une dette, avec des frais."] },
    ],
  },
  {
    icone: "📈", titre: "Les prix augmentent de 10 %",
    texte: "Le marché, le transport et le loyer coûtent plus cher. Ton budget est serré.",
    lecon: "Quand les prix montent, ajuste ton budget ou ton revenu. Ne finance jamais ton niveau de vie avec des dettes chères.",
    choix: [
      { t: "J'emprunte pour garder le même niveau de vie", bon: false, run: (s) => [humeur({ ...s, detteU: s.detteU + 40000 }, 4), "Tu repousses le problème en payant des intérêts très élevés."] },
      { t: "Je réduis les envies et je cherche un revenu en plus", bon: true, run: (s) => [humeur({ ...s, epargne: s.epargne + 25000 }, -3), "Un peu d'effort, mais ton budget retrouve son équilibre."] },
      { t: "Je ne change rien et je vois venir", bon: false, run: (s) => [humeur(payer(s, 20000), -3), "Sans plan, le coût de la vie grignote ton épargne."] },
    ],
  },
  {
    icone: "👥", titre: "Une tontine te séduit",
    texte: "On te propose d'entrer dans une tontine. Les règles ne sont pas les mêmes selon le groupe.",
    lecon: "Une tontine fonctionne avec des personnes de confiance, des règles écrites et un responsable connu. Sinon, c'est un pari.",
    choix: [
      { t: "Un groupe d'inconnus qui promet de gros gains", bon: false, run: (s) => { if (Math.random() < 0.6) return [humeur(payer(s, 50000), -6), "Le responsable a disparu avec la caisse."]; return [humeur({ ...s, epargne: s.epargne + 30000 }, 3), "Tu as eu de la chance cette fois. Le risque était énorme."]; } },
      { t: "Mes collègues, avec des règles écrites", bon: true, run: (s) => [humeur({ ...s, epargne: s.epargne + 40000 }, 3), "Cotisation régulière, tour clair : un bon outil d'épargne collective."] },
      { t: "Je préfère un compte d'épargne", bon: true, run: (s) => [humeur({ ...s, epargne: s.epargne + 25000 }, 2), "Simple et sûr, avec un petit intérêt."] },
    ],
  },
  {
    icone: "🏛️", titre: "Occasion à la BRVM",
    texte: "Tu as 50 000 F à placer sur le long terme. Comment fais-tu ?",
    lecon: "Diversifie, investis petit à petit et seulement ce que tu comprends. Tout miser sur un seul titre est un pari.",
    choix: [
      { t: "Tout sur une seule action qu'on m'a conseillée", bon: false, run: (s) => { if (Math.random() < 0.5) return [humeur({ ...s, epargne: s.epargne + 30000 }, 5), "Gagné cette fois (une chance sur deux). Ça ne se répète pas."]; return [humeur(payer(s, 40000), -5), "L'action a chuté. Tout sur un seul titre est un pari."]; } },
      { t: "Plusieurs titres, en investissant progressivement", bon: true, run: (s) => [humeur(badge({ ...s, epargne: s.epargne + 10000 }, "diversif"), 3), "Gain modeste mais régulier. La diversification réduit le risque."] },
      { t: "Je laisse dormir l'argent sans rien faire", bon: false, run: (s) => [s, "Rien gagné, rien perdu. Mais l'argent qui dort perd de la valeur avec les prix."] },
    ],
  },
];

function allouerMois(s, epargneChoisie, libre) {
  const e = clamp(epargneChoisie, 0, libre);
  const envies = libre - e;
  const delta = arrondi(((envies - 50000) / 10000) * 2);
  return humeur({ ...s, epargne: s.epargne + e }, delta);
}
function remboursementMois(s) {
  const total = dettes(s);
  const paye = Math.min(total, REMB_MAX);
  return paye;
}
function libreDuMois(s) { return Math.max(0, REVENU - FIXES - remboursementMois(s)); }
function appliquerRemboursement(s) {
  let r = remboursementMois(s);
  const u = Math.min(s.detteU, r); r -= u;
  const c = Math.min(s.detteC, r);
  return { ...s, detteU: s.detteU - u, detteC: s.detteC - c };
}
function finDeMois(s) {
  const gainEp = arrondi(s.epargne * TAUX_EPARGNE);
  const intU = arrondi(s.detteU * TAUX_USURIER);
  const intC = arrondi(s.detteC * TAUX_CREDIT);
  let n = { ...s, epargne: s.epargne + gainEp, detteU: s.detteU + intU, detteC: s.detteC + intC, mois: s.mois + 1 };
  if (n.detteU > 0) n = humeur(n, -4);
  if (n.detteC > 0) n = humeur(n, -2);
  if (n.epargne >= 150000) n = humeur(n, 2);
  return [n, { gainEp, intU, intC }];
}
function patrimoine(s) { return s.epargne - dettes(s); }
function rang(s) {
  const p = patrimoine(s);
  if (p >= 550000 && s.bonheur >= 55) return { nom: "Maître de ton argent", couleur: C.green, texte: "Épargne solide, peu de dettes et une vie agréable. Tu as trouvé l'équilibre." };
  if (p >= 350000) return { nom: "Stratège", couleur: C.teal, texte: "De très bons réflexes. Quelques arnaques ou dettes évitées en plus et tu es au sommet." };
  if (p >= 100000) return { nom: "Gestionnaire", couleur: C.amber, texte: "Tu t'en sors, mais certaines décisions t'ont coûté cher. Regarde les leçons ci-dessous." };
  return { nom: "Débutant", couleur: C.orange, texte: "Pas de panique : c'est un jeu pour apprendre. Rejoue en gardant un fonds d'urgence et en évitant les dettes chères." };
}
function melanger(t) { const a = t.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function humeurIcone(b) { return b >= 75 ? "😄" : b >= 50 ? "🙂" : b >= 30 ? "😐" : "😟"; }

/* ---------- COMPOSANT ---------- */
const CSS = `
@keyframes pfPop{0%{opacity:0;transform:translateY(10px) scale(.94)}100%{opacity:1;transform:none}}
@keyframes pfShake{0%,100%{transform:none}20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(3px)}}
@keyframes pfFloat{0%{opacity:0;transform:translateY(8px)}15%{opacity:1}100%{opacity:1;transform:none}}
.pf-pop{animation:pfPop .35s ease both}
.pf-shake{animation:pfShake .4s ease}
.pf-chip{animation:pfFloat .5s ease both}
.pf-btn{transition:transform .08s ease,box-shadow .15s ease,border-color .15s ease}
.pf-btn:active:not(:disabled){transform:scale(.985)}
@media (prefers-reduced-motion:reduce){.pf-pop,.pf-shake,.pf-chip{animation:none}}
`;

function Chip({ label, valeur, bon }) {
  const couleur = bon ? C.green : C.red;
  return (
    <span className="pf-chip" style={{ display: "inline-flex", gap: 6, alignItems: "center", background: `${couleur}14`, border: `1px solid ${couleur}55`, color: couleur, fontWeight: 700, fontSize: "0.78rem", borderRadius: 99, padding: "5px 10px" }}>
      {label} {valeur}
    </span>
  );
}

export default function JeuFinance({ onOutils }) {
  const [ecran, setEcran] = useState("intro");        // intro | quiz | jeu | fin
  const [s, setS] = useState(etatInitial);
  const [phase, setPhase] = useState("paie");        // paie | event | resultat
  const [ordre, setOrdre] = useState([]);
  const [resultat, setResultat] = useState(null);
  const [bilan, setBilan] = useState(null);
  const [copie, setCopie] = useState(false);
  const haut = useRef(null);

  useEffect(() => { haut.current?.scrollIntoView({ block: "start" }); }, [ecran, phase, s.mois]);

  const demarrer = () => {
    setS(etatInitial()); setOrdre(melanger(EVENEMENTS).map(e => ({ ...e, choix: melanger(e.choix) })));
    setPhase("paie"); setResultat(null); setBilan(null); setCopie(false); setEcran("jeu");
  };

  const carte = { background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, padding: 16 };
  const bouton = { width: "100%", border: "none", borderRadius: 12, padding: "14px 16px", fontWeight: 700, fontSize: "0.95rem", cursor: "pointer", color: C.white, background: `linear-gradient(135deg,${C.teal},${C.tealLight})` };

  if (ecran === "quiz") {
    return (
      <div ref={haut}>
        <style>{CSS}</style>
        <button onClick={() => setEcran("intro")} style={{ background: "none", border: "none", color: C.teal, fontWeight: 700, cursor: "pointer", padding: "0 0 12px", fontSize: "0.85rem" }}>← Retour au jeu</button>
        <QuizFinance onOutils={onOutils} />
      </div>
    );
  }

  /* ---------- INTRO ---------- */
  if (ecran === "intro") {
    return (
      <div ref={haut} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <style>{CSS}</style>
        <div style={{ background: `linear-gradient(135deg,${C.navyDark},${C.navy})`, borderRadius: 18, padding: "26px 20px", color: C.white }}>
          <div style={{ color: C.tealLight, fontSize: "0.72rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700 }}>Jeu éducatif</div>
          <div style={{ fontWeight: 800, fontSize: "1.6rem", lineHeight: 1.15, marginTop: 8 }}>12 mois pour réussir</div>
          <div style={{ color: "rgba(255,255,255,0.82)", fontSize: "0.9rem", lineHeight: 1.55, marginTop: 10 }}>
            Tu gagnes 220 000 F par mois. Chaque mois, tu choisis combien épargner, puis la vie t'envoie un imprévu, une arnaque ou une occasion. À toi de décider.
          </div>
        </div>
        <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 10 }}>
          {[["💰", "Fais grandir ton épargne"], ["⚠️", "Évite les dettes chères"], ["😊", "Reste heureux : trop économiser a un coût aussi"], ["🏅", "Débloque 8 badges et un titre final"]].map(([ic, t]) => (
            <div key={t} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: "0.88rem" }}><span style={{ fontSize: "1.2rem" }}>{ic}</span><span>{t}</span></div>
          ))}
          <div style={{ fontSize: "0.78rem", color: C.textMuted, marginTop: 4 }}>Environ 5 minutes. Rien n'est enregistré : pas de compte, pas de données. Les montants sont fictifs.</div>
        </div>
        <button className="pf-btn" onClick={demarrer} style={bouton}>Commencer la partie</button>
        <button className="pf-btn" onClick={() => setEcran("quiz")} style={{ ...bouton, background: C.white, color: C.navy, border: `1px solid ${C.border}` }}>Quiz express (3 minutes)</button>
      </div>
    );
  }

  /* ---------- FIN ---------- */
  if (ecran === "fin") {
    const r = rang(s);
    const p = patrimoine(s);
    const lecons = s.hist.filter(h => !h.bon).slice(0, 4);
    const message = `J'ai fini "12 mois pour réussir" sur PolyFinance : ${r.nom}, patrimoine ${fmt(p)}. Et toi ? polyfinance.vercel.app`;
    const partager = async () => {
      try { if (navigator.share) { await navigator.share({ text: message }); return; } } catch { /* annulé */ }
      try { await navigator.clipboard.writeText(message); setCopie(true); } catch { window.prompt("Copie ce message :", message); }
    };
    return (
      <div ref={haut} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <style>{CSS}</style>
        <div className="pf-pop" style={{ ...carte, textAlign: "center", padding: "26px 18px" }}>
          <div style={{ fontSize: "2.6rem" }}>{humeurIcone(s.bonheur)}</div>
          <div style={{ color: C.textMuted, fontSize: "0.72rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700, marginTop: 6 }}>Après 12 mois</div>
          <div style={{ fontWeight: 800, fontSize: "1.9rem", color: p >= 0 ? r.couleur : C.red, marginTop: 6 }}>{fmt(p)}</div>
          <div style={{ color: C.textMuted, fontSize: "0.78rem" }}>patrimoine (épargne moins dettes)</div>
          <div style={{ fontWeight: 800, fontSize: "1.2rem", color: C.navy, marginTop: 12 }}>{r.nom}</div>
          <div style={{ color: C.textMuted, fontSize: "0.85rem", lineHeight: 1.5, marginTop: 6 }}>{r.texte}</div>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 12, fontSize: "0.78rem", color: C.text }}>
            <span>💰 {fmt(s.epargne)}</span><span>⚠️ {fmt(dettes(s))}</span><span>😊 {s.bonheur}/100</span>
          </div>
        </div>

        <div style={carte}>
          <div style={{ fontWeight: 800, color: C.navy, marginBottom: 10 }}>Tes badges ({s.badges.length}/{Object.keys(BADGES).length})</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {Object.entries(BADGES).map(([id, b]) => {
              const ok = s.badges.includes(id);
              return (
                <div key={id} style={{ border: `1px solid ${ok ? C.teal : C.border}`, background: ok ? "#ECFDFA" : C.bg, borderRadius: 12, padding: "10px 10px", opacity: ok ? 1 : 0.55 }}>
                  <div style={{ fontSize: "1.3rem" }}>{ok ? b.icone : "🔒"}</div>
                  <div style={{ fontWeight: 700, fontSize: "0.78rem", color: C.navy, marginTop: 2 }}>{b.nom}</div>
                  <div style={{ fontSize: "0.7rem", color: C.textMuted, lineHeight: 1.35 }}>{b.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        {lecons.length > 0 ? (
          <div style={carte}>
            <div style={{ fontWeight: 800, color: C.navy, marginBottom: 6 }}>Ce que tu peux améliorer</div>
            {lecons.map((h, k) => (
              <div key={k} style={{ padding: "10px 0", borderTop: k ? `1px solid ${C.border}` : "none" }}>
                <div style={{ color: C.teal, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>{h.icone} {h.titre}</div>
                <div style={{ color: C.text, fontSize: "0.85rem", lineHeight: 1.5, marginTop: 3 }}>{h.lecon}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ ...carte, fontSize: "0.9rem" }}>Sans-faute : tu as choisi la meilleure option à chaque événement. Bravo !</div>
        )}

        <button className="pf-btn" onClick={partager} style={bouton}>{copie ? "Message copié" : "Partager mon résultat"}</button>
        <button className="pf-btn" onClick={demarrer} style={{ ...bouton, background: C.white, color: C.navy, border: `1px solid ${C.border}` }}>Rejouer (les événements changent d'ordre)</button>
        {onOutils && <button className="pf-btn" onClick={onOutils} style={{ ...bouton, background: `linear-gradient(135deg,${C.orange},#f59e0b)` }}>Essayer les outils financiers</button>}
      </div>
    );
  }

  /* ---------- JEU ---------- */
  const ev = ordre[s.mois - 1];
  const libre = libreDuMois(s);
  const remb = remboursementMois(s);
  const options = [0, 25000, 50000, 75000].filter(v => v <= libre);
  if (libre > 0 && !options.includes(libre) && libre < 75000) options.push(libre);

  const choisirEpargne = (v) => {
    let n = appliquerRemboursement(s);
    n = allouerMois(n, v, libre);
    setS(n); setPhase("event");
  };

  const choisirChoix = (idx) => {
    const avant = s;
    const c = ev.choix[idx];
    const [apres, msg] = c.run(s);
    const nouveauxBadges = apres.badges.filter(b => !avant.badges.includes(b));
    const hist = [...apres.hist, { icone: ev.icone, titre: ev.titre, lecon: ev.lecon, bon: c.bon }];
    setResultat({
      idx, msg, bon: c.bon, badges: nouveauxBadges,
      dEp: apres.epargne - avant.epargne, dDet: dettes(apres) - dettes(avant), dBon: apres.bonheur - avant.bonheur,
    });
    setS({ ...apres, hist });
    setPhase("resultat");
  };

  const moisSuivant = () => {
    const [n, b] = finDeMois(s);
    setBilan(b);
    if (n.mois > NB_MOIS) { setS(n); setEcran("fin"); return; }
    setS(n); setPhase("paie"); setResultat(null);
  };

  const barre = (valeur, couleur) => (
    <div style={{ height: 8, background: "#E3ECF1", borderRadius: 99, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${clamp(valeur, 0, 100)}%`, background: couleur, borderRadius: 99, transition: "width .5s ease" }} />
    </div>
  );

  return (
    <div ref={haut} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <style>{CSS}</style>

      {/* TABLEAU DE BORD DU JOUEUR */}
      <div style={{ ...carte, padding: 14, position: "sticky", top: 0, zIndex: 5 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ fontWeight: 800, color: C.navy, fontSize: "0.95rem" }}>Mois {Math.min(s.mois, NB_MOIS)} sur {NB_MOIS}</div>
          <div style={{ fontSize: "1.5rem" }} aria-label="humeur">{humeurIcone(s.bonheur)}</div>
        </div>
        <div style={{ display: "flex", gap: 3, marginBottom: 10 }}>
          {Array.from({ length: NB_MOIS }, (_, k) => <div key={k} style={{ flex: 1, height: 5, borderRadius: 3, background: k < s.mois - 1 ? C.teal : k === s.mois - 1 ? C.orange : "#E3ECF1" }} />)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          <div><div style={{ fontSize: "0.66rem", color: C.textMuted, fontWeight: 700 }}>💰 ÉPARGNE</div><div style={{ fontWeight: 800, fontSize: "0.82rem", color: C.navy }}>{fmt(s.epargne)}</div></div>
          <div><div style={{ fontSize: "0.66rem", color: C.textMuted, fontWeight: 700 }}>⚠️ DETTES</div><div style={{ fontWeight: 800, fontSize: "0.82rem", color: dettes(s) > 0 ? C.red : C.navy }}>{fmt(dettes(s))}</div></div>
          <div><div style={{ fontSize: "0.66rem", color: C.textMuted, fontWeight: 700 }}>😊 BONHEUR</div>{barre(s.bonheur, s.bonheur >= 50 ? C.green : s.bonheur >= 30 ? C.amber : C.red)}</div>
        </div>
      </div>

      {/* PHASE 1 : LA PAIE */}
      {phase === "paie" && (
        <div className="pf-pop" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {bilan && (bilan.gainEp > 0 || bilan.intU > 0 || bilan.intC > 0) && (
            <div style={{ ...carte, padding: 12, fontSize: "0.8rem", color: C.textMuted, lineHeight: 1.6 }}>
              <b style={{ color: C.navy }}>Fin du mois précédent :</b>
              {bilan.gainEp > 0 && <span> intérêts d'épargne <b style={{ color: C.green }}>+{fmt(bilan.gainEp)}</b>.</span>}
              {(bilan.intU > 0 || bilan.intC > 0) && <span> intérêts de dette <b style={{ color: C.red }}>+{fmt(bilan.intU + bilan.intC)}</b>.</span>}
            </div>
          )}
          <div style={carte}>
            <div style={{ color: C.teal, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>Jour de paie</div>
            <div style={{ display: "grid", gap: 6, marginTop: 10, fontSize: "0.88rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Salaire</span><b style={{ color: C.green }}>+{fmt(REVENU)}</b></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Loyer, nourriture, transport</span><b style={{ color: C.red }}>-{fmt(FIXES)}</b></div>
              {remb > 0 && <div style={{ display: "flex", justifyContent: "space-between" }}><span>Remboursement de dette</span><b style={{ color: C.red }}>-{fmt(remb)}</b></div>}
              <div style={{ display: "flex", justifyContent: "space-between", borderTop: `1px solid ${C.border}`, paddingTop: 8 }}><span style={{ fontWeight: 700 }}>Il te reste</span><b style={{ color: C.navy }}>{fmt(libre)}</b></div>
            </div>
          </div>
          <div style={{ fontWeight: 800, color: C.navy, fontSize: "0.98rem" }}>Combien mets-tu de côté ? Le reste, c'est pour tes envies.</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {options.map(v => (
              <button key={v} className="pf-btn" onClick={() => choisirEpargne(v)}
                style={{ background: C.white, border: `2px solid ${C.border}`, borderRadius: 14, padding: "14px 10px", cursor: "pointer", textAlign: "center" }}>
                <div style={{ fontWeight: 800, color: C.navy, fontSize: "1rem" }}>{fmt(v)}</div>
                <div style={{ color: C.textMuted, fontSize: "0.72rem", marginTop: 2 }}>épargnés · {fmt(libre - v)} pour les envies</div>
              </button>
            ))}
            {options.length === 0 && <div style={{ ...carte, gridColumn: "1 / -1", fontSize: "0.85rem" }}>Tout ton argent part dans les charges et les dettes ce mois-ci.<button className="pf-btn" onClick={() => choisirEpargne(0)} style={{ ...bouton, marginTop: 10 }}>Continuer</button></div>}
          </div>
        </div>
      )}

      {/* PHASE 2 : L'ÉVÉNEMENT */}
      {phase === "event" && ev && (
        <div className="pf-pop" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ ...carte, background: `linear-gradient(135deg,${C.navyDark},${C.navy})`, borderColor: "transparent", color: C.white }}>
            <div style={{ fontSize: "2.2rem" }}>{ev.icone}</div>
            <div style={{ color: C.tealLight, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", marginTop: 6 }}>Événement du mois</div>
            <div style={{ fontWeight: 800, fontSize: "1.15rem", marginTop: 4 }}>{ev.titre}</div>
            <div style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.9rem", lineHeight: 1.5, marginTop: 6 }}>{ev.texte}</div>
          </div>
          {ev.choix.map((c, idx) => (
            <button key={idx} className="pf-btn" onClick={() => choisirChoix(idx)}
              style={{ textAlign: "left", background: C.white, border: `2px solid ${C.border}`, borderRadius: 14, padding: "14px", color: C.text, fontSize: "0.9rem", lineHeight: 1.4, cursor: "pointer", fontWeight: 600 }}>
              {c.t}
            </button>
          ))}
        </div>
      )}

      {/* PHASE 3 : LE RÉSULTAT */}
      {phase === "resultat" && resultat && ev && (
        <div className={resultat.bon ? "pf-pop" : "pf-shake"} style={{ display: "flex", flexDirection: "column", gap: 12 }} aria-live="polite">
          <div style={{ ...carte, borderColor: resultat.bon ? C.green : C.red, borderWidth: 2 }}>
            <div style={{ fontWeight: 800, color: resultat.bon ? C.green : C.red, fontSize: "1rem" }}>{resultat.bon ? "Bonne décision" : "Décision coûteuse"}</div>
            <div style={{ color: C.text, fontSize: "0.9rem", lineHeight: 1.5, marginTop: 6 }}>{resultat.msg}</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
              {resultat.dEp !== 0 && <Chip label="💰" valeur={(resultat.dEp > 0 ? "+" : "") + fmt(resultat.dEp)} bon={resultat.dEp > 0} />}
              {resultat.dDet !== 0 && <Chip label="⚠️" valeur={(resultat.dDet > 0 ? "+" : "") + fmt(resultat.dDet)} bon={resultat.dDet < 0} />}
              {resultat.dBon !== 0 && <Chip label="😊" valeur={(resultat.dBon > 0 ? "+" : "") + resultat.dBon} bon={resultat.dBon > 0} />}
            </div>
            {resultat.badges.map(id => (
              <div key={id} className="pf-chip" style={{ marginTop: 10, background: "#ECFDFA", border: `1px solid ${C.teal}`, borderRadius: 12, padding: "8px 12px", fontSize: "0.82rem", color: C.navy, fontWeight: 700 }}>
                {BADGES[id].icone} Badge débloqué : {BADGES[id].nom}
              </div>
            ))}
            {!resultat.bon && (
              <div style={{ color: C.textMuted, fontSize: "0.82rem", lineHeight: 1.5, marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.border}` }}>
                <b style={{ color: C.navy }}>À retenir : </b>{ev.lecon}
              </div>
            )}
          </div>
          <button className="pf-btn" onClick={moisSuivant} style={bouton}>{s.mois >= NB_MOIS ? "Voir mon résultat" : "Mois suivant"}</button>
        </div>
      )}
    </div>
  );
}
