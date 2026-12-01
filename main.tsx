import React,{useState,useLayoutEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import d from './data.json';import {search} from './search.mjs';import './style.css';
type Menu='home'|'kata'|'exam'|'beginner'|'terms'|'guide'|'more';
const menus=[['kata','본부 카타'],['exam','삼성당 심사표'],['beginner','초심자용 교본'],['terms','용어사전'],['guide','수련 안내']] as const;
const labels:Record<string,string>={taijutsu:'체술','multi-other':'다인·기타',tanto:'단도',ken:'검',jo:'장',B:'기본',F:'수련 형태 및 방향',A:'공격명',T:'기술명',W:'무기술',basics:'기본'};
type Name={ko:string;pronunciation:string;ja:string;romaji:string;aliases?:string[]};type Kata=typeof d.kata[number];
const terms=new Map(d.terms.map(t=>[t.id,t]));const kata=new Map(d.kata.map(k=>[k.canonicalId,k]));
const fields=(t:Name)=>[t.ko,t.pronunciation,t.ja,t.romaji,...(t.aliases??[])];
const kfields=(k:Kata)=>[...fields(k),...k.termIds.flatMap(id=>{const t=terms.get(id);return t?fields(t):[]})];
const exams=d.exam.grades.flatMap(g=>(['basics','taijutsu','ken','jo'] as const).flatMap(group=>g[group].map(item=>({...item,grade:g.grade,group}))));
const ef=(e:typeof exams[number])=>[e.label,e.grade+'급',String('conditions'in e?e.conditions??'':''),... (e.canonicalId&&kata.has(e.canonicalId)?kfields(kata.get(e.canonicalId)!):[])];
const bf=(b:typeof d.beginners[number])=>[b.title,...(b.canonicalId&&kata.has(b.canonicalId)?kfields(kata.get(b.canonicalId)!):[])];
const gf=(g:typeof d.guides[number])=>[g.title,...g.lines];
function read<T>(key:string,fallback:T):T{try{return JSON.parse(sessionStorage.getItem('kb-'+key)??'null')??fallback}catch{return fallback}}
function save(key:string,v:unknown){try{sessionStorage.setItem('kb-'+key,JSON.stringify(v))}catch{}}
function Names({n}:{n:Name}){return <div className="names"><strong>{n.ko}</strong><div>{n.pronunciation}</div><div lang="ja">{n.ja}</div><div lang="ja-Latn">{n.romaji}</div></div>}
function Link({url,label}:{url:string;label:string}){return <a className="video" href={url} target="_blank" rel="noopener noreferrer" onClick={()=>save('scroll',window.scrollY)}>{label} ↗</a>}
function Videos({k}:{k:Kata}){return <div className="links">{k.links.length?k.links.map((l,i)=><Link key={i} url={l.url} label={('label'in l&&l.label)?`영상 (${l.label})`:(k.links.length>1?`영상 ${i+1}`:'영상')}/>):<small>등록된 영상 없음</small>}</div>}
function KCard({k}:{k:Kata}){return <article><Names n={k}/><small>{labels[k.categoryId]??k.categoryId} · {k.examEntries.map(e=>e.track==='dan'?'유단자':('grade'in e?`${e.grade}급`:'')).join(' · ')}</small><Videos k={k}/></article>}
function ExamCard({e}:{e:typeof exams[number]}){const k=e.canonicalId?kata.get(e.canonicalId):undefined;return <article><small>{e.grade}급 · {labels[e.group]}</small><h3>{e.label}</h3>{'sourceForm'in e&&<div>{e.sourceForm}</div>}{'conditions'in e&&<div>{e.conditions}</div>}{k&&<><Names n={k}/><Videos k={k}/></>}</article>}
function BCard({b}:{b:typeof d.beginners[number]}){const k=b.canonicalId?kata.get(b.canonicalId):undefined;return <article className={/^\d+-\d+\./.test(b.title)?'child':''}><h3>{b.title}</h3>{k&&<Names n={k}/>}<Link url={b.url} label="영상"/></article>}
function Guide({g}:{g:typeof d.guides[number]}){return <article><h3>{g.title}</h3>{g.lines.map(l=><p key={l}>{l}</p>)}{g.links?.map(l=><Link key={l.url} {...l}/>)}</article>}
function App(){const [menu,setMenu]=useState<Menu>(()=>read('menu','home'));const [queries,setQueries]=useState<Record<string,string>>(()=>read('queries',{}));const [filters,setFilters]=useState<Record<string,string>>(()=>read('filters',{}));const [zoom,setZoom]=useState(1);const pinch=useRef<{distance:number;zoom:number}|null>(null);const distance=(t:{[index:number]:{clientX:number;clientY:number}})=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);const [mode,setMode]=useState(()=>read('examMode','chart'));const [offline,setOffline]=useState(!navigator.onLine);const q=queries[menu]??'';const filter=filters[menu]??'all';
useLayoutEffect(()=>{
  const target=Math.max(0,Number(read('scroll',0))||0);
  const on=()=>setOffline(!navigator.onLine);
  let restoring=true;
  const persist=()=>{if(!restoring)save('scroll',window.scrollY)};
  const restore=()=>window.scrollTo(0,target);
  restore();
  let second=0;
  const first=requestAnimationFrame(()=>{restore();second=requestAnimationFrame(()=>{restore();restoring=false;persist()})});
  window.addEventListener('online',on);window.addEventListener('offline',on);
  window.addEventListener('pagehide',persist);window.addEventListener('scroll',persist,{passive:true});
  return()=>{cancelAnimationFrame(first);cancelAnimationFrame(second);window.removeEventListener('online',on);window.removeEventListener('offline',on);window.removeEventListener('pagehide',persist);window.removeEventListener('scroll',persist)}
},[]);
function go(m:Menu){save('menu',m);save('scroll',0);setMenu(m);window.scrollTo(0,0)}function query(v:string){const n={...queries,[menu]:v};setQueries(n);save('queries',n)}function filt(v:string){const n={...filters,[menu]:v};setFilters(n);save('filters',n)}
const kh=search(d.kata.filter(k=>menu!=='kata'||filter==='all'||k.categoryId===filter),q,kfields);const th=search(d.terms.filter(t=>menu!=='terms'||filter==='all'||t.id.startsWith(filter)),q,fields);const eh=search(exams.filter(e=>menu!=='exam'||filter==='all'||String(e.grade)===filter),q,ef);const dh=search(d.exam.danWeapons.items.map(e=>kata.get(e.canonicalId)!),q,kfields);const bh=search(d.beginners,q,bf);const gh=search(d.guides,q,gf);
const menuButtons=<div className="tiles">{menus.map(([id,title])=><button key={id} onClick={()=>go(id)}>{title}<span> ›</span></button>)}</div>;
const section=(title:string,count:number,body:React.ReactNode)=><section><h2>{title} <small>{count}건</small></h2>{count?body:<p>검색 결과가 없습니다.</p>}</section>;
return <><header><button className="brand" onClick={()=>go('home')}>삼성당 카타북</button><small>Samsungdang KataBook</small>{offline&&<p role="status">오프라인 · 외부 영상은 인터넷 연결 필요</p>}</header><main>{menu!=='home'&&menu!=='more'&&<h1>{menus.find(x=>x[0]===menu)?.[1]}</h1>}{menu!=='more'&&<div className="search"><label htmlFor="query">{menu==='home'?'통합 검색':'메뉴 내 검색'}</label><div><input id="query" value={q} onChange={e=>query(e.target.value)} placeholder="한국어 · 日本語 · Romaji"/><button onClick={()=>query('')}>지우기</button></div></div>}
{menu==='more'||(menu==='home'&&!q.trim())?menuButtons:null}
{menu==='home'&&q.trim()&&<>{section('본부 카타',kh.length,kh.map(k=><KCard key={k.canonicalId} k={k}/>))}{section('삼성당 심사표',eh.length+dh.length,<>{eh.map(e=><ExamCard key={e.examItemId} e={e}/>)}{dh.map(k=><KCard key={k.canonicalId} k={k}/>)}</>)}{section('초심자용 교본',bh.length,bh.map(b=><BCard key={b.title+"|"+b.url} b={b}/>))}{section('용어사전',th.length,th.map(t=><article key={t.id}><Names n={t}/></article>))}{section('수련 안내',gh.length,gh.map(g=><Guide key={g.id} g={g}/>))}</>}
{menu==='kata'&&<><label>분류 <select value={filter} onChange={e=>filt(e.target.value)}><option value="all">전체</option>{[...new Set(d.kata.map(k=>k.categoryId))].map(c=><option key={c} value={c}>{labels[c]??c}</option>)}</select></label>{section('카타',kh.length,kh.map(k=><KCard key={k.canonicalId} k={k}/>))}</>}
{menu==='terms'&&<><label>분류 <select value={filter} onChange={e=>filt(e.target.value)}><option value="all">전체</option>{['B','F','A','T','W'].map(c=><option key={c} value={c}>{labels[c]}</option>)}</select></label>{section('용어',th.length,th.map(t=><article key={t.id}><Names n={t}/></article>))}</>}
{menu==='exam'&&<><p>{d.exam.note}</p><div className="links">{[['chart','전체 심사표'],['grade','급수별 상세'],['dan','유단자 무기술']].map(([id,title])=><button key={id} aria-pressed={mode===id} onClick={()=>{setMode(id);save('examMode',id)}}>{title}</button>)}</div>{mode==='chart'&&!q.trim()?<section><div className="links"><button onClick={()=>setZoom(z=>Math.min(4,z+.5))}>확대</button><button onClick={()=>setZoom(z=>Math.max(1,z-.5))}>축소</button><button onClick={()=>setZoom(1)}>원래 크기</button></div><div className="zoom" onTouchStart={e=>{if(e.touches.length===2)pinch.current={distance:distance(e.touches),zoom}}} onTouchMove={e=>{if(e.touches.length===2&&pinch.current&&pinch.current.distance>0)setZoom(Math.max(1,Math.min(4,pinch.current.zoom*distance(e.touches)/pinch.current.distance)))}} onTouchEnd={()=>{pinch.current=null}} onTouchCancel={()=>{pinch.current=null}}><img alt="2026년 9월 삼성당 심사표" style={{width:`${zoom*100}%`}} src={import.meta.env.BASE_URL+'exam.png'}/></div></section>:mode==='dan'&&!q.trim()?section('유단자 무기술',dh.length,dh.map(k=><KCard key={k.canonicalId} k={k}/>)):<><label>급수 <select value={filter} onChange={e=>filt(e.target.value)}><option value="all">전체</option>{d.exam.grades.map(g=><option key={g.grade} value={g.grade}>{g.grade}급</option>)}</select></label>{d.exam.grades.filter(g=>eh.some(e=>e.grade===g.grade)).map(g=>section(`${g.grade}급 · 수련 ${g.sessions}회`,eh.filter(e=>e.grade===g.grade).length,eh.filter(e=>e.grade===g.grade).map(e=><ExamCard key={e.examItemId} e={e}/>)))}{!eh.length&&<p>검색 결과가 없습니다.</p>}{q.trim()&&section('유단자 무기술',dh.length,dh.map(k=><KCard key={k.canonicalId} k={k}/>))}</>}</>}
{menu==='beginner'&&(q.trim()?section('교본',bh.length,bh.map(b=><BCard key={b.title+"|"+b.url} b={b}/>)):<>{(()=>{const groups:typeof d.beginners[]=[];for(const b of d.beginners){if(!groups.length||b.title.startsWith('■'))groups.push([]);groups.at(-1)!.push(b)}return groups.map((g,i)=><details key={i} open><summary>{g[0].title}</summary>{g.map(b=><BCard key={b.title+"|"+b.url} b={b}/>)}</details>)})()}</>)}
{menu==='guide'&&section('수련 안내',gh.length,gh.map(g=><Guide key={g.id} g={g}/>))}<footer>영상 시청은 인터넷 연결이 필요합니다. 브라우저 메뉴에서 홈 화면에 추가할 수 있습니다.</footer></main><nav aria-label="하단 메뉴">{([['home','홈'],['kata','카타'],['exam','심사표'],['terms','용어'],['more','전체']] as const).map(([id,title])=><button key={id} aria-current={menu===id?'page':undefined} onClick={()=>go(id)}>{title}</button>)}</nav></>}
if('scrollRestoration' in history)history.scrollRestoration='manual';
createRoot(document.getElementById('root')!).render(<App/>);if('serviceWorker'in navigator)navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(console.error);
