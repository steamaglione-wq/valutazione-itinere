import { useState, useEffect } from "react";

// ─── DATI ─────────────────────────────────────────────────────────────────
const LIVELLI = [
  { id: "inizio",     label: "Inizio",     colore: "#e74c3c", descr: "Difficoltà significative" },
  { id: "base",       label: "Base",       colore: "#e67e22", descr: "Raggiunge parzialmente" },
  { id: "intermedio", label: "Intermedio", colore: "#f1c40f", descr: "Con qualche incertezza" },
  { id: "avanzato",   label: "Avanzato",   colore: "#2ecc71", descr: "Con sicurezza e autonomia" },
];
const VOTO_RANGE = { inizio:[4,5], base:[6], intermedio:[7,8], avanzato:[9,10] };

const MODALITA_LISTA = [
  { id:"racconto",            label:"Racconto con proporzioni",    icona:"📖", colore:"#e8a838", descrizione:"Scrive un testo narrativo in cui numeri si mettono in proporzione", intelligenze:[{label:"Linguistica",icona:"📖",colore:"#e8a838"},{label:"Logico-matematica",icona:"🔢",colore:"#3a7bd5"}] },
  { id:"problemi_reali",      label:"Problemi di vita reale",      icona:"🛒", colore:"#2dab7f", descrizione:"Risolve problemi concreti (ricette, prezzi, mappe…)",              intelligenze:[{label:"Logico-matematica",icona:"🔢",colore:"#3a7bd5"},{label:"Naturalistica",icona:"🌿",colore:"#2dab7f"},{label:"Corporeo-cinestesica",icona:"🤸",colore:"#e74c3c"}] },
  { id:"schema_visivo",       label:"Schema visivo",               icona:"🎨", colore:"#8e44ad", descrizione:"Disegna uno schema che rappresenta la proporzione",                intelligenze:[{label:"Visivo-spaziale",icona:"🎨",colore:"#8e44ad"},{label:"Logico-matematica",icona:"🔢",colore:"#3a7bd5"}] },
  { id:"verifica_spiegazione",label:"Verifica con spiegazione",    icona:"🔍", colore:"#3a7bd5", descrizione:"Verifica proporzioni e spiega il procedimento",                    intelligenze:[{label:"Intrapersonale",icona:"🪞",colore:"#d35400"},{label:"Linguistica",icona:"📖",colore:"#e8a838"},{label:"Logico-matematica",icona:"🔢",colore:"#3a7bd5"}] },
  { id:"lavoro_coppia",       label:"Lavoro in coppia / gruppo",   icona:"🤝", colore:"#16a085", descrizione:"Collabora con un compagno per costruire e verificare",             intelligenze:[{label:"Interpersonale",icona:"🤝",colore:"#16a085"},{label:"Linguistica",icona:"📖",colore:"#e8a838"}] },
  { id:"creativa",            label:"Modalità creativa / personale",icona:"✨",colore:"#f39c12", descrizione:"Inventa un modo originale per rappresentare le proporzioni",        intelligenze:[{label:"Visivo-spaziale",icona:"🎨",colore:"#8e44ad"},{label:"Musicale",icona:"🎵",colore:"#f39c12"},{label:"Corporeo-cinestesica",icona:"🤸",colore:"#e74c3c"},{label:"Intrapersonale",icona:"🪞",colore:"#d35400"}] },
];

const DIMENSIONI = [
  { id:"scelta_modalita",   label:"Scelta modalità",      icona:"✦", colore:"#e8a838", descrizione:"Sceglie autonomamente come rappresentare il concetto" },
  { id:"correttezza",       label:"Correttezza",           icona:"◈", colore:"#3a7bd5", descrizione:"Usa correttamente il concetto e le proprietà fondamentali" },
  { id:"procedimento",      label:"Procedimento",          icona:"◎", colore:"#2dab7f", descrizione:"Spiega il ragionamento (Castelnuovo: capire prima di calcolare)" },
  { id:"connessione_reale", label:"Connessione reale",     icona:"◉", colore:"#c0392b", descrizione:"Collega il concetto a situazioni concrete (Senza Zaino)" },
  { id:"creativita",        label:"Creatività",            icona:"✧", colore:"#8e44ad", descrizione:"Rappresentazioni originali o contesti inaspettati" },
  { id:"autonomia",         label:"Autonomia",             icona:"◆", colore:"#16a085", descrizione:"Lavora in modo indipendente, cura dei materiali" },
  { id:"collaborazione",    label:"Collaborazione",        icona:"◐", colore:"#d35400", descrizione:"Partecipa, ascolta, contribuisce equamente" },
];

// ─── HELPER ───────────────────────────────────────────────────────────────
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

function livelloToVoto(livelloId, fine) {
  const r = VOTO_RANGE[livelloId]; if (!r) return null;
  if (r.length === 1) return r[0];
  return fine === "alto" ? r[r.length-1] : r[0];
}
function calcMedia(valObj) {
  const voti = Object.values(valObj||{}).filter(v=>v?.livello).map(v=>livelloToVoto(v.livello,v.fine)).filter(x=>x!==null);
  if (!voti.length) return null;
  return (voti.reduce((a,b)=>a+b,0)/voti.length).toFixed(1);
}
function coloreVoto(v) {
  if (!v) return "#444"; const n=parseFloat(v);
  if(n>=9)return"#1abc9c";if(n>=8)return"#2ecc71";if(n>=7)return"#f1c40f";if(n>=6)return"#f39c12";if(n>=5)return"#e67e22";return"#e74c3c";
}
function creaMateria(nome) { return {id:uid(),nome,descrizione:"",valutazioni:{},note:{},modalita:{}}; }
function creaClasse(nome)  { return {id:uid(),nome,studenti:[],materie:[creaMateria("Matematica")]}; }

