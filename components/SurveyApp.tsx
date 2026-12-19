"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BarChart3, BookOpen, CalendarCheck, Check, ClipboardCheck,
  Download, Moon, RotateCcw, Sun, Users, TriangleAlert, BadgeCheck, Clock3, CarFront, MessageCircle, Zap,
} from 'lucide-react';

/* ---------- constants ---------- */
const PROVINCES = ['Eastern Cape','Free State','Gauteng','KwaZulu-Natal','Limpopo','Mpumalanga','Northern Cape','North West','Western Cape'];
const ROLES = ['Owner','Manager','Instructor','Admin'];
const INSTRUCTORS = ['Just me','2–3','4–5','6–10','More than 10'];
const LEARNERS = ['1–10','11–25','26–50','51–100','More than 100'];
const STUDY_NOW = ['Printed K53 books','WhatsApp PDFs / voice notes','In-person theory classes','Other apps or websites','Nothing — learners study on their own'];
const BOOKING_NOW = ['Phone calls / WhatsApp','Paper diary','Spreadsheet','Booking software','Walk-ins only'];
const PAIN_POINTS = ['Learners failing the theory test','No-shows & late cancellations','Chasing payments','Admin takes too much time','Tracking learner progress','Finding new learners / marketing'];
const FEATURES: {key:string;label:string;hint:string}[] = [
  {key:'study',label:'K53 study material',hint:'Road signs, rules of the road, vehicle controls'},
  {key:'tests',label:'Practice tests with results',hint:'Multiple-choice tests learners can repeat'},
  {key:'booking',label:'Online lesson booking',hint:'Learners book slots without phoning'},
  {key:'payments',label:'Online payments',hint:'Pay for lessons upfront by card / EFT'},
  {key:'progress',label:'Learner progress dashboard',hint:'See scores and readiness at a glance'},
  {key:'questions',label:'Admin question management',hint:'Add or edit your own test questions'},
  {key:'reminders',label:'WhatsApp reminders',hint:'Automatic lesson & test reminders'},
  {key:'reports',label:'Certificate / results reports',hint:'Printable proof of practice results'},
];
const PRICING_MODELS = ['Per learner','Monthly flat fee','Per instructor','Free, with commission on bookings'];
const PAY_MONTH = ['R0 — only if free','R199','R399','R699','R999','R1 500+'];
const PAY_LEARNER = ['R0','R20','R49','R79','R99','R149+'];
const TRIAL = ['Immediately — put me on the pilot','Within 1 month','In 1–3 months','Later this year','Probably never'];
const BARRIERS = ['Cost','Learners are not tech-savvy','Learner data costs','We already have a system','Trust / security concerns','Training my staff','Nothing would stop me'];
const RATINGS = ['Must-have','Nice to have','Not needed'];
const STEPS = ['About your school','How you work now','Portal interest','Pricing','Adoption','Your say & pilot invite'];

/* Quick WhatsApp survey options. Values map onto the full survey's fields so
   both versions feed the same dashboard charts. */
const QUICK_LEARNERS = ['1–10','11–30','31–60','61–100','100+'];
const QUICK_HEADACHES: {label:string;pain:string}[] = [
  {label:'Learners failing the theory test',pain:'Learners failing the theory test'},
  {label:'Bookings & no-shows',pain:'No-shows & late cancellations'},
  {label:'Chasing payments',pain:'Chasing payments'},
  {label:'Admin & tracking learner progress',pain:'Admin takes too much time'},
  {label:'Getting new learners',pain:'Finding new learners / marketing'},
];
const QUICK_WOULD_USE = ['Yes, definitely','Maybe','No'];
const QUICK_FEATURES: {label:string;key:string}[] = [
  {label:'K53 practice tests',key:'tests'},
  {label:'K53 study material',key:'study'},
  {label:'Online booking',key:'booking'},
  {label:'Online payments',key:'payments'},
  {label:'WhatsApp reminders',key:'reminders'},
  {label:'Learner progress tracking',key:'progress'},
];
const QUICK_PAY: {label:string;value:string}[] = [
  {label:'Free only',value:'R0 — only if free'},
  {label:'R199 / month',value:'R199'},
  {label:'R399 / month',value:'R399'},
  {label:'R699 / month',value:'R699'},
  {label:'R999+ / month',value:'R999+'},
];

type Form = {
  school:string; province:string; town:string; role:string; instructors:string; learnersPerMonth:string;
  studyNow:string[]; bookingNow:string; painPoints:string[];
  interest:number; featureRatings:Record<string,string>;
  pricingModel:string; payPerMonth:string; payPerLearner:string;
  trial:string; barriers:string[]; decisionMaker:string;
  signupFeature:string; contactName:string; contactEmail:string; contactPhone:string; consent:boolean;
  surveySource:'full'|'whatsapp'; wouldUse:string; mostWanted:string;
};
const blankForm = ():Form => ({
  school:'',province:'',town:'',role:'',instructors:'',learnersPerMonth:'',
  studyNow:[],bookingNow:'',painPoints:[],interest:0,featureRatings:{},
  pricingModel:'',payPerMonth:'',payPerLearner:'',trial:'',barriers:[],decisionMaker:'',
  signupFeature:'',contactName:'',contactEmail:'',contactPhone:'',consent:false,
  surveySource:'full',wouldUse:'',mostWanted:'',
});
type QuickForm = {
  school:string; town:string; learnersPerMonth:string; headache:string;
  wouldUse:string; interest:number; mostWanted:string; payPerMonth:string;
  contactName:string; contactPhone:string; consent:boolean;
};
const blankQuick = ():QuickForm => ({
  school:'',town:'',learnersPerMonth:'',headache:'',wouldUse:'',interest:0,
  mostWanted:'',payPerMonth:'',contactName:'',contactPhone:'',consent:false,
});
type ResponseRow = Form & { id:string; source:'live'|'sample'; submittedAt:string };

/* Clearly-labelled sample rows so the dashboard can be reviewed before real
   responses arrive. They are never written to the records API. */
