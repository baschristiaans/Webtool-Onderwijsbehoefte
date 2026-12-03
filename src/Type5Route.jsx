import React, { useState } from 'react';
import matrix from './data/type5.json';
import './type5.css';

const routeNames = { adhd: 'ADHD', ass: 'ASS', dyslexia: 'Dyslexie' };
const profileNames = { T1: 'Aangepast succesvol', T2: 'Uitdagend creatief', T3: 'Onderduikend', T4: 'Risicoleerling', T6: 'Zelfsturend autonoom' };
const unavailable = /onbekend|niet te beoordelen|geen bekende informatie/i;
const splitIds = text => [...new Set(text.match(/K\d\d/g) || [])];

export default function Type5Route({ categories, student, context, home, tests, signal, onBack }) {
  const routes = categories.map(id => routeNames[id]).filter(Boolean);
  const items = matrix.items.filter(item => routes.some(route => item.routes[route]));
  const rules = item => routes.map(route => item.routes[route]).filter(Boolean);
  const [answers, setAnswers] = useState({});
  const [accessibleChoice,setAccessibleChoice] = useState(false);
  const [examples, setExamples] = useState({});
  const [choices, setChoices] = useState({});
  const [profileEvidence, setProfileEvidence] = useState({});
  const [extra, setExtra] = useState('');
  const [openQuestion, setOpenQuestion] = useState('');
  const [report, setReport] = useState(false);
  const [backCheck, setBackCheck] = useState(false);
  const [opened, setOpened] = useState({});
  const answered = item => Boolean(answers[item.id]);
  const usable = item => answered(item) && !unavailable.test(answers[item.id]) && Boolean(examples[item.id]?.trim());
  const base = items.filter(item => rules(item).some(rule => rule.base));
  const later = items.filter(item => !base.includes(item));
  const relevant = item => item.id === 'CTX-ouders' || rules(item).some(rule => splitIds(rule.when).some(id => answers[id] && !unavailable.test(answers[id])));
  const candidates = new Map();
  for (const item of items.filter(usable)) {
    for (const rule of rules(item)) {
      for (const id of [...rule.advice, ...rule.variants]) {
        if (!candidates.has(id)) candidates.set(id, new Set());
        candidates.get(id).add(item);
      }
    }
  }
  function changeAnswer(item, value) {
    setAnswers({ ...answers, [item.id]: value });
    changeExample(item, '');
  }
  function changeExample(item, value) {
    setExamples(prev => ({ ...prev, [item.id]: value }));
    setChoices(prev => Object.fromEntries(Object.entries(prev).filter(([id]) => !rules(item).some(r => [...r.advice,...r.variants].includes(id)))));
    setProfileEvidence({});
  }
  function field(item) {
    const evidence = answered(item) && !unavailable.test(answers[item.id]);
    return <details key={item.id} className="t5-item"><summary>{item.question} {answered(item) && '✓'}</summary>
      {Array.from(new Set(rules(item).map(r => r.when))).map(t => <p key={t}>{t}</p>)}
      {item.id === "K08" && <label><input type="checkbox" checked={accessibleChoice} onChange={e=>{setAccessibleChoice(e.target.checked);changeAnswer(item,e.target.checked ? "" : "niet te beoordelen")}}/> De moeilijkere optie was beschikbaar én toegankelijk.</label>}
      <label className="field">Observatie<select value={answers[item.id] || ''} onChange={e => changeAnswer(item,e.target.value)}>
        <option value="">Nog open</option>{item.options.map(v => <option key={v} disabled={item.id === "K08" && !accessibleChoice && !unavailable.test(v)}>{v}</option>)}</select></label>
      {evidence && <label className="field">Welke concrete situatie of bestaande afspraak onderbouwt dit antwoord?<textarea value={examples[item.id] || ''} onChange={e => changeExample(item,e.target.value)} /></label>}
    </details>;
  }
  const routeTitle = routes.join(' + ') || 'Individuele ondersteuningsbehoeften';
  const chosen = [...candidates.keys()].filter(id => choices[id]);
  const contextText = [context.knownSupportInfoNote,context.note,home.summary,signal.note].filter(Boolean).join(' · ');
  const testText = Object.entries(tests).filter(([,v])=>v && v!=='unknown').map(([k,v])=>k+' '+v).join(', ');
  return <main className="container t5"><article className="panel">
    <p>Type 5 · Testversie 2.9</p><h1>{report ? 'Leerlingadvies' : 'Onderwijsbehoeften'} · {routeTitle}</h1>
    <p>{student.name} · Groep {student.group}</p>
    {contextText && <p>Bekende context: {contextText}</p>}{testText && <p>Toetsbeeld: {testText}</p>}
    {!report ? <>
      <p>Gebruik bestaand werk en informatie uit eerdere observaties. Open vragen die voor deze leerling informatie toevoegen. Je kunt afronden zodra een volgende vraag het advies of de profielduiding niet meer verandert.</p>
      {!!base.length && <><h2>Basisobservaties</h2>{base.map(field)}</>}
      {!!later.length && <><h2>Gericht vervolg</h2><p>Kies vervolg bij een open informatievraag. Een bestaand voorbeeld kan ook aanleiding geven.</p>
      {later.map(item => opened[item.id] || answered(item) ? field(item) : <details key={item.id}><summary>{item.question}{relevant(item) ? ' · aanleiding bekijken' : ''}</summary>
        {[...new Set(rules(item).map(r => r.when))].map(t=><p key={t}>{t}</p>)}
        <button onClick={()=>setOpened({...opened,[item.id]:true})}>Relevant voor deze leerling</button></details>)}</>}
      <h2>Advies selecteren</h2><p>Bevestig per handeling de onderwijsbehoefte en de toepassingsvoorwaarden. Kies bij dezelfde handeling en hetzelfde doel één formulering.</p>
      {[...candidates].map(([id, evidence]) => { const card=matrix.cards[id]; return <details key={id}><summary>{card.title} · {id} {choices[id] && '✓'}</summary>
        <p>{card.action}</p><p>{card.condition}</p>
        {[...evidence].map(i=><div key={i.id}><b>{examples[i.id]}</b>{[...new Set(rules(i).filter(r=>r.advice.includes(id)||r.variants.includes(id)).map(r=>r.condition))].map(t=><p key={t}>{t}</p>)}</div>)}
        <label><input type="checkbox" checked={!!choices[id]} onChange={e=>setChoices({...choices,[id]:e.target.checked})}/> Deze handeling past bij de vastgestelde behoefte en het leerdoel</label></details>; })}
      <h2>Meelopend profiel</h2><p>Leg alleen een werkhypothese vast bij verschillende concrete waarnemingen. Weeg ook taak en context mee. Gedeelde observaties tellen eenmaal.</p>
      {Object.entries(profileNames).map(([id,label]) => {const supporting=items.filter(i=>usable(i)&&rules(i).some(r=>r.profile.includes(id)));return <label className="field" key={id}>{label} · onderbouw een eventuele werkhypothese {supporting.length ? '('+supporting.map(i=>i.id).join(', ')+')' : ''}<textarea value={profileEvidence[id]||''} onChange={e=>setProfileEvidence({...profileEvidence,[id]:e.target.value})}/></label>;})}
      <label className="field">Aanvullende onderwijsbehoefte en concrete leerkrachthandeling<textarea value={extra} onChange={e=>setExtra(e.target.value)}/></label>
      <label className="field">Welke informatie ontbreekt nog?<textarea value={openQuestion} onChange={e=>setOpenQuestion(e.target.value)}/></label>
      <button className="primary-button" onClick={()=>{setReport(true);window.scrollTo(0,0)}}>Afronden en leerlingadvies bekijken</button>
      <button onClick={()=>Object.keys(answers).length||extra||openQuestion?setBackCheck(true):onBack()}>Terug naar context</button>
      {backCheck && <p>Teruggaan wist de antwoorden van deze route. <button onClick={onBack}>Antwoorden wissen en teruggaan</button> <button onClick={()=>setBackCheck(false)}>Blijven</button></p>}
    </> : <>
      <h2>Onderwijsbehoeften en leerkrachthandelingen</h2>
      {!chosen.length && !extra.trim() && <p>Er is nog geen onderwijsbehoefte met een passende handeling bevestigd.</p>}
      {chosen.map(id=><section key={id}><h3>{matrix.cards[id].title}</h3>{[...candidates.get(id)].map(i=><p key={i.id}>{[...new Set(rules(i).filter(r=>r.advice.includes(id)||r.variants.includes(id)).map(r=>r.need))].join(' / ')} · {examples[i.id]}</p>)}<p>{matrix.cards[id].action}</p><small>Advies {id} · broncodes {matrix.cards[id].sources}</small></section>)}
      {extra && <p>{extra}</p>}<h2>Meelopend profiel</h2>
      {Object.values(profileEvidence).some(v=>v.trim()) ? Object.entries(profileEvidence).filter(([,v])=>v.trim()).map(([id,v])=><p key={id}>Werkhypothese {profileNames[id]} · {v}</p>) : <p>Voor een meelopend profiel is er nu onvoldoende informatie.</p>}
      <h2>Open informatie</h2><p>{items.filter(i=>!answered(i)||unavailable.test(answers[i.id])).length} observatie- en contextvragen zijn open of onbeoordeelbaar.</p>{openQuestion && <p>{openQuestion}</p>}
      <button className="primary-button" onClick={()=>window.print()}>Afdrukken of bewaren als PDF</button> <button onClick={()=>setReport(false)}>Terug naar observaties</button>
    </>}
  </article></main>;
}
