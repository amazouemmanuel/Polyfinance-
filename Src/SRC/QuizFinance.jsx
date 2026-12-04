import { useState, useRef, useEffect } from "react";

// ============================================================
// DÉFI FINANCE — jeu éducatif PolyFinance
// Aucune donnée n'est enregistrée : tout vit en mémoire le temps de la partie
// (pas de base de données, pas de stockage sur l'appareil).
// ============================================================

const C = {
  navy: "#1B4D6E", navyDark: "#0F2E42", teal: "#2AABAA", tealLight: "#3ECFCE", orange: "#F47B2A",
  bg: "#F5F8FA", white: "#FFFFFF", text: "#1a2a35", textMuted: "#6B8FA8", border: "rgba(27,77,110,0.12)",
  green: "#10b981", red: "#ef4444", amber: "#f59e0b",
};

// Chaque situation : 3 choix, de 0 à 10 points. L'ordre des choix est mélangé à chaque partie.
const SITUATIONS = [
  {
    theme: "Budget",
    texte: "Tu reçois ton salaire de 200 000 F. Que fais-tu en premier ?",
    choix: [
      { t: "Je dépense selon mes besoins et j'épargne ce qui reste", p: 3, r: "Il ne reste presque jamais rien à la fin du mois." },
      { t: "Je mets une part de côté dès le jour de la paie, puis je dépense le reste", p: 10, r: "Tu te paies en premier : c'est la base d'une épargne qui dure." },
      { t: "Je laisse tout sur mon compte mobile money, au cas où", p: 2, r: "Tout garder à portée de main pousse à dépenser sans compter." },
    ],
    lecon: "Épargne en premier, dès la réception du revenu, et dépense ensuite ce qui reste. Même une petite part fixe compte.",
  },
  {
    theme: "Imprévus",
    texte: "Ton réfrigérateur tombe en panne : 80 000 F de réparation. Tu n'avais rien prévu.",
    choix: [
      { t: "J'emprunte à un prêteur qui demande un gros intérêt", p: 0, r: "Une petite panne peut devenir une grosse dette." },
      { t: "J'utilise mon épargne de précaution", p: 10, r: "C'est exactement le rôle d'un fonds d'urgence." },
      { t: "Je reporte la réparation et je vis sans", p: 4, r: "Tu évites la dette, mais la nourriture perdue coûte aussi." },
    ],
    lecon: "Garde un fonds d'urgence : l'équivalent de 3 à 6 mois de dépenses, sur un compte facile d'accès mais séparé du compte courant.",
  },
  {
    theme: "Arnaques",
    texte: "Un ami te propose un placement qui « double ton argent en deux semaines ». Il a déjà été payé, dit-il.",
    choix: [
      { t: "J'investis une petite somme pour tester", p: 2, r: "Les premiers paiements servent justement à attirer de nouveaux clients." },
      { t: "Je refuse et je vérifie si l'entreprise est reconnue par les autorités de la zone", p: 10, r: "Un rendement garanti très élevé est le premier signal d'alerte." },
      { t: "J'investis beaucoup pour gagner plus", p: 0, r: "C'est le schéma classique d'une pyramide : les derniers entrés perdent tout." },
    ],
    lecon: "Un rendement énorme et garanti, c'est presque toujours une arnaque (système de Ponzi). Vérifie l'agrément auprès des autorités (BCEAO, AMF-UMOA) avant de placer un franc.",
  },
  {
    theme: "Crédit",
    texte: "Deux offres de prêt de 500 000 F. L'une a une mensualité plus basse mais dure plus longtemps. L'autre coûte plus cher chaque mois mais finit plus tôt.",
    choix: [
      { t: "Je prends la mensualité la plus basse", p: 3, r: "Elle paraît légère, mais tu paies des intérêts bien plus longtemps." },
      { t: "Je compare le coût total : intérêts, frais et durée", p: 10, r: "C'est le coût total qui compte, pas la mensualité." },
      { t: "Je prends celle qui est accordée le plus vite", p: 1, r: "La rapidité ne dit rien sur le prix du crédit." },
    ],
    lecon: "Compare toujours le coût total du crédit (intérêts + frais + assurance), jamais seulement la mensualité.",
  },
  {
    theme: "Commerce",
    texte: "Tu tiens une boutique. Ton loyer personnel arrive et la caisse du commerce est pleine.",
    choix: [
      { t: "Je prends dans la caisse sans rien noter", p: 0, r: "Tu ne sauras plus si ton commerce gagne vraiment de l'argent." },
      { t: "Je prends dans la caisse et je le note en fin de journée", p: 4, r: "Mieux, mais tu restes sans règle claire." },
      { t: "Je me verse un salaire fixe et je sépare l'argent du commerce et le mien", p: 10, r: "Tu peux enfin mesurer le vrai bénéfice de ton activité." },
    ],
    lecon: "Sépare l'argent de ton activité et ton argent personnel. Verse-toi un salaire fixe : c'est la seule façon de connaître ton vrai bénéfice.",
  },
  {
    theme: "Épargne",
    texte: "Tu peux mettre 20 000 F de côté chaque mois. Que fais-tu ?",
    choix: [
      { t: "J'attends d'avoir un meilleur salaire pour commencer", p: 2, r: "Chaque mois d'attente est un mois d'épargne perdu." },
      { t: "Je garde l'argent en espèces à la maison", p: 3, r: "Il est exposé au vol, à la tentation et à la hausse des prix." },
      { t: "Je commence maintenant, même petit, avec un virement automatique", p: 10, r: "La régularité et le temps font plus que le montant." },
    ],
    lecon: "Le temps compte plus que le montant : épargner peu mais régulièrement, et laisser les intérêts travailler, bat l'épargne irrégulière.",
  },
  {
    theme: "Sécurité",
    texte: "Quelqu'un t'appelle : « Je suis du service client de ton opérateur. Ton compte va être bloqué, donne-moi ton code secret. »",
    choix: [
      { t: "Je donne mon code pour éviter le blocage", p: 0, r: "Ton argent peut être vidé en quelques minutes." },
      { t: "Je raccroche et je contacte moi-même le service client officiel", p: 10, r: "Aucun service sérieux ne te demande ton code secret." },
      { t: "Je donne seulement les premiers chiffres", p: 1, r: "Même une partie du code aide les fraudeurs." },
    ],
    lecon: "Ne donne jamais ton code secret, par appel, message ou WhatsApp. Un vrai service client ne te le demande jamais.",
  },
  {
    theme: "Dettes",
    texte: "Un téléphone dernier cri coûte 400 000 F. Un magasin te le propose à crédit, avec des mensualités « faciles ».",
    choix: [
      { t: "Je le prends : les mensualités sont petites", p: 2, r: "Tu paies plus cher au final, pour un bien qui perd de la valeur." },
      { t: "Je choisis un modèle moins cher et j'épargne pour le payer comptant", p: 10, r: "Tu évites les intérêts et tu gardes ton budget sain." },
      { t: "J'emprunte à un proche, sans en parler à ma famille", p: 4, r: "Moins coûteux, mais une dette cachée finit souvent mal." },
    ],
    lecon: "Un bien qui perd de la valeur ne se finance pas à crédit. Mieux vaut épargner pour l'acheter, ou en choisir un moins cher.",
  },
  {
    theme: "Placement",
    texte: "Tu as 100 000 F à placer pour plusieurs années. Un inconnu sur les réseaux te conseille une seule action « sûre ».",
    choix: [
      { t: "Je mets tout dessus", p: 1, r: "Tout miser sur un seul titre, sur un conseil inconnu, est très risqué." },
      { t: "J'investis petit à petit, sur plusieurs titres, après avoir compris ce que j'achète", p: 10, r: "Diversifier réduit le risque de tout perdre d'un coup." },
      { t: "J'attends le moment parfait pour entrer", p: 4, r: "Personne ne devine le bon moment : attendre trop coûte aussi." },
    ],
    lecon: "Diversifie, investis progressivement et ne suis pas un conseil dont tu ne comprends pas la raison. La BRVM s'aborde avec méthode.",
  },
  {
    theme: "Budget",
    texte: "Tu veux organiser ton budget mensuel. Quelle répartition est la plus saine pour un début ?",
    choix: [
      { t: "50 % besoins, 30 % envies, 20 % épargne et dettes", p: 10, r: "Une règle simple, facile à adapter à ta situation." },
      { t: "90 % dépenses, 10 % s'il reste quelque chose", p: 3, r: "L'épargne devient un reste, donc elle n'existe pas." },
      { t: "Pas de budget : je regarde mon solde au fil du mois", p: 1, r: "Sans plan, l'argent disparaît sans qu'on sache où." },
    ],
    lecon: "La règle 50/30/20 est un bon départ : 50 % pour les besoins, 30 % pour les envies, 20 % pour l'épargne et le remboursement des dettes.",
  },
];