const sample = (n:number,p:Partial<Form>):ResponseRow => ({
  ...blankForm(), id:`sample-${n}`, source:'sample', submittedAt:'Sample',
  school:`Sample school ${n}`, town:'', ...p,
} as ResponseRow);
const SAMPLES: ResponseRow[] = [
  sample(1,{province:'Gauteng',town:'Soweto',role:'Owner',instructors:'4–5',learnersPerMonth:'51–100',studyNow:['Printed K53 books','WhatsApp PDFs / voice notes'],bookingNow:'Phone calls / WhatsApp',painPoints:['Learners failing the theory test','No-shows & late cancellations','Chasing payments'],interest:5,featureRatings:{study:'Must-have',tests:'Must-have',booking:'Must-have',payments:'Nice to have',progress:'Must-have',questions:'Nice to have',reminders:'Must-have',reports:'Nice to have'},pricingModel:'Per learner',payPerMonth:'R399',payPerLearner:'R49',trial:'Immediately — put me on the pilot',barriers:['Learner data costs'],decisionMaker:'Yes',signupFeature:'Practice tests learners can do on cheap phones.'}),
  sample(2,{province:'Western Cape',town:'Bellville',role:'Owner',instructors:'2–3',learnersPerMonth:'26–50',studyNow:['In-person theory classes'],bookingNow:'Paper diary',painPoints:['Admin takes too much time','Tracking learner progress'],interest:4,featureRatings:{study:'Nice to have',tests:'Must-have',booking:'Must-have',payments:'Must-have',progress:'Must-have',questions:'Nice to have',reminders:'Must-have',reports:'Nice to have'},pricingModel:'Monthly flat fee',payPerMonth:'R699',payPerLearner:'R79',trial:'Within 1 month',barriers:['Training my staff'],decisionMaker:'Yes',signupFeature:'Online booking that stops double-bookings.'}),
  sample(3,{province:'KwaZulu-Natal',town:'Durban',role:'Manager',instructors:'6–10',learnersPerMonth:'More than 100',studyNow:['Printed K53 books','Other apps or websites'],bookingNow:'Spreadsheet',painPoints:['No-shows & late cancellations','Chasing payments','Finding new learners / marketing'],interest:5,featureRatings:{study:'Must-have',tests:'Must-have',booking:'Must-have',payments:'Must-have',progress:'Nice to have',questions:'Must-have',reminders:'Must-have',reports:'Must-have'},pricingModel:'Monthly flat fee',payPerMonth:'R999',payPerLearner:'R49',trial:'Immediately — put me on the pilot',barriers:['Nothing would stop me'],decisionMaker:'No — I would need to ask',signupFeature:'Payments upfront so no-shows cost the learner, not us.'}),
  sample(4,{province:'Eastern Cape',town:'Gqeberha',role:'Instructor',instructors:'Just me',learnersPerMonth:'11–25',studyNow:['WhatsApp PDFs / voice notes'],bookingNow:'Phone calls / WhatsApp',painPoints:['Learners failing the theory test','Finding new learners / marketing'],interest:4,featureRatings:{study:'Must-have',tests:'Must-have',booking:'Nice to have',payments:'Nice to have',progress:'Nice to have',questions:'Not needed',reminders:'Must-have',reports:'Not needed'},pricingModel:'Per learner',payPerMonth:'R199',payPerLearner:'R20',trial:'In 1–3 months',barriers:['Cost','Learners are not tech-savvy'],decisionMaker:'Yes',signupFeature:'K53 material in isiXhosa as well as English.'}),
  sample(5,{province:'Gauteng',town:'Pretoria',role:'Owner',instructors:'4–5',learnersPerMonth:'26–50',studyNow:['Other apps or websites'],bookingNow:'Booking software',painPoints:['Tracking learner progress','Admin takes too much time'],interest:3,featureRatings:{study:'Nice to have',tests:'Must-have',booking:'Nice to have',payments:'Nice to have',progress:'Must-have',questions:'Must-have',reminders:'Nice to have',reports:'Must-have'},pricingModel:'Per instructor',payPerMonth:'R399',payPerLearner:'R49',trial:'Later this year',barriers:['We already have a system','Trust / security concerns'],decisionMaker:'Yes',signupFeature:'Importing my existing learner list in one go.'}),
  sample(6,{province:'Limpopo',town:'Polokwane',role:'Owner',instructors:'2–3',learnersPerMonth:'11–25',studyNow:['Nothing — learners study on their own'],bookingNow:'Phone calls / WhatsApp',painPoints:['Learners failing the theory test','Chasing payments'],interest:5,featureRatings:{study:'Must-have',tests:'Must-have',booking:'Must-have',payments:'Nice to have',progress:'Must-have',questions:'Nice to have',reminders:'Must-have',reports:'Nice to have'},pricingModel:'Per learner',payPerMonth:'R199',payPerLearner:'R49',trial:'Within 1 month',barriers:['Learner data costs','Learners are not tech-savvy'],decisionMaker:'Yes',signupFeature:'Works well on low data.'}),
  sample(7,{province:'Mpumalanga',town:'Mbombela',role:'Admin',instructors:'4–5',learnersPerMonth:'51–100',studyNow:['Printed K53 books','In-person theory classes'],bookingNow:'Spreadsheet',painPoints:['Admin takes too much time','No-shows & late cancellations','Tracking learner progress'],interest:4,featureRatings:{study:'Nice to have',tests:'Must-have',booking:'Must-have',payments:'Must-have',progress:'Must-have',questions:'Nice to have',reminders:'Must-have',reports:'Must-have'},pricingModel:'Monthly flat fee',payPerMonth:'R699',payPerLearner:'R79',trial:'In 1–3 months',barriers:['Training my staff','Cost'],decisionMaker:'No — I would need to ask',signupFeature:'One dashboard for all instructors’ diaries.'}),
  sample(8,{province:'Free State',town:'Bloemfontein',role:'Owner',instructors:'2–3',learnersPerMonth:'1–10',studyNow:['Printed K53 books'],bookingNow:'Paper diary',painPoints:['Finding new learners / marketing'],interest:2,featureRatings:{study:'Nice to have',tests:'Nice to have',booking:'Not needed',payments:'Not needed',progress:'Nice to have',questions:'Not needed',reminders:'Nice to have',reports:'Not needed'},pricingModel:'Free, with commission on bookings',payPerMonth:'R0 — only if free',payPerLearner:'R0',trial:'Probably never',barriers:['Cost','Learners are not tech-savvy'],decisionMaker:'Yes',signupFeature:'Only if it brings me new learners.'}),
  sample(9,{province:'Western Cape',town:'Khayelitsha',role:'Manager',instructors:'6–10',learnersPerMonth:'51–100',studyNow:['WhatsApp PDFs / voice notes','In-person theory classes'],bookingNow:'Phone calls / WhatsApp',painPoints:['Learners failing the theory test','No-shows & late cancellations','Admin takes too much time'],interest:5,featureRatings:{study:'Must-have',tests:'Must-have',booking:'Must-have',payments:'Must-have',progress:'Must-have',questions:'Nice to have',reminders:'Must-have',reports:'Nice to have'},pricingModel:'Per learner',payPerMonth:'R699',payPerLearner:'R49',trial:'Immediately — put me on the pilot',barriers:['Learner data costs'],decisionMaker:'Yes',signupFeature:'WhatsApp reminders in the learner’s home language.'}),
];

/* ---------- records API ---------- */
async function api(action:string,args:Record<string,unknown>){
  const res = await fetch("/api/survey",{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,args})});
  let body:any = null;
  try{ body = await res.json(); }catch{ /* non-JSON */ }
  if(!res.ok || body?.error) throw new Error(body?.error || `Request failed (${res.status})`);
  return body?.data;
}
const COLLECTION = 'survey_responses';

/* ---------- small UI pieces ---------- */
function Card({selected,onClick,children}:{selected:boolean;onClick:()=>void;children:React.ReactNode}){
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-base font-medium transition active:scale-[.99]"
      style={{borderColor:selected?'var(--primary)':'var(--line)',background:selected?'var(--accent-soft)':'var(--surface)',color:'var(--ink)'}}>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2"
        style={{borderColor:selected?'var(--primary)':'var(--line)',background:selected?'var(--primary)':'transparent',color:'var(--primary-ink)'}}>
        {selected && <Check size={15} strokeWidth={3}/>}
      </span>
      <span className="[overflow-wrap:anywhere]">{children}</span>
    </button>
  );
}
/* Extra-large tap card for the WhatsApp short survey, in WhatsApp green. */
function QCard({selected,onClick,children}:{selected:boolean;onClick:()=>void;children:React.ReactNode}){
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className="flex min-h-[68px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg font-semibold transition active:scale-[.99]"
      style={{borderColor:selected?'var(--wa-dark)':'var(--line)',background:selected?'var(--wa-soft)':'var(--surface)',color:'var(--ink)'}}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2"
        style={{borderColor:selected?'var(--wa-dark)':'var(--line)',background:selected?'var(--wa)':'transparent',color:'#fff'}}>
        {selected && <Check size={17} strokeWidth={3.5}/>}
      </span>
      <span className="[overflow-wrap:anywhere]">{children}</span>
    </button>
  );
}
function QError({msg}:{msg?:string}){
  if(!msg) return null;
  return <p className="mt-2 flex items-center gap-1.5 text-base font-semibold" style={{color:'var(--danger)'}} role="alert"><TriangleAlert size={17}/> {msg}</p>;
}
function Question({title,hint,children}:{title:string;hint?:string;children:React.ReactNode}){
  return (
    <fieldset className="mt-8 first:mt-0">
      <legend className="font-display text-lg font-bold leading-snug sm:text-xl">{title}</legend>
      {hint && <p className="mt-1 text-sm" style={{color:'var(--muted)'}}>{hint}</p>}
      <div className="mt-3">{children}</div>
    </fieldset>
  );
}
const inputCls = "min-h-[56px] w-full rounded-2xl border-2 px-4 py-3 text-base outline-none";
const inputStyle = {borderColor:'var(--line)',background:'var(--surface)'} as React.CSSProperties;