const STORAGE_KEY = "valutazione_itinere_v5";
function caricaDati() {
  try { const d=localStorage.getItem(STORAGE_KEY); return d?JSON.parse(d):null; } catch{ return null; }
}
function salvaDati(classi, classeId, materiaId) {
  try { localStorage.setItem(STORAGE_KEY,JSON.stringify({classi,classeId,materiaId,savedAt:new Date().toISOString()})); } catch{}
}

// ─── EXPORT CSV ───────────────────────────────────────────────────────────
function buildRiga(s,classe,mat) {
  const v=mat.valutazioni[s]||{};
  const mod=MODALITA_LISTA.find(m=>m.id===mat.modalita[s]);
  const dimCols=DIMENSIONI.map(d=>{const val=v[d.id];if(!val?.livello)return"";const lv=LIVELLI.find(l=>l.id===val.livello);return`${lv?.label}(${livelloToVoto(val.livello,val.fine)})`;}).join(";");
  return [s,classe.nome,mat.nome,mod?.label||"",mod?.intelligenze.map(i=>i.label).join(", ")||"",dimCols,calcMedia(v)||"",(mat.note[s]||"").replace(/[;\n]/g," ")].join(";");
}
function scaricaCSV(csv,nome) {
  const b=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
  const u=URL.createObjectURL(b);const a=document.createElement("a");a.href=u;a.download=nome;a.click();URL.revokeObjectURL(u);
}
const csvH=()=>["Studente","Classe","Materia","Modalità","Intelligenze attivate",...DIMENSIONI.map(d=>d.label),"Media /10","Note"].join(";");
const esportaCSV=(c,mId)=>{const m=c.materie.find(x=>x.id===mId);if(!m)return;scaricaCSV([csvH(),...c.studenti.map(s=>buildRiga(s,c,m))].join("\n"),`${c.nome}_${m.nome}.csv`);};
const esportaCSVClasse=c=>scaricaCSV([csvH(),...c.materie.flatMap(m=>c.studenti.map(s=>buildRiga(s,c,m)))].join("\n"),`${c.nome}.csv`);
const esportaCSVTutte=cs=>scaricaCSV([csvH(),...cs.flatMap(c=>c.materie.flatMap(m=>c.studenti.map(s=>buildRiga(s,c,m))))].join("\n"),"tutte_classi.csv");