function melanger(tab) {
  const a = tab.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function preparerPartie() {
  return melanger(SITUATIONS).map(s => ({ ...s, choix: melanger(s.choix) }));
}

function niveau(score) {
  if (score >= 90) return { nom: "Maître de ton argent", couleur: C.green, texte: "Tu prends presque toujours la bonne décision. Garde cette discipline et partage-la autour de toi." };
  if (score >= 70) return { nom: "Stratège", couleur: C.teal, texte: "Tes réflexes sont solides. Quelques réglages et tu seras difficile à piéger." };
  if (score >= 40) return { nom: "Gestionnaire", couleur: C.amber, texte: "Tu as de bonnes bases, mais certaines décisions te coûtent encore de l'argent." };
  return { nom: "Débutant", couleur: C.orange, texte: "Pas de souci : l'éducation financière s'apprend. Les conseils ci-dessous sont un bon point de départ." };
}

export default function QuizFinance({ onOutils }) {
  const [ecran, setEcran] = useState("intro");
  const [partie, setPartie] = useState([]);
  const [i, setI] = useState(0);
  const [choisi, setChoisi] = useState(null);
  const [points, setPoints] = useState([]);
  const [copie, setCopie] = useState(false);
  const haut = useRef(null);

  useEffect(() => { haut.current?.scrollIntoView({ block: "start" }); }, [ecran, i]);

  const demarrer = () => { setPartie(preparerPartie()); setI(0); setChoisi(null); setPoints([]); setCopie(false); setEcran("jeu"); };

  const repondre = (idx) => {
    if (choisi !== null) return;
    setChoisi(idx);
    setPoints(p => [...p, partie[i].choix[idx].p]);
  };

  const suivant = () => {
    if (i + 1 >= partie.length) { setEcran("fin"); return; }
    setI(i + 1); setChoisi(null);
  };

  const score = points.reduce((s, x) => s + x, 0);

  const partager = async () => {
    const n = niveau(score);
    const message = `J'ai obtenu ${score}/100 au Défi Finance PolyFinance : ${n.nom} ! Et toi, tu fais mieux ? polyfinance.vercel.app`;
    try {
      if (navigator.share) { await navigator.share({ text: message }); return; }
    } catch { /* partage annulé */ }
    try { await navigator.clipboard.writeText(message); setCopie(true); } catch { window.prompt("Copie ce message :", message); }
  };

  const carte = { background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, padding: 18 };
  const bouton = { width: "100%", border: "none", borderRadius: 12, padding: "14px 16px", fontWeight: 700, fontSize: "0.95rem", cursor: "pointer", color: C.white, background: `linear-gradient(135deg,${C.teal},${C.tealLight})` };

  /* ---------- INTRO ---------- */
  if (ecran === "intro") {
    return (
      <div ref={haut} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ background: `linear-gradient(135deg,${C.navyDark},${C.navy})`, borderRadius: 18, padding: "26px 20px", color: C.white }}>
          <div style={{ color: C.tealLight, fontSize: "0.72rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700 }}>Jeu éducatif</div>
          <div style={{ fontWeight: 800, fontSize: "1.55rem", lineHeight: 1.15, marginTop: 8 }}>Défi Finance</div>
          <div style={{ color: "rgba(255,255,255,0.8)", fontSize: "0.9rem", lineHeight: 1.5, marginTop: 10 }}>
            10 situations de la vie quotidienne : salaire, crédit, arnaques, commerce, épargne. Tu choisis, on t'explique pourquoi. Score sur 100.
          </div>
        </div>
        <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 10 }}>
          {[["⏱", "3 minutes environ"], ["🔒", "Rien n'est enregistré : pas de compte, pas de données"], ["🎯", "Chaque réponse est expliquée"]].map(([ic, t]) => (
            <div key={t} style={{ display: "flex", gap: 10, alignItems: "center", color: C.text, fontSize: "0.88rem" }}><span>{ic}</span><span>{t}</span></div>
          ))}
        </div>
        <button onClick={demarrer} style={bouton}>Commencer le défi</button>
      </div>
    );
  }

  /* ---------- FIN ---------- */
  if (ecran === "fin") {
    const n = niveau(score);
    const faibles = partie.map((s, k) => ({ s, p: points[k] })).filter(x => x.p < 10).sort((a, b) => a.p - b.p).slice(0, 4);
    return (
      <div ref={haut} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ ...carte, textAlign: "center", padding: "26px 18px" }}>
          <div style={{ color: C.textMuted, fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 700 }}>Ton résultat</div>
          <div style={{ fontWeight: 800, fontSize: "3.2rem", color: n.couleur, lineHeight: 1, marginTop: 8 }}>{score}<span style={{ fontSize: "1.2rem", color: C.textMuted }}>/100</span></div>
          <div style={{ fontWeight: 800, fontSize: "1.2rem", color: C.navy, marginTop: 10 }}>{n.nom}</div>
          <div style={{ color: C.textMuted, fontSize: "0.85rem", lineHeight: 1.5, marginTop: 6 }}>{n.texte}</div>
        </div>

        {faibles.length > 0 ? (
          <div style={carte}>
            <div style={{ fontWeight: 800, color: C.navy, marginBottom: 10 }}>À retenir</div>
            {faibles.map(({ s }, k) => (
              <div key={k} style={{ padding: "10px 0", borderTop: k ? `1px solid ${C.border}` : "none" }}>
                <div style={{ color: C.teal, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>{s.theme}</div>
                <div style={{ color: C.text, fontSize: "0.86rem", lineHeight: 1.5, marginTop: 3 }}>{s.lecon}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ ...carte, color: C.text, fontSize: "0.9rem" }}>Sans-faute : tu as choisi la meilleure option à chaque situation. Bravo !</div>
        )}

        <button onClick={partager} style={bouton}>{copie ? "Message copié" : "Partager mon score"}</button>
        <button onClick={demarrer} style={{ ...bouton, background: C.white, color: C.navy, border: `1px solid ${C.border}` }}>Rejouer</button>
        {onOutils && <button onClick={onOutils} style={{ ...bouton, background: `linear-gradient(135deg,${C.orange},#f59e0b)` }}>Essayer les outils financiers</button>}
      </div>
    );
  }

  /* ---------- JEU ---------- */
  const s = partie[i];
  const dernier = i + 1 >= partie.length;
  return (
    <div ref={haut} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", color: C.textMuted, fontWeight: 600, marginBottom: 6 }}>
          <span>Situation {i + 1} sur {partie.length}</span>
          <span>Score : {score}</span>
        </div>
        <div style={{ height: 8, background: "#E3ECF1", borderRadius: 99, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${((i + (choisi !== null ? 1 : 0)) / partie.length) * 100}%`, background: `linear-gradient(90deg,${C.teal},${C.tealLight})`, borderRadius: 99, transition: "width .4s ease" }} />
        </div>
      </div>

      <div style={carte}>
        <div style={{ color: C.teal, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>{s.theme}</div>
        <div style={{ color: C.navy, fontWeight: 700, fontSize: "1.02rem", lineHeight: 1.45, marginTop: 6 }}>{s.texte}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }} role="group" aria-label="Choix possibles">
        {s.choix.map((c, idx) => {
          const estChoisi = choisi === idx;
          const meilleur = c.p === 10;
          let fond = C.white, bord = C.border, couleur = C.text;
          if (choisi !== null) {
            if (meilleur) { fond = "#ECFDF5"; bord = C.green; }
            else if (estChoisi) { fond = "#FEF2F2"; bord = C.red; }
            else { couleur = C.textMuted; }
          }
          return (
            <button key={idx} onClick={() => repondre(idx)} disabled={choisi !== null}
              style={{ textAlign: "left", background: fond, border: `2px solid ${bord}`, borderRadius: 14, padding: "14px 14px", color: couleur, fontSize: "0.9rem", lineHeight: 1.4, cursor: choisi === null ? "pointer" : "default", fontWeight: estChoisi ? 700 : 500 }}>
              {c.t}
            </button>
          );
        })}
      </div>

      <div aria-live="polite">
        {choisi !== null && (
          <div style={{ ...carte, borderColor: s.choix[choisi].p >= 7 ? C.green : s.choix[choisi].p >= 4 ? C.amber : C.red }}>
            <div style={{ fontWeight: 800, color: s.choix[choisi].p >= 7 ? C.green : s.choix[choisi].p >= 4 ? "#b45309" : C.red, fontSize: "0.95rem" }}>
              {s.choix[choisi].p === 10 ? "Excellent choix" : s.choix[choisi].p >= 4 ? "Pas mal, mais on peut mieux" : "Attention"} · +{s.choix[choisi].p} point{s.choix[choisi].p > 1 ? "s" : ""}
            </div>
            <div style={{ color: C.text, fontSize: "0.86rem", lineHeight: 1.5, marginTop: 6 }}>{s.choix[choisi].r}</div>
            <div style={{ color: C.textMuted, fontSize: "0.82rem", lineHeight: 1.5, marginTop: 8, paddingTop: 8, borderTop: `1px solid ${C.border}` }}>
              <b style={{ color: C.navy }}>À retenir : </b>{s.lecon}
            </div>
          </div>
        )}
      </div>

      {choisi !== null && <button onClick={suivant} style={bouton}>{dernier ? "Voir mon résultat" : "Situation suivante"}</button>}
    </div>
  );
}