function Bars({rows,total}:{rows:{label:string;count:number}[];total:number}){
  const max = Math.max(1,...rows.map(r=>r.count));
  return (
    <div className="space-y-3">
      {rows.map(r=>(
        <div key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium [overflow-wrap:anywhere]">{r.label}</span>
            <span className="font-mono2 shrink-0" style={{color:'var(--muted)'}}>{r.count} · {total?Math.round(r.count/total*100):0}%</span>
          </div>
          <div className="mt-1 h-3 overflow-hidden rounded-full" style={{background:'var(--surface2)'}}>
            <div className="bar-anim h-full rounded-full" style={{width:`${r.count/max*100}%`,background:'var(--grad)'}}/>
          </div>
        </div>
      ))}
    </div>
  );
}
function Panel({title,children}:{title:string;children:React.ReactNode}){
  return (
    <section className="rounded-3xl border p-5" style={{borderColor:'var(--line)',background:'var(--surface)'}}>
      <h2 className="font-display mb-4 text-lg font-bold">{title}</h2>{children}
    </section>
  );
}

/* ---------- app ---------- */
export default function App(){
  const [theme,setTheme] = useState<'light'|'dark'>('light');
  const [view,setView] = useState<'landing'|'survey'|'quick'|'thanks'|'dashboard'>('landing');
  const [step,setStep] = useState(0);
  const [form,setForm] = useState<Form>(blankForm);
  const [errors,setErrors] = useState<string[]>([]);
  const [live,setLive] = useState<ResponseRow[]>([]);
  const [loadError,setLoadError] = useState('');
  const [submitting,setSubmitting] = useState(false);
  const [submitError,setSubmitError] = useState('');
  const [lastInterest,setLastInterest] = useState(0);
  const [demoPick,setDemoPick] = useState('');
  const [lastChannel,setLastChannel] = useState<'full'|'whatsapp'>('full');
  const [qform,setQform] = useState<QuickForm>(blankQuick);
  const [qstep,setQstep] = useState(0);
  const [qerrors,setQerrors] = useState<Record<string,string>>({});
  const [qSubmitting,setQSubmitting] = useState(false);
  const [qSubmitError,setQSubmitError] = useState('');
  const idemKey = useRef(`survey-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const qIdemKey = useRef(`whatsapp-${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const load = async () => {
    try{
      const data = await api("records.list",{collection:COLLECTION});
      const rows:ResponseRow[] = (data?.records ?? []).map((r:any)=>({
        ...blankForm(), ...(r.value||{}), id:r.id, source:'live' as const,
        submittedAt:(r.value?.submittedAt || r.created_at || '').slice(0,10),
      }));
      setLive(rows); setLoadError('');
    }catch{
      setLoadError('Live responses could not be loaded right now — showing sample responses only.');
    }
  };
  useEffect(()=>{ load(); },[]);

  const all = useMemo(()=>[...live,...SAMPLES],[live]);
  const set = (patch:Partial<Form>)=>{ setForm(f=>({...f,...patch})); setErrors([]); };
  const toggle = (key:'studyNow'|'painPoints'|'barriers',val:string)=>{
    const cur = form[key];
    let next = cur.includes(val) ? cur.filter(v=>v!==val) : [...cur,val];
    if(key==='barriers'){
      if(val==='Nothing would stop me' && !cur.includes(val)) next=['Nothing would stop me'];
      else next = next.filter(v=>v!=='Nothing would stop me');
    }
    set({[key]:next} as Partial<Form>);
  };

  const validate = (s:number):string[] => {
    const e:string[] = [];
    if(s===0){
      if(!form.province) e.push('Choose your province.');
      if(!form.town.trim()) e.push('Add your town or city.');
      if(!form.role) e.push('Choose your role.');
      if(!form.instructors) e.push('Choose how many instructors you have.');
      if(!form.learnersPerMonth) e.push('Choose how many learners you take per month.');
    }
    if(s===1){
      if(!form.studyNow.length) e.push('Choose at least one way learners study now.');
      if(!form.bookingNow) e.push('Choose how bookings are managed.');
      if(!form.painPoints.length) e.push('Choose at least one pain point.');
    }
    if(s===2){
      if(!form.interest) e.push('Give your overall interest score.');
      const missing = FEATURES.filter(f=>!form.featureRatings[f.key]);
      if(missing.length) e.push(`Rate every feature — still to rate: ${missing.map(f=>f.label).join(', ')}.`);
    }
    if(s===3){
      if(!form.pricingModel) e.push('Choose a pricing model.');
      if(!form.payPerMonth) e.push('Choose a monthly amount.');
      if(!form.payPerLearner) e.push('Choose a per-learner amount.');
    }
    if(s===4){
      if(!form.trial) e.push('Choose how soon you would trial it.');
      if(!form.barriers.length) e.push('Choose what might stop you (or “Nothing would stop me”).');
      if(!form.decisionMaker) e.push('Tell us if you make the buying decision.');
    }
    if(s===5){
      if(form.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) e.push('That email address does not look complete.');
      if(form.consent && !form.contactName.trim()) e.push('Add your name so we know who to invite.');
      if(form.consent && !form.contactEmail.trim() && !form.contactPhone.trim()) e.push('Add an email or WhatsApp number for the pilot invite.');
    }
    return e;
  };

  const next = () => {
    const e = validate(step);
    if(e.length){ setErrors(e); window.scrollTo({top:0,behavior:'smooth'}); return; }
    setErrors([]); setStep(s=>Math.min(5,s+1)); window.scrollTo({top:0});
  };

  const submit = async () => {
    const e = validate(5);
    if(e.length){ setErrors(e); return; }
    setSubmitting(true); setSubmitError('');
    try{
      const value = {...form, submittedAt:new Date().toISOString()};
      const rec = await api("records.create",{collection:COLLECTION,value,idempotency_key:idemKey.current});
      setLive(prev=>[{...form,id:rec?.id ?? `live-${Date.now()}`,source:'live',submittedAt:value.submittedAt.slice(0,10)},...prev.filter(r=>r.id!==rec?.id)]);
      setLastInterest(form.interest); setLastChannel('full');
      setView('thanks'); window.scrollTo({top:0});
    }catch(err){
      setSubmitError(`Your response could not be saved (${err instanceof Error?err.message:'network error'}). Nothing was submitted — please try again.`);
    }finally{ setSubmitting(false); }
  };

  const startAgain = () => {
    setForm(blankForm()); setStep(0); setErrors([]); setSubmitError('');
    idemKey.current = `survey-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setView('survey'); window.scrollTo({top:0});
  };

  /* ---------- quick WhatsApp survey ---------- */
  const setQ = (patch:Partial<QuickForm>)=>{
    setQform(f=>({...f,...patch}));
    setQerrors(prev=>{ const n={...prev}; Object.keys(patch).forEach(k=>delete n[k]); return n; });
  };
  const startQuick = () => {
    setQform(blankQuick()); setQstep(0); setQerrors({}); setQSubmitError('');
    qIdemKey.current = `whatsapp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setView('quick'); window.scrollTo({top:0});
  };
  const validateQuick = (s:number):Record<string,string> => {
    const e:Record<string,string> = {};
    if(s===0){
      if(!qform.town.trim()) e.town = 'Please add your town or city.';
      if(!qform.learnersPerMonth) e.learnersPerMonth = 'Tap roughly how many learners you take each month.';
      if(!qform.headache) e.headache = 'Tap your biggest headache right now.';
      if(!qform.wouldUse) e.wouldUse = 'Tap Yes, Maybe or No.';
      if(!qform.interest) e.interest = 'Tap a number from 1 to 5.';
    }else{
      if(!qform.mostWanted) e.mostWanted = 'Tap the one feature you want most.';
      if(!qform.payPerMonth) e.payPerMonth = 'Tap what you would pay per month.';
      if(qform.consent && !qform.contactName.trim()) e.contactName = 'Add your name so we know who to invite.';
      if(qform.consent && qform.contactPhone.replace(/\D/g,'').length<9) e.contactPhone = 'Add a WhatsApp number we can reach you on.';
      if(!qform.consent && (qform.contactName.trim() || qform.contactPhone.trim()))
        e.consent = 'Tick this box so we may WhatsApp you about the free pilot — or clear your name and number.';
    }
    return e;
  };
  const quickNext = () => {
    const e = validateQuick(0);
    if(Object.keys(e).length){ setQerrors(e); window.scrollTo({top:0,behavior:'smooth'}); return; }
    setQerrors({}); setQstep(1); window.scrollTo({top:0});
  };
  const submitQuick = async () => {
    const e = validateQuick(1);
    if(Object.keys(e).length){ setQerrors(e); window.scrollTo({top:0,behavior:'smooth'}); return; }
    setQSubmitting(true); setQSubmitError('');
    const headache = QUICK_HEADACHES.find(h=>h.label===qform.headache);
    const feature = QUICK_FEATURES.find(f=>f.label===qform.mostWanted);
    const value:Form = {
      ...blankForm(),
      school:qform.school.trim(), town:qform.town.trim(),
      learnersPerMonth:qform.learnersPerMonth,
      painPoints:headache?[headache.pain]:[],
      interest:qform.interest, wouldUse:qform.wouldUse,
      featureRatings:feature?{[feature.key]:'Must-have'}:{},
      mostWanted:qform.mostWanted, payPerMonth:qform.payPerMonth,
      contactName:qform.contactName.trim(), contactPhone:qform.contactPhone.trim(),
      consent:qform.consent, surveySource:'whatsapp',
    };
    try{
      const payload = {...value, submittedAt:new Date().toISOString()};
      const rec = await api("records.create",{collection:COLLECTION,value:payload,idempotency_key:qIdemKey.current});
      setLive(prev=>[{...value,id:rec?.id ?? `live-${Date.now()}`,source:'live' as const,submittedAt:payload.submittedAt.slice(0,10)},...prev.filter(r=>r.id!==rec?.id)]);
      setLastInterest(qform.interest); setLastChannel('whatsapp');
      setView('thanks'); window.scrollTo({top:0});
    }catch(err){
      setQSubmitError(`Your answers could not be saved (${err instanceof Error?err.message:'network error'}). Nothing was submitted — please tap Submit again.`);
    }finally{ setQSubmitting(false); }
  };

  const exportCsv = () => {
    const head = ['Source','Survey source','Submitted','School','Province','Town','Role','Instructors','Learners/month','Study now','Bookings now','Pain points','Would use portal','Most wanted feature','Interest (1-5)',
      ...FEATURES.map(f=>f.label),'Pricing model','Pay per month','Pay per learner','Trial timeline','Barriers','Decision maker','Sign-up feature','Contact name','Contact email','Contact phone','Consent to contact'];
    const esc = (v:unknown)=>`"${String(v??'').replace(/"/g,'""')}"`;
    const lines = all.map(r=>[r.source,r.surveySource==='whatsapp'?'WhatsApp Short':'Full Survey',r.submittedAt,r.school,r.province,r.town,r.role,r.instructors,r.learnersPerMonth,r.studyNow.join('; '),r.bookingNow,r.painPoints.join('; '),r.wouldUse||'',r.mostWanted||'',r.interest,
      ...FEATURES.map(f=>r.featureRatings[f.key]||''),r.pricingModel,r.payPerMonth,r.payPerLearner,r.trial,r.barriers.join('; '),r.decisionMaker,r.signupFeature,r.contactName,r.contactEmail,r.contactPhone,r.consent?'Yes':'No'].map(esc).join(','));
    const blob = new Blob([[head.map(esc).join(','),...lines].join('\n')],{type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download='driving-school-survey-responses.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  /* stats */
  const stats = useMemo(()=>{
    const n = all.length;
    const interested = all.filter(r=>r.interest>=4).length;
    const avg = n ? all.reduce((s,r)=>s+r.interest,0)/n : 0;
    const countBy = (vals:string[],pick:(r:ResponseRow)=>string[]) =>
      vals.map(v=>({label:v,count:all.filter(r=>pick(r).includes(v)).length}));
    const featureDemand = FEATURES.map(f=>({
      label:f.label,
      count:all.filter(r=>r.featureRatings[f.key]==='Must-have').length,
      score:all.reduce((s,r)=>s+(r.featureRatings[f.key]==='Must-have'?2:r.featureRatings[f.key]==='Nice to have'?1:0),0),
    })).sort((a,b)=>b.score-a.score);
    return {n,interested,avg,featureDemand,
      /* WhatsApp "R999+" counts in the R999 bucket. */
      payMonth:PAY_MONTH.map(v=>({label:v,count:all.filter(r=>r.payPerMonth===v||(v==='R999'&&r.payPerMonth==='R999+')).length})),
      pricing:countBy(PRICING_MODELS,r=>[r.pricingModel]),
      pain:countBy(PAIN_POINTS,r=>r.painPoints).sort((a,b)=>b.count-a.count),
      province:countBy(PROVINCES,r=>[r.province]).filter(r=>r.count>0).sort((a,b)=>b.count-a.count),
      trial:countBy(TRIAL,r=>[r.trial]),
      barriers:countBy(BARRIERS,r=>r.barriers).sort((a,b)=>b.count-a.count),
    };
  },[all]);

  const interestLabel = (i:number)=>['','Not for us','Probably not','Maybe','Keen','Very keen — sign us up'][i]||'';

  return (
    <div data-safe-area-inset-root data-theme={theme} className="min-h-screen overflow-x-clip"
      style={{boxSizing:'border-box',paddingTop:'var(--safe-area-inset-top)',background:'var(--bg)',color:'var(--ink)'}}>

      <header data-safe-area-sticky-top className="sticky z-20 border-b backdrop-blur"
        style={{top:'var(--safe-area-inset-top)',borderColor:'var(--line)',background:'color-mix(in srgb, var(--bg) 88%, transparent)'}}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
          <button onClick={()=>setView('landing')} className="flex min-h-[44px] items-center gap-2 text-left">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{background:'var(--grad)'}}><CarFront size={20}/></span>
            <span className="font-display text-sm font-extrabold leading-tight">Learners Licence Portal<br/><span className="font-mono2 text-[11px] font-medium uppercase tracking-wider" style={{color:'var(--muted)'}}>Market research</span></span>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={()=>{setView('dashboard');window.scrollTo({top:0});}}
              className="flex min-h-[44px] items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold"
              style={{borderColor:'var(--line)',background:'var(--surface)'}}><BarChart3 size={17}/> Results</button>
            <button onClick={()=>setTheme(t=>t==='light'?'dark':'light')} aria-label="Switch colour theme"
              className="flex h-11 w-11 items-center justify-center rounded-full border-2"
              style={{borderColor:'var(--line)',background:'var(--surface)'}}>{theme==='light'?<Moon size={18}/>:<Sun size={18}/>}</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        {view==='landing' && (
          <div className="step-in">
            <div className="grid items-center gap-8 pt-8 lg:grid-cols-[1.15fr_.85fr] lg:pt-14">
              <div>
                <h1 className="font-display text-[clamp(2.1rem,7vw,4rem)] font-black leading-[1.02] tracking-tight">
                  Would your driving school use a <span style={{background:'var(--grad)',WebkitBackgroundClip:'text',backgroundClip:'text',color:'transparent'}}>learners licence portal</span>?
                </h1>
                <p className="mt-5 max-w-xl text-lg leading-relaxed" style={{color:'var(--muted)'}}>
                  We’re building one place for your learners to study K53 material, write practice tests,
                  and book and pay for lessons — while you track every result. Before we build it,
                  we want to hear from the schools who would actually use it.
                </p>
                <div className="mt-7 grid max-w-xl gap-3">
                  <button onClick={startQuick}
                    className="flex min-h-[76px] w-full items-center gap-3 rounded-3xl px-5 py-3 text-left text-white shadow-lg transition active:scale-[.98]"
                    style={{background:'var(--wa-dark)'}}>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full" style={{background:'var(--wa)'}}><MessageCircle size={26}/></span>
                    <span className="min-w-0 flex-1">
                      <span className="font-display block text-lg font-extrabold leading-tight sm:text-xl">Quick WhatsApp Survey (1 minute)</span>
                      <span className="block text-sm font-medium opacity-90">Short version made for sharing on WhatsApp — 7 quick taps</span>
                    </span>
                    <ArrowRight size={22} className="shrink-0"/>
                  </button>
                  <button onClick={()=>{setView('survey');setStep(0);window.scrollTo({top:0});}}
                    className="flex min-h-[76px] w-full items-center gap-3 rounded-3xl border-2 px-5 py-3 text-left transition active:scale-[.98]"
                    style={{borderColor:'var(--line)',background:'var(--surface)'}}>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white" style={{background:'var(--grad)'}}><ClipboardCheck size={24}/></span>
                    <span className="min-w-0 flex-1">
                      <span className="font-display block text-lg font-extrabold leading-tight sm:text-xl">Full Survey (~3 min)</span>
                      <span className="block text-sm font-medium" style={{color:'var(--muted)'}}>6 short sections — the complete picture</span>
                    </span>
                    <ArrowRight size={22} className="shrink-0"/>
                  </button>
                  <button onClick={()=>setView('dashboard')}
                    className="flex min-h-[52px] items-center justify-center gap-2 rounded-full text-base font-semibold"
                    style={{color:'var(--muted)'}}><BarChart3 size={19}/> View results dashboard</button>
                </div>
                <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-medium" style={{color:'var(--muted)'}}>
                  <span className="flex items-center gap-1.5"><Clock3 size={16}/> 1 or 3 minutes — your choice</span>
                  <span>{stats.n} responses so far ({live.length} live + {SAMPLES.length} sample)</span>
                </p>
              </div>

              {/* portal preview */}
              <div className="rounded-[28px] border p-5 shadow-xl" style={{borderColor:'var(--line)',background:'var(--surface)'}}>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono2 text-xs font-semibold uppercase tracking-wider" style={{color:'var(--muted)'}}>Portal preview · K53 practice test</p>
                  <span className="rounded-full px-2.5 py-1 text-xs font-bold" style={{background:'var(--accent-soft)'}}>Q 7 / 20</span>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full" style={{background:'var(--surface2)'}}>
                  <div className="h-full rounded-full" style={{width:'35%',background:'var(--grad)'}}/>
                </div>
                <p className="font-display mt-5 text-xl font-bold leading-snug">At a four-way stop, who may proceed first?</p>
                <div className="mt-4 space-y-2.5">
                  {['The biggest vehicle','The driver who stopped first','The driver on the widest road'].map(opt=>{
                    const picked = demoPick===opt, correct = opt==='The driver who stopped first';
                    return (
                      <button key={opt} onClick={()=>setDemoPick(opt)}
                        className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-2.5 text-left font-medium"
                        style={{borderColor:picked?(correct?'var(--primary)':'var(--danger)'):'var(--line)',
                                background:picked?(correct?'var(--accent-soft)':'var(--surface2)'):'var(--surface)'}}>
                        {opt}{picked && (correct?<BadgeCheck size={20} style={{color:'var(--primary)'}}/>:<TriangleAlert size={20} style={{color:'var(--danger)'}}/>)}
                      </button>
                    );
                  })}
                </div>
                {demoPick && (
                  <p className="mt-4 text-sm font-semibold" style={{color:demoPick==='The driver who stopped first'?'var(--primary)':'var(--danger)'}}>
                    {demoPick==='The driver who stopped first'
                      ? 'Correct — that result lands on the learner’s profile for you to see.'
                      : 'Not quite — first to stop, first to go. Learners see why, then retry.'}
                  </p>
                )}
                <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                  {[['82%','avg. test score'],['Thu 14:00','next lesson'],['Paid','lesson fee']].map(([v,l])=>(
                    <div key={l} className="rounded-2xl px-2 py-3" style={{background:'var(--surface2)'}}>
                      <p className="font-display text-base font-extrabold">{v}</p>
                      <p className="text-[11px] font-medium" style={{color:'var(--muted)'}}>{l}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {icon:BookOpen,t:'K53 study material',d:'Road signs, rules of the road and vehicle controls, ready on any phone.'},
                {icon:ClipboardCheck,t:'Practice tests & results',d:'Multiple-choice tests learners repeat until they are test-ready.'},
                {icon:CalendarCheck,t:'Book & pay for lessons',d:'Learners book slots and pay upfront — fewer no-shows, less chasing.'},
                {icon:Users,t:'Learner accounts & admin',d:'You create learner accounts, manage questions and view every result.'},
              ].map(f=>(
                <article key={f.t} className="rounded-3xl border p-5" style={{borderColor:'var(--line)',background:'var(--surface)'}}>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl text-white" style={{background:'var(--grad)'}}><f.icon size={21}/></span>
                  <h2 className="font-display mt-4 text-lg font-bold leading-snug">{f.t}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed" style={{color:'var(--muted)'}}>{f.d}</p>
                </article>
              ))}
            </div>
          </div>
        )}

        {view==='survey' && (
          <div className="mx-auto max-w-3xl pt-6 sm:pt-10">
            <div className="flex items-end justify-between gap-4">
              <p className="font-mono2 text-xs font-semibold uppercase tracking-wider" style={{color:'var(--muted)'}}>Section {step+1} of 6</p>
              <p className="font-mono2 text-xs" style={{color:'var(--muted)'}}>{Math.round(step/6*100)}% done</p>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full" style={{background:'var(--surface2)'}} role="progressbar" aria-valuenow={step+1} aria-valuemin={1} aria-valuemax={6}>
              <div className="h-full rounded-full transition-all duration-500" style={{width:`${(step+1)/6*100}%`,background:'var(--grad)'}}/>
            </div>

            <div key={step} className="step-in mt-7 rounded-[28px] border p-5 sm:p-8" style={{borderColor:'var(--line)',background:'var(--surface)'}}>
              <h1 className="font-display text-[clamp(1.6rem,5vw,2.3rem)] font-black leading-tight">{STEPS[step]}</h1>

              {errors.length>0 && (
                <div className="mt-5 rounded-2xl border-2 p-4" style={{borderColor:'var(--danger)',background:'var(--surface2)'}} role="alert">
                  <p className="flex items-center gap-2 font-bold" style={{color:'var(--danger)'}}><TriangleAlert size={18}/> Almost there</p>
                  <ul className="mt-1 list-disc pl-5 text-sm">{errors.map(e=><li key={e}>{e}</li>)}</ul>
                </div>
              )}

              <div className="mt-7">
              {step===0 && <>
                <Question title="Driving school name" hint="Optional — leave blank if you prefer.">
                  <input className={inputCls} style={inputStyle} value={form.school} onChange={e=>set({school:e.target.value})} placeholder="e.g. Sunrise Driving School" autoComplete="organization"/>
                </Question>
                <Question title="Province">
                  <select className={inputCls} style={inputStyle} value={form.province} onChange={e=>set({province:e.target.value})} aria-label="Province">
                    <option value="">Choose your province…</option>
                    {PROVINCES.map(p=><option key={p} value={p}>{p}</option>)}
                  </select>
                </Question>
                <Question title="Town or city">
                  <input className={inputCls} style={inputStyle} value={form.town} onChange={e=>set({town:e.target.value})} placeholder="e.g. Polokwane"/>
                </Question>
                <Question title="Your role at the school">
                  <div className="grid gap-2.5 sm:grid-cols-2">{ROLES.map(r=><Card key={r} selected={form.role===r} onClick={()=>set({role:r})}>{r}</Card>)}</div>
                </Question>
                <Question title="How many instructors?">
                  <div className="grid gap-2.5 sm:grid-cols-2">{INSTRUCTORS.map(r=><Card key={r} selected={form.instructors===r} onClick={()=>set({instructors:r})}>{r}</Card>)}</div>
                </Question>
                <Question title="Learners per month" hint="Roughly, across the whole school.">
                  <div className="grid gap-2.5 sm:grid-cols-2">{LEARNERS.map(r=><Card key={r} selected={form.learnersPerMonth===r} onClick={()=>set({learnersPerMonth:r})}>{r} learners</Card>)}</div>
                </Question>
              </>}

              {step===1 && <>
                <Question title="How do your learners study for the K53 test now?" hint="Choose all that apply.">
                  <div className="grid gap-2.5">{STUDY_NOW.map(r=><Card key={r} selected={form.studyNow.includes(r)} onClick={()=>toggle('studyNow',r)}>{r}</Card>)}</div>
                </Question>
                <Question title="How are lesson bookings managed?">
                  <div className="grid gap-2.5 sm:grid-cols-2">{BOOKING_NOW.map(r=><Card key={r} selected={form.bookingNow===r} onClick={()=>set({bookingNow:r})}>{r}</Card>)}</div>
                </Question>
                <Question title="Your biggest pain points" hint="Choose all that apply — be honest, this shapes what we build first.">
                  <div className="grid gap-2.5">{PAIN_POINTS.map(r=><Card key={r} selected={form.painPoints.includes(r)} onClick={()=>toggle('painPoints',r)}>{r}</Card>)}</div>
                </Question>
              </>}

              {step===2 && <>
                <Question title="Overall, how interested is your school in using this portal?" hint="1 = not for us, 5 = sign us up.">
                  <div className="grid grid-cols-5 gap-2">
                    {[1,2,3,4,5].map(n=>(
                      <button key={n} type="button" onClick={()=>set({interest:n})} aria-pressed={form.interest===n}
                        className="min-h-[64px] rounded-2xl border-2 font-display text-2xl font-black transition active:scale-95"
                        style={{borderColor:form.interest===n?'var(--primary)':'var(--line)',
                                background:form.interest===n?'var(--grad)':'var(--surface)',
                                color:form.interest===n?'#fff':'var(--ink)'}}>{n}</button>
                    ))}
                  </div>
                  {form.interest>0 && <p className="mt-3 font-semibold" style={{color:'var(--primary)'}}>{form.interest}/5 — {interestLabel(form.interest)}</p>}
                </Question>
                <Question title="Rate each feature" hint="Must-have, nice to have, or not needed for your school.">
                  <div className="space-y-4">
                    {FEATURES.map(f=>(
                      <div key={f.key} className="rounded-2xl border p-4" style={{borderColor:'var(--line)',background:'var(--bg)'}}>
                        <p className="font-display font-bold">{f.label}</p>
                        <p className="text-sm" style={{color:'var(--muted)'}}>{f.hint}</p>
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          {RATINGS.map(r=>{
                            const sel = form.featureRatings[f.key]===r;
                            return (
                              <button key={r} type="button" aria-pressed={sel}
                                onClick={()=>set({featureRatings:{...form.featureRatings,[f.key]:r}})}
                                className="min-h-[52px] rounded-xl border-2 px-1 text-sm font-bold leading-tight transition active:scale-[.97]"
                                style={{borderColor:sel?'var(--primary)':'var(--line)',background:sel?'var(--accent-soft)':'var(--surface)'}}>{r}</button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </Question>
              </>}

              {step===3 && <>
                <Question title="Which pricing model suits your school best?">
                  <div className="grid gap-2.5 sm:grid-cols-2">{PRICING_MODELS.map(r=><Card key={r} selected={form.pricingModel===r} onClick={()=>set({pricingModel:r})}>{r}</Card>)}</div>
                </Question>
                <Question title="What would you pay per month, in total?" hint="For the whole school, all instructors included.">
                  <div className="grid gap-2.5 sm:grid-cols-2">{PAY_MONTH.map(r=><Card key={r} selected={form.payPerMonth===r} onClick={()=>set({payPerMonth:r})}>{r}{r.startsWith('R')&&r.length<8?' / month':''}</Card>)}</div>
                </Question>
                <Question title="Or, what would you pay per learner?" hint="Once-off per learner who gets a portal account.">
                  <div className="grid gap-2.5 sm:grid-cols-3">{PAY_LEARNER.map(r=><Card key={r} selected={form.payPerLearner===r} onClick={()=>set({payPerLearner:r})}>{r} / learner</Card>)}</div>
                </Question>
              </>}

              {step===4 && <>
                <Question title="If it launched tomorrow, how soon would you trial it?">
                  <div className="grid gap-2.5">{TRIAL.map(r=><Card key={r} selected={form.trial===r} onClick={()=>set({trial:r})}>{r}</Card>)}</div>
                </Question>
                <Question title="What might stop you from using it?" hint="Choose all that apply.">
                  <div className="grid gap-2.5 sm:grid-cols-2">{BARRIERS.map(r=><Card key={r} selected={form.barriers.includes(r)} onClick={()=>toggle('barriers',r)}>{r}</Card>)}</div>
                </Question>
                <Question title="Are you the person who decides on buying something like this?">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {['Yes','No — I would need to ask'].map(r=><Card key={r} selected={form.decisionMaker===r} onClick={()=>set({decisionMaker:r})}>{r}</Card>)}
                  </div>
                </Question>
              </>}

              {step===5 && <>
                <Question title="What one feature would make you sign up immediately?" hint="Optional, but this is the answer we read first.">
                  <textarea className={inputCls} style={inputStyle} rows={4} value={form.signupFeature}
                    onChange={e=>set({signupFeature:e.target.value})} placeholder="e.g. Learners booking and paying without phoning us…"/>
                </Question>
                <Question title="Want an invite to the pilot?" hint="Optional. Anyone with this survey link can view the results dashboard, so only add details you are happy to share there.">
                  <div className="space-y-3">
                    <input className={inputCls} style={inputStyle} value={form.contactName} onChange={e=>set({contactName:e.target.value})} placeholder="Your name" autoComplete="name"/>
                    <input className={inputCls} style={inputStyle} value={form.contactEmail} onChange={e=>set({contactEmail:e.target.value})} placeholder="Email address" type="email" autoComplete="email"/>
                    <input className={inputCls} style={inputStyle} value={form.contactPhone} onChange={e=>set({contactPhone:e.target.value})} placeholder="Phone / WhatsApp (e.g. 082 123 4567)" type="tel" autoComplete="tel"/>
                    <Card selected={form.consent} onClick={()=>set({consent:!form.consent})}>
                      Yes, contact me about the pilot and launch.
                    </Card>
                  </div>
                </Question>
                {submitError && (
                  <div className="mt-6 rounded-2xl border-2 p-4 font-medium" style={{borderColor:'var(--danger)',background:'var(--surface2)'}} role="alert">{submitError}</div>
                )}
              </>}
              </div>

              <div className="mt-10 flex flex-wrap gap-3">
                <button onClick={()=>{ if(step===0){setView('landing');} else {setStep(s=>s-1);setErrors([]);} window.scrollTo({top:0}); }}
                  className="flex min-h-[58px] items-center gap-2 rounded-full border-2 px-6 font-semibold"
                  style={{borderColor:'var(--line)',background:'var(--surface)'}}><ArrowLeft size={18}/> Back</button>
                {step<5 ? (
                  <button onClick={next} className="ml-auto flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-full px-7 text-lg font-bold text-white transition active:scale-[.98] sm:flex-none"
                    style={{background:'var(--grad)'}}>Next <ArrowRight size={19}/></button>
                ) : (
                  <button onClick={submit} disabled={submitting}
                    className="ml-auto flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-full px-7 text-lg font-bold text-white transition active:scale-[.98] disabled:opacity-60 sm:flex-none"
                    style={{background:'var(--grad)'}}>{submitting?'Saving…':'Submit response'} <Check size={19}/></button>
                )}
              </div>
            </div>
          </div>
        )}

        {view==='quick' && (
          <div className="mx-auto max-w-2xl pt-6 sm:pt-10">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white" style={{background:'var(--wa)'}}><MessageCircle size={26}/></span>
              <div className="min-w-0">
                <h1 className="font-display text-[clamp(1.5rem,6vw,2.2rem)] font-black leading-tight">Quick WhatsApp Survey</h1>
                <p className="flex items-center gap-1.5 text-sm font-semibold" style={{color:'var(--wa-ink)'}}><Zap size={15}/> About 1 minute · Screen {qstep+1} of 2</p>
              </div>
            </div>
            <div className="mt-4 h-3 overflow-hidden rounded-full" style={{background:'var(--surface2)'}} role="progressbar" aria-valuenow={qstep+1} aria-valuemin={1} aria-valuemax={2} aria-label="Quick survey progress">
              <div className="h-full rounded-full transition-all duration-500" style={{width:qstep===0?'50%':'100%',background:'var(--wa)'}}/>
            </div>

            <div key={qstep} className="step-in mt-6 rounded-[28px] border-2 p-5 sm:p-7" style={{borderColor:'var(--wa)',background:'var(--surface)'}}>
              {qstep===0 && <>
                <Question title="Your driving school" hint="School name is optional.">
                  <div className="space-y-3">
                    <input className={`${inputCls} min-h-[64px] text-lg`} style={inputStyle} value={qform.school}
                      onChange={e=>setQ({school:e.target.value})} placeholder="School name (optional)" autoComplete="organization"/>
                    <input className={`${inputCls} min-h-[64px] text-lg`} style={inputStyle} value={qform.town}
                      onChange={e=>setQ({town:e.target.value})} placeholder="Town or city" aria-label="Town or city"/>
                  </div>
                  <QError msg={qerrors.town}/>
                </Question>
                <Question title="Learners per month?">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {QUICK_LEARNERS.map(r=><QCard key={r} selected={qform.learnersPerMonth===r} onClick={()=>setQ({learnersPerMonth:r})}>{r} learners</QCard>)}
                  </div>
                  <QError msg={qerrors.learnersPerMonth}/>
                </Question>
                <Question title="Biggest headache right now?">
                  <div className="grid gap-2.5">
                    {QUICK_HEADACHES.map(h=><QCard key={h.label} selected={qform.headache===h.label} onClick={()=>setQ({headache:h.label})}>{h.label}</QCard>)}
                  </div>
                  <QError msg={qerrors.headache}/>
                </Question>
                <Question title="Would you use a learners licence portal?" hint="K53 study material + practice tests + online booking & payments, in one place.">
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {QUICK_WOULD_USE.map(r=><QCard key={r} selected={qform.wouldUse===r} onClick={()=>setQ({wouldUse:r})}>{r}</QCard>)}
                  </div>
                  <QError msg={qerrors.wouldUse}/>
                  <p className="font-display mt-6 text-lg font-bold">How keen are you? <span className="text-sm font-medium" style={{color:'var(--muted)'}}>1 = not for us · 5 = sign us up</span></p>
                  <div className="mt-3 grid grid-cols-5 gap-2">
                    {[1,2,3,4,5].map(n=>(
                      <button key={n} type="button" onClick={()=>setQ({interest:n})} aria-pressed={qform.interest===n} aria-label={`Interest ${n} of 5`}
                        className="min-h-[72px] rounded-2xl border-2 font-display text-3xl font-black transition active:scale-95"
                        style={{borderColor:qform.interest===n?'var(--wa-dark)':'var(--line)',
                                background:qform.interest===n?'var(--wa)':'var(--surface)',
                                color:qform.interest===n?'#fff':'var(--ink)'}}>{n}</button>
                    ))}
                  </div>
                  {qform.interest>0 && <p className="mt-3 text-lg font-bold" style={{color:'var(--wa-ink)'}}>{qform.interest}/5 — {interestLabel(qform.interest)}</p>}
                  <QError msg={qerrors.interest}/>
                </Question>
              </>}

              {qstep===1 && <>
                <Question title="Most wanted feature?">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {QUICK_FEATURES.map(f=><QCard key={f.key} selected={qform.mostWanted===f.label} onClick={()=>setQ({mostWanted:f.label})}>{f.label}</QCard>)}
                  </div>
                  <QError msg={qerrors.mostWanted}/>
                </Question>
                <Question title="What would you pay per month?" hint="For the whole school.">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {QUICK_PAY.map(p=><QCard key={p.value} selected={qform.payPerMonth===p.value} onClick={()=>setQ({payPerMonth:p.value})}>{p.label}</QCard>)}
                  </div>
                  <QError msg={qerrors.payPerMonth}/>
                </Question>
                <Question title="Want a free pilot?" hint="Optional. Anyone with this survey link can view the results dashboard, so only add details you are happy to share there.">
                  <div className="space-y-3">
                    <input className={`${inputCls} min-h-[64px] text-lg`} style={inputStyle} value={qform.contactName}
                      onChange={e=>setQ({contactName:e.target.value})} placeholder="Your name" autoComplete="name"/>
                    <QError msg={qerrors.contactName}/>
                    <input className={`${inputCls} min-h-[64px] text-lg`} style={inputStyle} value={qform.contactPhone}
                      onChange={e=>setQ({contactPhone:e.target.value})} placeholder="WhatsApp number (e.g. 082 123 4567)" type="tel" autoComplete="tel"/>
                    <QError msg={qerrors.contactPhone}/>
                    <QCard selected={qform.consent} onClick={()=>setQ({consent:!qform.consent})}>
                      Yes, WhatsApp me about the free pilot.
                    </QCard>
                    <QError msg={qerrors.consent}/>
                  </div>
                </Question>
                {qSubmitError && (
                  <div className="mt-6 rounded-2xl border-2 p-4 font-medium" style={{borderColor:'var(--danger)',background:'var(--surface2)'}} role="alert">{qSubmitError}</div>
                )}
              </>}
            </div>

            <div className="sticky bottom-3 z-10 mt-5 flex gap-3 rounded-[28px] border p-3 shadow-xl"
              style={{borderColor:'var(--line)',background:'var(--surface)'}}>
              <button onClick={()=>{ if(qstep===0){setView('landing');} else {setQstep(0);setQerrors({});} window.scrollTo({top:0}); }}
                className="flex min-h-[64px] items-center gap-2 rounded-full border-2 px-5 text-lg font-semibold"
                style={{borderColor:'var(--line)',background:'var(--surface)'}}><ArrowLeft size={20}/> Back</button>
              {qstep===0 ? (
                <button onClick={quickNext}
                  className="flex min-h-[64px] flex-1 items-center justify-center gap-2 rounded-full px-6 text-xl font-extrabold text-white transition active:scale-[.98]"
                  style={{background:'var(--wa-dark)'}}>Next <ArrowRight size={22}/></button>
              ) : (
                <button onClick={submitQuick} disabled={qSubmitting}
                  className="flex min-h-[64px] flex-1 items-center justify-center gap-2 rounded-full px-6 text-xl font-extrabold text-white transition active:scale-[.98] disabled:opacity-60"
                  style={{background:'var(--wa-dark)'}}>{qSubmitting?'Sending…':'Submit'} <Check size={22}/></button>
              )}
            </div>
          </div>
        )}

        {view==='thanks' && (
          <div className="step-in mx-auto max-w-2xl pt-12 text-center">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg"
              style={{background:lastChannel==='whatsapp'?'var(--wa)':'var(--grad)'}}>
              {lastChannel==='whatsapp'?<MessageCircle size={40}/>:<BadgeCheck size={40}/>}
            </span>
            <h1 className="font-display mt-6 text-[clamp(2rem,6vw,3rem)] font-black leading-tight">Thank you — response saved.</h1>
            {lastChannel==='whatsapp' && <p className="mt-2 font-semibold" style={{color:'var(--wa-ink)'}}>Quick WhatsApp Survey done — that really was about a minute.</p>}
            <p className="mx-auto mt-4 max-w-lg text-lg" style={{color:'var(--muted)'}}>
              You rated your interest <strong style={{color:'var(--ink)'}}>{lastInterest}/5 — {interestLabel(lastInterest)}</strong>.
              {lastInterest>=4
                ? ' Schools like yours are exactly who we want in the pilot.'
                : ' Honest answers like yours tell us what to fix before launch.'}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button onClick={()=>setView('dashboard')} className="flex min-h-[58px] items-center gap-2 rounded-full px-7 text-lg font-bold text-white"
                style={{background:lastChannel==='whatsapp'?'var(--wa-dark)':'var(--grad)'}}>
                <BarChart3 size={19}/> View results
              </button>
              {lastChannel==='whatsapp' ? (
                <button onClick={startAgain} className="flex min-h-[58px] items-center gap-2 rounded-full border-2 px-6 font-semibold" style={{borderColor:'var(--line)',background:'var(--surface)'}}>
                  <ClipboardCheck size={18}/> Do the full survey (~3 min)
                </button>
              ) : (
                <button onClick={startAgain} className="flex min-h-[58px] items-center gap-2 rounded-full border-2 px-6 font-semibold" style={{borderColor:'var(--line)',background:'var(--surface)'}}>
                  <RotateCcw size={18}/> Submit another response
                </button>
              )}
            </div>
          </div>
        )}

        {view==='dashboard' && (
          <div className="step-in pt-8">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <h1 className="font-display text-[clamp(1.9rem,6vw,3rem)] font-black leading-tight">Results dashboard</h1>
                <p className="mt-1" style={{color:'var(--muted)'}}>
                  {stats.n} responses counted — {live.length} live submission{live.length===1?'':'s'} + {SAMPLES.length} clearly-labelled sample responses.
                </p>
              </div>
              <div className="ml-auto flex flex-wrap gap-2">
                <button onClick={exportCsv} className="flex min-h-[52px] items-center gap-2 rounded-full px-5 font-bold text-white" style={{background:'var(--grad)'}}>
                  <Download size={18}/> Export CSV
                </button>
                <button onClick={()=>{setView('survey');setStep(0);}} className="flex min-h-[52px] items-center gap-2 rounded-full border-2 px-5 font-semibold" style={{borderColor:'var(--line)',background:'var(--surface)'}}>
                  Take the survey
                </button>
              </div>
            </div>
            {loadError && <p className="mt-4 rounded-2xl border-2 p-4 font-medium" style={{borderColor:'var(--accent)',background:'var(--accent-soft)'}}>{loadError}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-2.5" aria-label="Responses by survey source">
              <span className="rounded-full border-2 px-4 py-2 text-sm font-bold" style={{borderColor:'var(--line)',background:'var(--surface)'}}>
                Full Survey: {all.filter(r=>r.surveySource!=='whatsapp').length}
              </span>
              <span className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-white" style={{background:'var(--wa-dark)'}}>
                <MessageCircle size={16}/> WhatsApp Short: {all.filter(r=>r.surveySource==='whatsapp').length}
              </span>
              <span className="text-sm" style={{color:'var(--muted)'}}>Earlier responses without a source count as Full Survey.</span>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                {v:String(stats.n),l:'Total responses',s:`${live.length} live · ${SAMPLES.length} sample`},
                {v:`${stats.n?Math.round(stats.interested/stats.n*100):0}%`,l:'Interested (4–5 / 5)',s:`${stats.interested} of ${stats.n} schools`},
                {v:stats.avg.toFixed(1)+' / 5',l:'Average interest',s:interestLabel(Math.round(stats.avg))},
                {v:String(all.filter(r=>r.trial.startsWith('Immediately')).length),l:'Want the pilot now',s:'“Immediately” trial answers'},
              ].map(c=>(
                <div key={c.l} className="rounded-3xl border p-5" style={{borderColor:'var(--line)',background:'var(--surface)'}}>
                  <p className="font-display text-[clamp(1.7rem,5vw,2.6rem)] font-black leading-none">{c.v}</p>
                  <p className="mt-2 font-semibold">{c.l}</p>
                  <p className="text-sm" style={{color:'var(--muted)'}}>{c.s}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <Panel title="Feature demand — “must-have” votes, ranked">
                <Bars total={stats.n} rows={stats.featureDemand}/>
              </Panel>
              <Panel title="Biggest pain points">
                <Bars total={stats.n} rows={stats.pain}/>
              </Panel>
              <Panel title="Willing to pay per month (ZAR)">
                <Bars total={stats.n} rows={stats.payMonth}/>
              </Panel>
              <Panel title="Preferred pricing model">
                <Bars total={stats.n} rows={stats.pricing}/>
              </Panel>
              <Panel title="Responses by province">
                <Bars total={stats.n} rows={stats.province}/>
              </Panel>
              <Panel title="Adoption timeline — how soon they would trial">
                <Bars total={stats.n} rows={stats.trial}/>
              </Panel>
              <Panel title="What might stop them">
                <Bars total={stats.n} rows={stats.barriers}/>
              </Panel>
              <Panel title="“Sign me up if…” — latest answers">
                <ul className="space-y-3">
                  {all.filter(r=>r.signupFeature.trim()).slice(0,5).map(r=>(
                    <li key={r.id} className="rounded-2xl p-3.5 text-sm leading-relaxed" style={{background:'var(--surface2)'}}>
                      <span className="[overflow-wrap:anywhere]">“{r.signupFeature}”</span>
                      <span className="mt-1 block font-mono2 text-[11px] uppercase tracking-wide" style={{color:'var(--muted)'}}>
                        {r.source==='sample'?'Sample':(r.school||'Live response')} · {r.province}
                      </span>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>

            <section className="mt-4 rounded-3xl border p-5" style={{borderColor:'var(--line)',background:'var(--surface)'}}>
              <h2 className="font-display text-lg font-bold">Recent responses</h2>
              <div className="mt-4 max-w-full overflow-x-auto">
                <table className="w-full min-w-[880px] border-collapse text-left text-sm">
                  <thead>
                    <tr style={{color:'var(--muted)'}}>
                      {['School','Source','Province','Learners / month','Interest','Willing to pay','Pilot contact'].map(h=>(
                        <th key={h} className="border-b px-3 py-2.5 font-semibold" style={{borderColor:'var(--line)'}}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {all.slice(0,15).map(r=>(
                      <tr key={r.id}>
                        <td className="border-b px-3 py-3 font-medium [overflow-wrap:anywhere]" style={{borderColor:'var(--line)'}}>
                          {r.school||'—'}{r.town?` · ${r.town}`:''}
                          {r.source==='sample' && <span className="ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold" style={{background:'var(--accent-soft)'}}>SAMPLE</span>}
                        </td>
                        <td className="border-b px-3 py-3" style={{borderColor:'var(--line)'}}>
                          {r.surveySource==='whatsapp'
                            ? <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{background:'var(--wa-dark)'}}><MessageCircle size={12}/> WhatsApp Short</span>
                            : <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold" style={{background:'var(--surface2)'}}>Full Survey</span>}
                        </td>
                        <td className="border-b px-3 py-3" style={{borderColor:'var(--line)'}}>{r.province||'—'}</td>
                        <td className="border-b px-3 py-3" style={{borderColor:'var(--line)'}}>{r.learnersPerMonth}</td>
                        <td className="border-b px-3 py-3 font-mono2 font-semibold" style={{borderColor:'var(--line)'}}>{r.interest}/5</td>
                        <td className="border-b px-3 py-3" style={{borderColor:'var(--line)'}}>{r.payPerMonth}{r.payPerLearner?` · ${r.payPerLearner}/learner`:''}</td>
                        <td className="border-b px-3 py-3 [overflow-wrap:anywhere]" style={{borderColor:'var(--line)'}}>
                          {r.source==='sample' ? 'Sample' : r.consent ? [r.contactName,r.contactEmail||r.contactPhone].filter(Boolean).join(' · ')||'—' : 'No consent'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        <footer className="mt-16 border-t pt-5 text-xs leading-relaxed" style={{borderColor:'var(--line)',color:'var(--muted)'}}>
          <p>Learners Licence Portal — market research for South African driving schools. Sample responses are labelled and included in dashboard totals so the charts can be reviewed before launch; live submissions update every figure immediately.</p>
          <p className="mt-1 font-mono2">Preview of the production stack: Next.js 16.3.4 · React 19.2.8 · TypeScript 5 · Tailwind CSS v4 · Prisma 6.19.3 + pg 8.23.0 · Supabase JS 2.115.0 (@prisma/adapter-pg 7.10.0)</p>
        </footer>
      </main>
    </div>
  );
}