// ═════════════════════════════════════════════════════════════════════════
export default function App() {
  const init = caricaDati();
  const [classi, setClassi] = useState(init?.classi || [
    (()=>{const c=creaClasse("3A");c.studenti=["Alice R.","Beatrice M.","Carlo F.","Davide L.","Elena S."];return c;})(),
    (()=>{const c=creaClasse("3B");c.studenti=["Fabio T.","Giada N.","Hamid K.","Irene V.","Luca P."];return c;})(),
  ]);
  const [classeId,  setClasseId]  = useState(init?.classeId  || null);
  const [materiaId, setMateriaId] = useState(init?.materiaId || null);
  const [view,      setView]      = useState("griglia");
  const [studenteSel, setStudenteSel] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showAddClasse, setShowAddClasse] = useState(false);
  const [inputClasse, setInputClasse] = useState("");
  const [ultimoSalvataggio, setUltimoSalvataggio] = useState(init?.savedAt||null);

  // ID effettivi (fallback al primo disponibile)
  const classeIdEff  = classi.find(c=>c.id===classeId)  ? classeId  : classi[0]?.id;
  const classe  = classi.find(c=>c.id===classeIdEff)  || classi[0];
  const materiaIdEff = classe?.materie.find(m=>m.id===materiaId) ? materiaId : classe?.materie[0]?.id;
  const materia = classe?.materie.find(m=>m.id===materiaIdEff) || classe?.materie[0];

  // Autosave ogni volta che i dati cambiano
  useEffect(() => {
    if (!classe || !materia) return;
    salvaDati(classi, classeIdEff, materiaIdEff);
    setUltimoSalvataggio(new Date().toISOString());
  }, [classi]);

  const updClassi  = fn => setClassi(fn);
  const updClasse  = fn => updClassi(prev=>prev.map(c=>c.id===classe.id?fn(c):c));
  const updMateria = fn => updClasse(c=>({...c,materie:c.materie.map(m=>m.id===materia.id?fn(m):m)}));

  // Classi
  const aggiungiClasse=()=>{const n=inputClasse.trim();if(!n)return;const nc=creaClasse(n);updClassi(p=>[...p,nc]);setClasseId(nc.id);setMateriaId(nc.materie[0].id);setInputClasse("");setShowAddClasse(false);setView("griglia");setSidebarOpen(false);};
  const eliminaClasse=id=>{if(classi.length===1)return;updClassi(p=>{const r=p.filter(c=>c.id!==id);setClasseId(r[0].id);setMateriaId(r[0].materie[0].id);return r;});};
  const rinominaClasse=(id,nome)=>updClassi(p=>p.map(c=>c.id===id?{...c,nome}:c));

  // Materie
  const aggiungiMateria=nome=>{const n=creaMateria(nome||"Nuova materia");updClasse(c=>({...c,materie:[...c.materie,n]}));setMateriaId(n.id);};
  const eliminaMateria=id=>{if(classe.materie.length===1)return;const r=classe.materie.find(m=>m.id!==id);updClasse(c=>({...c,materie:c.materie.filter(m=>m.id!==id)}));if(r)setMateriaId(r.id);};
  const rinominaMateria=(id,nome)=>updClasse(c=>({...c,materie:c.materie.map(m=>m.id===id?{...m,nome}:m)}));

  // Studenti
  const aggiungiStudente=nome=>{if(!nome||classe.studenti.includes(nome))return;updClasse(c=>({...c,studenti:[...c.studenti,nome]}));};
  const modificaStudente=(vecchio,nuovo)=>{
    if(!nuovo||(classe.studenti.includes(nuovo)&&nuovo!==vecchio))return;
    updClasse(c=>{
      const studenti=c.studenti.map(s=>s===vecchio?nuovo:s);
      const materie=c.materie.map(m=>{const rm=o=>{const n={};Object.entries(o).forEach(([k,v])=>{n[k===vecchio?nuovo:k]=v;});return n;};return{...m,valutazioni:rm(m.valutazioni),note:rm(m.note),modalita:rm(m.modalita)};});
      return{...c,studenti,materie};
    });
    if(studenteSel===vecchio)setStudenteSel(nuovo);
  };
  const eliminaStudente=nome=>{
    updClasse(c=>{
      const studenti=c.studenti.filter(s=>s!==nome);
      const materie=c.materie.map(m=>{const d=o=>{const n={...o};delete n[nome];return n;};return{...m,valutazioni:d(m.valutazioni),note:d(m.note),modalita:d(m.modalita)};});
      return{...c,studenti,materie};
    });
    if(studenteSel===nome){setStudenteSel(null);setView("griglia");}
  };

  const setLivello=(s,dimId,livelloId,fine=null)=>updMateria(m=>({...m,valutazioni:{...m.valutazioni,[s]:{...(m.valutazioni[s]||{}),[dimId]:livelloId?{livello:livelloId,fine}:undefined}}}));
  const setNota=(s,t)=>updMateria(m=>({...m,note:{...m.note,[s]:t}}));
  const setMod=(s,v)=>updMateria(m=>({...m,modalita:{...m.modalita,[s]:v}}));

  const navTo=(v,s=null)=>{setView(v);setStudenteSel(s);setSidebarOpen(false);};

  // ─── SIDEBAR ───────────────────────────────────────────────────────────
  const Sidebar = () => (
    <>
      {/* Overlay mobile */}
      {sidebarOpen && <div style={S.overlay} onClick={()=>setSidebarOpen(false)}/>}
      <aside style={{...S.sidebar, transform: sidebarOpen?"translateX(0)":"translateX(-100%)", ...(!sidebarOpen&&{position:"fixed"})}}>
        <div style={S.logo}>◈</div>
        <div style={S.sideTitle}>Valutazione<br/>in Itinere</div>
        <div style={S.sideSub}>Senza Zaino · Gardner · Castelnuovo</div>

        {ultimoSalvataggio && (
          <div style={S.saveInfo}>💾 Salvato {new Date(ultimoSalvataggio).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"})}</div>
        )}

        <SideLabel>CLASSI</SideLabel>
        {classi.map(c=>(
          <NavTab key={c.id} label={c.nome} attiva={c.id===classe?.id}
            onClick={()=>{setClasseId(c.id);setMateriaId(c.materie[0].id);navTo("griglia");}}
            onRinomina={nome=>rinominaClasse(c.id,nome)}
            onElimina={()=>{if(window.confirm(`Eliminare "${c.nome}"?`))eliminaClasse(c.id);}}
            mostraElimina={classi.length>1}/>
        ))}
        {showAddClasse
          ?<InlineInput value={inputClasse} onChange={setInputClasse} onConfirm={aggiungiClasse} onCancel={()=>{setShowAddClasse(false);setInputClasse("");}} placeholder="es. 4A"/>
          :<SideAddBtn onClick={()=>setShowAddClasse(true)}>+ Aggiungi classe</SideAddBtn>
        }

        <SideLabel mt={16}>MATERIE — {classe?.nome}</SideLabel>
        {classe?.materie.map(m=>(
          <NavTab key={m.id} label={m.nome} attiva={m.id===materia?.id} small
            onClick={()=>{setMateriaId(m.id);navTo("griglia");}}
            onRinomina={nome=>rinominaMateria(m.id,nome)}
            onElimina={()=>eliminaMateria(m.id)}
            mostraElimina={classe.materie.length>1}/>
        ))}
        <AggiuntaSide onAggiungi={aggiungiMateria} placeholder="+ Nuova materia"/>

        <SideLabel mt={16}>VISTE</SideLabel>
        {[["griglia","📋 Griglia"],["riepilogo","📊 Riepilogo"],["impostazioni","⚙️ Studenti"]].map(([v,l])=>(
          <button key={v} onClick={()=>navTo(v)} style={view===v?S.sideNavA:S.sideNavN}>{l}</button>
        ))}

        <SideLabel mt={16}>EXPORT CSV</SideLabel>
        <button style={S.sideExport} onClick={()=>esportaCSV(classe,materia?.id)}>📥 Materia corrente</button>
        <button style={S.sideExport} onClick={()=>esportaCSVClasse(classe)}>📥 Tutta la classe</button>
        {classi.length>1&&<button style={{...S.sideExport,color:"#e8a838"}} onClick={()=>esportaCSVTutte(classi)}>📥 Tutte le classi</button>}
      </aside>
    </>
  );

  // ─── TOPBAR MOBILE ─────────────────────────────────────────────────────
  const TopBar = () => (
    <div style={S.topbar}>
      <button style={S.hamburger} onClick={()=>setSidebarOpen(!sidebarOpen)}>☰</button>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontWeight:700,fontSize:14,color:"#fff",fontFamily:"Georgia,serif",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
          {classe?.nome} — {materia?.nome}
        </div>
        {ultimoSalvataggio&&<div style={{fontSize:10,color:"#555"}}>💾 {new Date(ultimoSalvataggio).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"})}</div>}
      </div>
      {view==="studente"&&studenteSel&&(
        <button style={S.topBackBtn} onClick={()=>navTo("griglia")}>← Griglia</button>
      )}
    </div>
  );

  const wrap = children => (
    <div style={S.wrap}>
      <Sidebar/>
      <div style={S.mainWrap}>
        <TopBar/>
        <main style={S.main}>{children}</main>
      </div>
    </div>
  );

  // ─── IMPOSTAZIONI ──────────────────────────────────────────────────────
  if (view==="impostazioni") return wrap(
    <div>
      <PageTitle icon="⚙️" title={`Studenti — ${classe?.nome}`} sub={`${classe?.studenti.length} iscritti`}/>
      <div style={S.card}>
        <div style={S.cardTitle}>Lista studenti</div>
        <p style={{fontSize:12,color:"#666",marginBottom:12,fontStyle:"italic"}}>Tocca ✏️ per modificare · ✕ per eliminare</p>
        <div style={{display:"flex",flexDirection:"column",gap:7}}>
          {classe?.studenti.length===0&&<p style={{color:"#555",fontStyle:"italic"}}>Nessuno studente. Aggiungilo qui sotto.</p>}
          {classe?.studenti.map((s,i)=>(
            <StudenteRow key={i} nome={s} media={calcMedia((materia?.valutazioni||{})[s]||{})} onModifica={n=>modificaStudente(s,n)} onElimina={()=>{if(window.confirm(`Rimuovere ${s}?`))eliminaStudente(s);}}/>
          ))}
        </div>
        <AggiungiStudenteForm onAggiungi={aggiungiStudente}/>
      </div>
      <div style={S.card}>
        <div style={S.cardTitle}>📌 Descrizione attività — {materia?.nome}</div>
        <textarea value={materia?.descrizione||""} onChange={e=>updMateria(m=>({...m,descrizione:e.target.value}))} placeholder="Obiettivi, contesto, tempo…" style={{...S.textarea,marginTop:10}} rows={3}/>
      </div>
      <div style={S.card}>
        <div style={S.cardTitle}>🧠 Modalità → Intelligenze</div>
        <p style={{fontSize:12,color:"#666",marginBottom:14,fontStyle:"italic"}}>Ogni modalità attiva automaticamente le intelligenze multiple correlate.</p>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {MODALITA_LISTA.map(mod=>(
            <div key={mod.id} style={{display:"flex",gap:12,padding:"10px 14px",background:"#0f0f18",borderRadius:8,border:`1px solid ${mod.colore}33`}}>
              <div style={{fontSize:20,lineHeight:1,marginTop:2}}>{mod.icona}</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:12,color:mod.colore,marginBottom:4}}>{mod.label}</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                  {mod.intelligenze.map(i=><span key={i.label} style={{fontSize:10,padding:"2px 8px",borderRadius:10,background:i.colore+"22",color:i.colore,fontWeight:600}}>{i.icona} {i.label}</span>)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{...S.card,borderLeft:"3px solid #e74c3c"}}>
        <div style={S.cardTitle}>⚠️ Cancella tutti i dati</div>
        <p style={{fontSize:12,color:"#888",marginBottom:12}}>Rimuove definitivamente tutti i dati salvati dal dispositivo.</p>
        <button onClick={()=>{if(window.confirm("Sei sicuro? Tutti i dati verranno cancellati definitivamente.")){localStorage.removeItem(STORAGE_KEY);window.location.reload();}}} style={{background:"transparent",border:"1px solid #e74c3c",color:"#e74c3c",padding:"7px 14px",borderRadius:6,cursor:"pointer",fontSize:12}}>🗑️ Cancella tutto</button>
      </div>
    </div>
  );

  // ─── RIEPILOGO ─────────────────────────────────────────────────────────
  if (view==="riepilogo") return wrap(
    <div>
      <PageTitle icon="📊" title={`Riepilogo — ${classe?.nome}`} sub={materia?.nome}/>
      <div style={S.card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,gap:8,flexWrap:"wrap"}}>
          <div style={S.cardTitle}>Valutazioni</div>
          <button onClick={()=>esportaCSV(classe,materia?.id)} style={S.btnExport}>📥 CSV</button>
        </div>
        <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch"}}>
          <table style={S.table}>
            <thead>
              <tr>
                <th style={S.th}>Studente</th>
                <th style={{...S.th,minWidth:130}}>Modalità</th>
                <th style={{...S.th,minWidth:160,color:"#888"}}>🧠 Intelligenze</th>
                {DIMENSIONI.map(d=><th key={d.id} style={{...S.th,color:d.colore,minWidth:76}} title={d.descrizione}>{d.icona} {d.label}</th>)}
                <th style={{...S.th,color:"#e8a838",minWidth:76}}>Media /10</th>
              </tr>
            </thead>
            <tbody>
              {classe?.studenti.map((s,i)=>{
                const v=materia?.valutazioni[s]||{};
                const mod=MODALITA_LISTA.find(m=>m.id===materia?.modalita[s]);
                const media=calcMedia(v);
                return(
                  <tr key={s} style={{background:i%2===0?"#13131c":"#0f0f18",cursor:"pointer"}} onClick={()=>navTo("studente",s)}>
                    <td style={{...S.td,color:"#e8a838",fontWeight:600,whiteSpace:"nowrap"}}>{s}</td>
                    <td style={S.td}>{mod?<span style={{fontSize:11,color:mod.colore}}>{mod.icona} {mod.label}</span>:<span style={{color:"#333"}}>—</span>}</td>
                    <td style={S.td}><div style={{display:"flex",flexWrap:"wrap",gap:3}}>{mod?mod.intelligenze.map(i=><span key={i.label} style={{fontSize:10,padding:"1px 6px",borderRadius:8,background:i.colore+"22",color:i.colore}}>{i.icona}</span>):<span style={{color:"#333"}}>—</span>}</div></td>
                    {DIMENSIONI.map(d=>{
                      const val=v[d.id];
                      if(!val?.livello)return<td key={d.id} style={{...S.td,textAlign:"center"}}><span style={{color:"#333"}}>—</span></td>;
                      const lv=LIVELLI.find(l=>l.id===val.livello);
                      const voto=livelloToVoto(val.livello,val.fine);
                      return<td key={d.id} style={{...S.td,textAlign:"center"}}><div style={{display:"inline-flex",flexDirection:"column",alignItems:"center",gap:1}}><span style={{fontSize:9,padding:"1px 5px",borderRadius:6,background:lv.colore+"30",color:lv.colore,fontWeight:600}}>{lv.label}</span><span style={{fontSize:13,fontWeight:800,color:coloreVoto(voto)}}>{voto}</span></div></td>;
                    })}
                    <td style={{...S.td,textAlign:"center",fontWeight:800,fontSize:17,color:coloreVoto(media)}}>{media||"—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {classe?.materie.length>1&&(
        <div style={S.card}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={S.cardTitle}>Media per materia</div>
            <button onClick={()=>esportaCSVClasse(classe)} style={S.btnExport}>📥 CSV</button>
          </div>
          <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch"}}>
            <table style={S.table}>
              <thead><tr><th style={S.th}>Studente</th>{classe.materie.map(m=><th key={m.id} style={{...S.th,color:"#aaa"}}>{m.nome}</th>)}<th style={{...S.th,color:"#1abc9c"}}>Media gen.</th></tr></thead>
              <tbody>
                {classe.studenti.map((s,i)=>{
                  const mm=classe.materie.map(m=>{const v=calcMedia((m.valutazioni||{})[s]||{});return v?parseFloat(v):null;});
                  const valide=mm.filter(x=>x!==null);const gen=valide.length?(valide.reduce((a,b)=>a+b,0)/valide.length).toFixed(1):null;
                  return<tr key={s} style={{background:i%2===0?"#13131c":"#0f0f18"}}><td style={{...S.td,color:"#e8a838",fontWeight:600}}>{s}</td>{mm.map((med,j)=><td key={j} style={{...S.td,textAlign:"center",color:coloreVoto(med?.toFixed(1)),fontWeight:600}}>{med?med.toFixed(1):"—"}</td>)}<td style={{...S.td,textAlign:"center",fontWeight:800,fontSize:15,color:coloreVoto(gen)}}>{gen||"—"}</td></tr>;
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{...S.card,padding:"12px 16px"}}>
        <div style={{fontSize:10,color:"#555",fontWeight:600,letterSpacing:1,marginBottom:8}}>LEGENDA LIVELLI → VOTI</div>
        <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
          {LIVELLI.map(lv=>(
            <div key={lv.id} style={{display:"flex",alignItems:"center",gap:6,padding:"4px 10px",border:`1px solid ${lv.colore}44`,borderRadius:7}}>
              <span style={{fontWeight:700,color:lv.colore,fontSize:12}}>{lv.label}</span>
              <span style={{color:"#555",fontSize:11}}>→</span>
              <span style={{fontWeight:800,color:coloreVoto(VOTO_RANGE[lv.id][0]),fontSize:13}}>{VOTO_RANGE[lv.id].length>1?`${VOTO_RANGE[lv.id][0]}–${VOTO_RANGE[lv.id].at(-1)}`:VOTO_RANGE[lv.id][0]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ─── SCHEDA STUDENTE ───────────────────────────────────────────────────
  if (view==="studente"&&studenteSel) {
    const s=studenteSel;
    const v=materia?.valutazioni[s]||{};
    const modId=materia?.modalita[s]||"";
    const mod=MODALITA_LISTA.find(m=>m.id===modId);
    const media=calcMedia(v);
    return wrap(
      <div>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4,flexWrap:"wrap"}}>
          <h2 style={S.h2}>{s}</h2>
          <span style={{fontSize:11,color:"#666",padding:"2px 8px",border:"1px solid #2a2a4a",borderRadius:10}}>{classe?.nome}</span>
          {media&&<div style={{marginLeft:"auto",textAlign:"right"}}><div style={{fontSize:32,fontWeight:800,color:coloreVoto(media),lineHeight:1}}>{media}<span style={{fontSize:12,color:"#555",fontWeight:400}}>/10</span></div><div style={{fontSize:10,color:"#555"}}>media</div></div>}
        </div>
        <p style={{color:"#666",marginBottom:16,fontStyle:"italic",fontSize:12}}>{materia?.nome}</p>

        {/* Modalità */}
        <div style={S.card}>
          <div style={S.cardTitle}>📌 Modalità scelta</div>
          <div style={{display:"flex",flexDirection:"column",gap:7,marginTop:10}}>
            {MODALITA_LISTA.map(m=>{
              const sel=modId===m.id;
              return(
                <div key={m.id} onClick={()=>setMod(s,sel?"":m.id)}
                  style={{display:"flex",alignItems:"flex-start",gap:10,padding:"10px 12px",borderRadius:8,cursor:"pointer",border:`2px solid ${sel?m.colore:"#1e1e3a"}`,background:sel?m.colore+"14":"transparent"}}>
                  <div style={{width:16,height:16,borderRadius:"50%",border:`2px solid ${sel?m.colore:"#444"}`,background:sel?m.colore:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:2}}>
                    {sel&&<div style={{width:7,height:7,borderRadius:"50%",background:"#fff"}}/>}
                  </div>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:12,color:sel?m.colore:"#ccc",marginBottom:sel?6:0}}>{m.icona} {m.label}</div>
                    {sel&&<div style={{display:"flex",flexWrap:"wrap",gap:5}}>{m.intelligenze.map(i=><span key={i.label} style={{fontSize:10,padding:"2px 8px",borderRadius:10,background:i.colore+"25",color:i.colore,fontWeight:600}}>{i.icona} {i.label}</span>)}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dimensioni */}
        <div style={{fontWeight:700,fontSize:13,marginBottom:8,color:"#ccc"}}>📋 Dimensioni di valutazione</div>
        {DIMENSIONI.map(d=>{
          const val=v[d.id]||{};const livSel=val.livello||null;const fine=val.fine||null;
          const voto=livSel?livelloToVoto(livSel,fine):null;
          const lvObj=LIVELLI.find(l=>l.id===livSel);
          const haRange=livSel&&VOTO_RANGE[livSel].length>1;
          return(
            <div key={d.id} style={{...S.card,borderLeft:`4px solid ${d.colore}`,marginBottom:10,padding:"14px 16px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{flex:1}}>
                  <div style={{color:d.colore,fontWeight:700,fontSize:13,marginBottom:2}}>{d.icona} {d.label}</div>
                  <div style={{fontSize:11,color:"#666"}}>{d.descrizione}</div>
                </div>
                {voto&&<div style={{textAlign:"center",minWidth:44,marginLeft:10}}><div style={{fontSize:26,fontWeight:800,color:coloreVoto(voto),lineHeight:1}}>{voto}</div><div style={{fontSize:9,color:"#555"}}>/10</div></div>}
              </div>
              {/* Livelli — su mobile si wrappano bene */}
              <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:10}}>
                <button onClick={()=>setLivello(s,d.id,null)} style={{...S.lvBtn,background:!livSel?"#2a2a3a":"transparent",color:"#666",border:"2px solid #2a2a3a",fontSize:12,padding:"5px 10px"}}>— N/O</button>
                {LIVELLI.map(lv=>(
                  <button key={lv.id} onClick={()=>setLivello(s,d.id,lv.id,null)} title={lv.descr}
                    style={{...S.lvBtn,background:livSel===lv.id?lv.colore:"transparent",color:livSel===lv.id?"#fff":lv.colore,border:`2px solid ${lv.colore}`,fontWeight:livSel===lv.id?700:400}}>
                    {lv.label}
                  </button>
                ))}
              </div>
              {haRange&&livSel&&(
                <div style={{marginTop:8,padding:"8px 12px",background:"#0f0f18",borderRadius:7,display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                  <span style={{fontSize:11,color:"#888"}}>Affina:</span>
                  {VOTO_RANGE[livSel].map((vf,idx)=>(
                    <button key={vf} onClick={()=>setLivello(s,d.id,livSel,idx===0?"basso":"alto")}
                      style={{padding:"4px 12px",borderRadius:5,cursor:"pointer",fontSize:14,fontWeight:800,background:voto===vf?coloreVoto(vf):"transparent",color:voto===vf?"#fff":coloreVoto(vf),border:`2px solid ${coloreVoto(vf)}`}}>
                      {vf}
                    </button>
                  ))}
                  <span style={{fontSize:10,color:"#555"}}>({lvObj?.label})</span>
                </div>
              )}
            </div>
          );
        })}

        <div style={S.card}>
          <div style={S.cardTitle}>📝 Note osservative</div>
          <textarea value={materia?.note[s]||""} onChange={e=>setNota(s,e.target.value)} placeholder="Punti di forza, difficoltà, strategie…" style={{...S.textarea,marginTop:8}} rows={4}/>
        </div>
      </div>
    );
  }

  // ─── GRIGLIA ───────────────────────────────────────────────────────────
  return wrap(
    <div>
      <PageTitle icon="📋" title={`${classe?.nome} — ${materia?.nome}`} sub={`${classe?.studenti.length} studenti`}/>
      {classe?.studenti.length===0?(
        <div style={{...S.card,textAlign:"center",padding:40}}>
          <div style={{fontSize:32,marginBottom:10}}>👩‍🎓</div>
          <div style={{color:"#666"}}>Nessuno studente.</div>
          <button onClick={()=>navTo("impostazioni")} style={{...S.btnExport,marginTop:14}}>Vai a Studenti →</button>
        </div>
      ):(
        <div style={S.grid}>
          {classe?.studenti.map(s=>{
            const v=materia?.valutazioni[s]||{};
            const mod=MODALITA_LISTA.find(m=>m.id===materia?.modalita[s]);
            const media=calcMedia(v);
            const completate=Object.values(v).filter(x=>x?.livello).length;
            return(
              <div key={s} style={S.card2} onClick={()=>navTo("studente",s)}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                  <div style={S.nomeS}>{s}</div>
                  {media&&<div style={{fontSize:20,fontWeight:800,color:coloreVoto(media),lineHeight:1}}>{media}<span style={{fontSize:9,color:"#555",fontWeight:400}}>/10</span></div>}
                </div>
                {mod?(
                  <div style={{marginBottom:7}}>
                    <div style={{fontSize:10,color:mod.colore,fontWeight:600,marginBottom:3}}>{mod.icona} {mod.label}</div>
                    <div style={{display:"flex",gap:3}}>{mod.intelligenze.map(i=><span key={i.label} style={{fontSize:11}}>{i.icona}</span>)}</div>
                  </div>
                ):<div style={{fontSize:10,color:"#444",marginBottom:7,fontStyle:"italic"}}>Modalità non selezionata</div>}
                <div style={{marginBottom:6}}>
                  {DIMENSIONI.map(d=>{
                    const val=v[d.id];const lv=LIVELLI.find(l=>l.id===val?.livello);const voto=val?livelloToVoto(val.livello,val.fine):null;
                    return(
                      <div key={d.id} style={{display:"flex",alignItems:"center",gap:4,marginBottom:3}}>
                        <span style={{fontSize:9,color:d.colore,width:10}}>{d.icona}</span>
                        <div style={{flex:1,background:"#1e1e2a",borderRadius:3,height:5}}>
                          {lv&&<div style={{height:5,borderRadius:3,width:`${(LIVELLI.indexOf(lv)+1)*25}%`,background:lv.colore}}/>}
                        </div>
                        {voto&&<span style={{fontSize:10,color:coloreVoto(voto),fontWeight:700,minWidth:14}}>{voto}</span>}
                      </div>
                    );
                  })}
                </div>
                <div style={{fontSize:10,color:"#555"}}>{completate}/{DIMENSIONI.length} osservate</div>
              </div>
            );
          })}
        </div>
      )}
      <div style={{...S.card,padding:"10px 14px"}}>
        <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
          {LIVELLI.map(lv=>(
            <div key={lv.id} style={{display:"flex",alignItems:"center",gap:5}}>
              <span style={{fontWeight:700,color:lv.colore,fontSize:12}}>{lv.label}</span>
              <span style={{color:"#555",fontSize:10}}>→</span>
              <span style={{fontWeight:800,color:coloreVoto(VOTO_RANGE[lv.id][0]),fontSize:12}}>{VOTO_RANGE[lv.id].length>1?`${VOTO_RANGE[lv.id][0]}–${VOTO_RANGE[lv.id].at(-1)}`:VOTO_RANGE[lv.id][0]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── COMPONENTI UI ────────────────────────────────────────────────────────
function SideLabel({children,mt}){return<div style={{fontSize:9,fontWeight:700,color:"#444",letterSpacing:1.5,padding:`${mt||5}px 16px 2px`}}>{children}</div>;}
function SideAddBtn({children,onClick}){return<button style={S.sideAddBtn} onClick={onClick}>{children}</button>;}

function NavTab({label,attiva,onClick,onRinomina,onElimina,mostraElimina,small}){
  const[editing,setEditing]=useState(false);const[val,setVal]=useState(label);
  const salva=()=>{if(val.trim())onRinomina(val.trim());setEditing(false);};
  return(
    <div style={{display:"flex",alignItems:"center",padding:`1px 12px 1px ${small?"22":"16"}px`}}>
      {editing?<input value={val} onChange={e=>setVal(e.target.value)} onKeyDown={e=>e.key==="Enter"&&salva()} onBlur={salva} autoFocus style={{...S.inputSm,flex:1}}/>
      :<><button onClick={onClick} onDoubleClick={()=>{setEditing(true);setVal(label);}} title="Doppio clic per rinominare"
          style={{background:"transparent",border:"none",cursor:"pointer",padding:"5px 0",flex:1,textAlign:"left",color:attiva?(small?"#3a7bd5":"#e8a838"):"#777",fontWeight:attiva?700:400,fontSize:small?12:13}}>
          {attiva?(small?"› ":"▶ "):""}{label}</button>
        {mostraElimina&&<button onClick={onElimina} style={{background:"transparent",border:"none",color:"#2a1a1a",cursor:"pointer",fontSize:10,padding:"2px 5px"}}>✕</button>}
      </>}
    </div>
  );
}

function InlineInput({value,onChange,onConfirm,onCancel,placeholder}){
  return<div style={{display:"flex",gap:3,padding:"4px 12px"}}><input value={value} onChange={e=>onChange(e.target.value)} onKeyDown={e=>e.key==="Enter"&&onConfirm()} placeholder={placeholder} autoFocus style={{...S.inputSm,flex:1}}/><button onClick={onConfirm} style={S.btnOk}>✓</button><button onClick={onCancel} style={S.btnNo}>✕</button></div>;
}

function AggiuntaSide({onAggiungi,placeholder}){
  const[show,setShow]=useState(false);const[val,setVal]=useState("");
  const esegui=()=>{if(val.trim()){onAggiungi(val.trim());setVal("");setShow(false);}};
  return show?<InlineInput value={val} onChange={setVal} onConfirm={esegui} onCancel={()=>setShow(false)} placeholder="Nome…"/>:<SideAddBtn onClick={()=>setShow(true)}>{placeholder}</SideAddBtn>;
}

function PageTitle({icon,title,sub}){return<div style={{marginBottom:18}}><h1 style={{fontSize:20,fontWeight:700,color:"#fff",fontFamily:"Georgia,serif",margin:0}}>{icon} {title}</h1>{sub&&<p style={{fontSize:12,color:"#666",margin:"3px 0 0",fontStyle:"italic"}}>{sub}</p>}</div>;}

function StudenteRow({nome,media,onModifica,onElimina}){
  const[editing,setEditing]=useState(false);const[val,setVal]=useState(nome);
  const salva=()=>{if(val.trim())onModifica(val.trim());setEditing(false);};
  return(
    <div style={{display:"flex",alignItems:"center",gap:7,padding:"8px 10px",background:"#0f0f18",borderRadius:6,border:"1px solid #1e1e3a"}}>
      {editing?<><input value={val} onChange={e=>setVal(e.target.value)} onKeyDown={e=>e.key==="Enter"&&salva()} autoFocus style={{...S.inputSm,flex:1,padding:"5px 8px",fontSize:13}}/><button onClick={salva} style={S.btnOk}>✓</button><button onClick={()=>{setVal(nome);setEditing(false);}} style={S.btnNo}>✕</button></>
      :<><span style={{flex:1,fontSize:13,color:"#ddd"}}>{nome}</span>{media&&<span style={{fontWeight:700,color:coloreVoto(media),fontSize:12,minWidth:50}}>{media}/10</span>}<button onClick={()=>setEditing(true)} style={{...S.inputSm,cursor:"pointer",padding:"3px 8px",color:"#aaa"}}>✏️</button><button onClick={onElimina} style={{background:"transparent",border:"1px solid #e74c3c",color:"#e74c3c",padding:"3px 8px",borderRadius:4,cursor:"pointer",fontSize:12}}>✕</button></>}
    </div>
  );
}

function AggiungiStudenteForm({onAggiungi}){
  const[val,setVal]=useState("");
  const esegui=()=>{if(val.trim()){onAggiungi(val.trim());setVal("");}};
  return<div style={{display:"flex",gap:8,marginTop:12}}><input value={val} onChange={e=>setVal(e.target.value)} onKeyDown={e=>e.key==="Enter"&&esegui()} placeholder="Nome e cognome…" style={{...S.inputSm,flex:1,padding:"8px 10px",fontSize:13}}/><button onClick={esegui} style={S.btnExport}>Aggiungi</button></div>;
}

// ─── STILI ────────────────────────────────────────────────────────────────
const S={
  wrap:       {display:"flex",minHeight:"100vh",background:"#0a0a12",color:"#e0e0e0",fontFamily:"'Trebuchet MS','Lucida Sans',sans-serif",position:"relative"},
  overlay:    {position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:99},
  sidebar:    {width:220,minWidth:220,background:"#0d0d1a",borderRight:"1px solid #1a1a2e",display:"flex",flexDirection:"column",padding:"16px 0 40px",position:"fixed",top:0,left:0,height:"100vh",overflowY:"auto",zIndex:100,transition:"transform .25s ease"},
  logo:       {fontSize:24,color:"#e8a838",textAlign:"center",lineHeight:1,marginBottom:5},
  sideTitle:  {fontSize:12,fontWeight:700,color:"#fff",fontFamily:"Georgia,serif",textAlign:"center",lineHeight:1.3,marginBottom:3},
  sideSub:    {fontSize:9,color:"#444",textAlign:"center",marginBottom:6,padding:"0 12px"},
  saveInfo:   {fontSize:10,color:"#2dab7f",textAlign:"center",marginBottom:10,padding:"4px 12px",background:"#0f1a14",margin:"0 12px 10px"},
  sideAddBtn: {background:"transparent",border:"none",color:"#555",fontSize:11,cursor:"pointer",padding:"4px 16px",textAlign:"left",width:"100%"},
  sideNavN:   {background:"transparent",border:"none",color:"#666",cursor:"pointer",padding:"7px 16px",textAlign:"left",width:"100%",fontSize:13},
  sideNavA:   {background:"#1a1a2e",border:"none",color:"#e8a838",cursor:"pointer",padding:"7px 16px",textAlign:"left",width:"100%",fontSize:13,fontWeight:700,borderLeft:"3px solid #e8a838"},
  sideExport: {background:"transparent",border:"none",color:"#2dab7f",cursor:"pointer",padding:"4px 16px",textAlign:"left",width:"100%",fontSize:12},
  topbar:     {display:"flex",alignItems:"center",gap:10,padding:"10px 14px",background:"#0d0d1a",borderBottom:"1px solid #1a1a2e",position:"sticky",top:0,zIndex:50},
  hamburger:  {background:"transparent",border:"none",color:"#e8a838",fontSize:20,cursor:"pointer",padding:"2px 6px",lineHeight:1},
  topBackBtn: {background:"transparent",border:"1px solid #2a2a4a",color:"#aaa",padding:"4px 10px",borderRadius:5,cursor:"pointer",fontSize:12,whiteSpace:"nowrap"},
  mainWrap:   {flex:1,display:"flex",flexDirection:"column",minWidth:0},
  main:       {flex:1,padding:"16px",overflowY:"auto",maxWidth:900,width:"100%",margin:"0 auto",boxSizing:"border-box"},
  card:       {background:"#111120",border:"1px solid #1e1e3a",borderRadius:10,padding:"14px 16px",marginBottom:12},
  card2:      {background:"#111120",border:"1px solid #1e1e3a",borderRadius:10,padding:"12px 14px",cursor:"pointer"},
  cardTitle:  {fontWeight:700,fontSize:13,marginBottom:5},
  grid:       {display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:10,marginBottom:10},
  nomeS:      {fontWeight:700,fontSize:13,color:"#e8a838",marginBottom:3,fontFamily:"Georgia,serif"},
  h2:         {fontFamily:"Georgia,serif",fontSize:20,color:"#fff",fontWeight:400,margin:0},
  backBtn:    {background:"transparent",border:"1px solid #1e1e3a",color:"#aaa",padding:"5px 12px",borderRadius:6,cursor:"pointer",fontSize:12,marginBottom:14},
  lvBtn:      {padding:"6px 12px",borderRadius:6,cursor:"pointer",fontSize:12,transition:"all .12s",touchAction:"manipulation"},
  table:      {width:"100%",borderCollapse:"collapse",fontSize:12},
  th:         {padding:"8px 9px",textAlign:"left",fontWeight:600,borderBottom:"1px solid #1e1e3a",color:"#666",whiteSpace:"nowrap"},
  td:         {padding:"7px 9px",borderBottom:"1px solid #0f0f18",verticalAlign:"middle"},
  textarea:   {width:"100%",background:"#0f0f18",border:"1px solid #1e1e3a",color:"#ccc",borderRadius:6,padding:"9px 11px",fontSize:13,resize:"vertical",fontFamily:"inherit",boxSizing:"border-box"},
  inputSm:    {background:"#1a1a2a",border:"1px solid #2a2a4a",color:"#ddd",padding:"3px 7px",borderRadius:4,fontSize:12},
  btnOk:      {background:"#2dab7f",border:"none",color:"#fff",padding:"3px 8px",borderRadius:4,cursor:"pointer",fontSize:12},
  btnNo:      {background:"transparent",border:"1px solid #2a2a4a",color:"#888",padding:"3px 6px",borderRadius:4,cursor:"pointer",fontSize:12},
  btnExport:  {background:"#e8a838",border:"none",color:"#111",padding:"6px 12px",borderRadius:6,cursor:"pointer",fontWeight:700,fontSize:12},
};
