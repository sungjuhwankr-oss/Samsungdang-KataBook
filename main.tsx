import React,{useState,useLayoutEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import d from './data.json';import {search} from './search.mjs';import policy from './presentation-data.json';import {createPresentation,categoryOrder} from './presentation.mjs';import {SystemMap,RelationList} from './system-map';import './style.css';
type Menu='home'|'kata'|'exam'|'system'|'beginner'|'terms'|'guide';
const menus=[['kata','카타'],['exam','삼성당 심사표'],['system','기술 체계도'],['beginner','초심자용 교본'],['terms','용어사전'],['guide','수련 안내']] as const;
const labels:Record<string,string>={taijutsu:'체술','multi-other':'다인·기타',tanto:'단도',ken:'검',jo:'장',B:'기본',F:'수련 형태 및 방향',A:'공격명',T:'기술명',W:'무기술',basics:'기본'};
type Name={ko:string;pronunciation:string;ja:string;romaji:string;aliases?:string[]};type Kata=typeof d.kata[number];
const presentation=createPresentation(d,policy);
const {order:orderedKata,orderExam,groups:groupKata,filter:filterKata,techniques,relations,related}=presentation;
const attackChoices=[["all","전체"],...policy.attacks.map(a=>[a,a] as const),["other","기타"]] as const;
const orderedTech=techniques(d.kata);
const descriptions:Record<string,string>={kata:'본부 카타의 명칭과 수련 영상',exam:'급수별 심사항목과 유단자 무기술',system:'기술 간 파생 관계와 위치별 기술 분류',beginner:'기본 동작과 카타를 익히기 위한 영상 교본',terms:'아이키도 용어의 한국어·일본어·로마자 표기',guide:'수련 안전수칙과 도복 관리 등 기본 안내'};
const icons:Record<string,string>={home:'⌂',kata:'▤',exam:'☷',system:'◇',beginner:'▷',terms:'文',guide:'ⓘ'};
function Choices({label,value,items,onChange}:{label:string;value:string;items:readonly (readonly [string,string])[];onChange:(v:string)=>void}){return <div className="choices" role="group" aria-label={label}>{items.map(([id,title])=><button type="button" key={id} aria-pressed={value===id} onClick={()=>onChange(id)}>{title}</button>)}</div>}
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
function KCard({k}:{k:Kata}){return <article data-kata-id={k.canonicalId}><Names n={k}/><small>{labels[k.categoryId]??k.categoryId} · {k.examEntries.map(e=>e.track==='dan'?'유단자':('grade'in e?`${e.grade}급`:'')).join(' · ')}</small><Videos k={k}/></article>}
function ExamCard({e}:{e:typeof exams[number]}){const k=e.canonicalId?kata.get(e.canonicalId):undefined;return <article data-exam-id={e.examItemId}><small>{e.grade}급 · {labels[e.group]}</small><h3>{e.label}</h3>{'sourceForm'in e&&<div>{e.sourceForm}</div>}{'conditions'in e&&<div>{e.conditions}</div>}{k&&<><Names n={k}/><Videos k={k}/></>}</article>}
function BCard({b}:{b:typeof d.beginners[number]}){const k=b.canonicalId?kata.get(b.canonicalId):undefined;return <article className={/^\d+-\d+\./.test(b.title)?'child':''}><h3>{b.title}</h3>{k&&<Names n={k}/>}<Link url={b.url} label="영상"/></article>}
function Guide({g}:{g:typeof d.guides[number]}){return <article><h3>{g.title}</h3>{g.lines.filter(l=>!g.links?.some(link=>link.label===l)).map(l=><p key={l}>{l}</p>)}{g.links?.map(l=><Link key={l.url} {...l}/>)}</article>}
function ScrollControls(){
  const [state,setState]=useState({up:false,down:false,offset:0});
  useLayoutEffect(()=>{
    const nav=document.querySelector('nav');
    const main=document.querySelector('main');
    if(!nav||!main)return;
    const measure=()=>{
      const root=document.scrollingElement;
      if(!root)return;
      const max=Math.max(0,root.scrollHeight-root.clientHeight);
      const y=Math.max(0,root.scrollTop);
      const next={up:max>2&&y>2,down:max>2&&max-y>2,offset:Math.ceil(nav.getBoundingClientRect().height)+8};
      setState(prev=>prev.up===next.up&&prev.down===next.down&&prev.offset===next.offset?prev:next);
    };
    measure();
    window.addEventListener('scroll',measure,{passive:true});
    window.addEventListener('resize',measure);
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
    observer?.observe(main);observer?.observe(nav);observer?.observe(document.documentElement);
    return()=>{window.removeEventListener('scroll',measure);window.removeEventListener('resize',measure);observer?.disconnect()};
  },[]);
  function move(end:boolean){
    const root=document.scrollingElement;
    if(!root)return;
    window.scrollTo({top:end?root.scrollHeight-root.clientHeight:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  if(!state.up&&!state.down)return null;
  return <div className="scroll-controls" role="group" aria-label="페이지 이동" style={{bottom:state.offset}}>
    {state.up&&<button type="button" aria-label="맨 위" onClick={()=>move(false)}><span aria-hidden="true">↑</span><span>맨 위</span></button>}
    {state.down&&<button type="button" aria-label="맨 아래" onClick={()=>move(true)}><span aria-hidden="true">↓</span><span>맨 아래</span></button>}
  </div>;
}
function App(){const [menu,setMenu]=useState<Menu>(()=>{const saved=read<string>('menu','home');return saved==='home'||menus.some(([id])=>id===saved)?saved as Menu:'home'});const [queries,setQueries]=useState<Record<string,string>>(()=>read('queries',{}));const [filters,setFilters]=useState<Record<string,string>>(()=>{const old=read<Record<string,string>>('filters',{});if(!old.kataAttack)old.kataAttack='all';if(!old.kataTechnique||old.kataTechnique==='회전던지기'||(!old.kataFilterVersion&&old.kataTechnique==='호흡던지기'))old.kataTechnique='all';if(!orderedTech.includes(old.kataTechnique))old.kataTechnique='all';old.kataFilterVersion='1.1';return old});const [zoom,setZoom]=useState(1);const pinch=useRef<{distance:number;zoom:number}|null>(null);const distance=(t:{[index:number]:{clientX:number;clientY:number}})=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);const [mode,setMode]=useState(()=>read('examMode','chart'));const [offline,setOffline]=useState(!navigator.onLine);const q=queries[menu]??'';const filter=filters[menu]??'all';const technique=filters.kataTechnique??'all';const attack=filters.kataAttack??'all';const category=categoryOrder.includes(filter)?filter:'all';const [systemTab,setSystemTab]=useState<'derived'|'position'>(()=>read<string>('systemTab','derived')==='position'?'position':'derived');const availableTech=orderedTech;
useLayoutEffect(()=>{
  save('filters',filters);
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
function setKataFilter(key:string,v:string){const n={...filters,[key]:v};setFilters(n);save('filters',n)}
function resetKata(){const n={...filters,kata:'all',kataAttack:'all',kataTechnique:'all'};setFilters(n);save('filters',n);query('')}
function openRelated(label:string){const matches=related(label);if(!matches.length)return;const t=label==='회전던지기'?'all':presentation.techOf(matches[0]);const a=label==='한손양손잡기 호흡법'?'한손양손잡기':'all';const f={...filters,kata:'all',kataAttack:a,kataTechnique:t};setFilters(f);save('filters',f);const n={...queries,kata:label==='회전던지기'?'회전던지기':''};setQueries(n);save('queries',n);go('kata')}
const kh=orderedKata(search(menu==='kata'?filterKata(d.kata,category,attack,technique):d.kata,q,kfields));
const kg=groupKata(kh);
const th=search(d.terms.filter(t=>menu!=='terms'||filter==='all'||t.id.startsWith(filter)),q,fields).sort((a,b)=>a.ko.localeCompare(b.ko,'ko'));
const examMatched=search(exams.filter(e=>menu!=='exam'||filter==='all'||String(e.grade)===filter),q,ef);const examIds=new Set(examMatched.map(e=>e.examItemId));
const eh=d.exam.grades.flatMap(g=>(['basics','taijutsu','ken','jo'] as const).flatMap(c=>orderExam(exams.filter(e=>e.grade===g.grade&&e.group===c&&examIds.has(e.examItemId)))));
const dh=orderedKata(search(d.exam.danWeapons.items.map(e=>kata.get(e.canonicalId)!),q,kfields));const bh=search(d.beginners,q,bf);const gh=search(d.guides,q,gf);
const dr=relations(policy.derived,q),pr=relations(policy.position,q);
const systemList=(rows:ReturnType<typeof relations>,position:boolean)=><RelationList rows={rows} position={position} onNavigate={openRelated} hasKata={label=>related(label).length>0}/>;
const kataResults=<section><h2>카타 <small>{kg.length}개 그룹 · 세부 카타 {kh.length}개</small></h2>{kg.length?kg.map(g=><div className="kata-group" data-kata-group={g.id} key={g.id}><h3>{g.title} <small>{g.rows.length}개</small></h3>{g.rows.map(k=><KCard key={k.canonicalId} k={k}/>)}</div>):<p role="status">{menu==='kata'&&attack!=='all'&&technique!=='all'?'선택한 공격과 기술에 대응하는 카타가 없습니다.':'대응하는 카타가 없습니다.'}</p>}</section>;
const menuButtons=<div className="tiles">{menus.map(([id,title])=><button key={id} aria-label={title} onClick={()=>go(id)}><div className="tile-title"><span aria-hidden="true">{icons[id]}</span><strong>{title}</strong><span aria-hidden="true">›</span></div><div className="tile-description">{descriptions[id]}</div></button>)}</div>;
const section=(title:string,count:number,body:React.ReactNode)=><section><h2>{title} <small>{count}건</small></h2>{count?body:<p>검색 결과가 없습니다.</p>}</section>;
return <><header><button className="brand" onClick={()=>go('home')}>삼성당 회원 수련 안내서</button><small>Samsungdang Member Handbook</small>{offline&&<p role="status">오프라인 · 외부 영상은 인터넷 연결 필요</p>}</header><main>{menu!=='home'&&<h1>{menus.find(x=>x[0]===menu)?.[1]}</h1>}<div className="search"><label htmlFor="query">{menu==='home'?'통합 검색':'메뉴 내 검색'}</label><div><input id="query" value={q} onChange={e=>query(e.target.value)} placeholder="한국어 · 日本語 · Romaji"/><button onClick={()=>query('')}>지우기</button></div></div>
{menu==='home'&&!q.trim()?menuButtons:null}
{menu==='home'&&q.trim()&&<>{kataResults}{section('삼성당 심사표',eh.length+dh.length,<>{eh.map(e=><ExamCard key={e.examItemId} e={e}/>)}{dh.map(k=><KCard key={k.canonicalId} k={k}/>)}</>)}{section('초심자용 교본',bh.length,bh.map(b=><BCard key={b.title+"|"+b.url} b={b}/>))}{section('용어사전',th.length,th.map(t=><article key={t.id}><Names n={t}/></article>))}{section('수련 안내',gh.length,gh.map(g=><Guide key={g.id} g={g}/>))}{section('기술 체계도',dr.length+pr.length,<><h3>파생 관계</h3>{systemList(dr,false)}<h3>위치 기준</h3>{systemList(pr,true)}</>)}</>}
{menu==='kata'&&<><div className="filter-heading"><strong>수련 분류</strong><button className="kata-reset" onClick={resetKata}>초기화</button></div><Choices label="카타 분류" value={category} items={[["all","전체"],...categoryOrder.map(c=>[c,labels[c]] as const)]} onChange={v=>setKataFilter('kata',v)}/><strong>공격 분류</strong><Choices label="공격 분류" value={attack} items={attackChoices} onChange={v=>setKataFilter('kataAttack',v)}/><strong>기술 분류</strong><Choices label="기술 분류" value={technique} items={[["all","전체"],...availableTech.map(c=>[c,c] as const)]} onChange={v=>setKataFilter('kataTechnique',v)}/>{kataResults}</>}
{menu==='system'&&<><p>삼성당의 수련 체계에 따른 기술 관계도</p><Choices label="체계도 분류" value={systemTab} items={[["derived","파생 관계"],["position","위치 기준"]]} onChange={v=>{const t=v==='position'?'position':'derived';setSystemTab(t);save('systemTab',t)}}/><SystemMap key={systemTab} position={systemTab==='position'} all={relations(systemTab==='derived'?policy.derived:policy.position,'')} matched={systemTab==='derived'?dr:pr} searching={!!q.trim()} onNavigate={openRelated} hasKata={label=>related(label).length>0}/>{systemList(systemTab==='derived'?dr:pr,systemTab==='position')}</>}
{menu==='terms'&&<><Choices label="용어 분류" value={filter} items={[["all","전체"],...['B','F','A','T','W'].map(c=>[c,labels[c]] as const)]} onChange={filt}/>{section('용어',th.length,th.map(t=><article key={t.id}><Names n={t}/></article>))}</>}
{menu==='exam'&&<><p>{d.exam.note}</p><div className="links">{[['chart','전체 심사표'],['grade','급수별 상세'],['dan','유단자 무기술']].map(([id,title])=><button key={id} aria-pressed={mode===id} onClick={()=>{setMode(id);save('examMode',id)}}>{title}</button>)}</div>{mode==='chart'&&!q.trim()?<section><div className="links"><button onClick={()=>setZoom(z=>Math.min(4,z+.5))}>확대</button><button onClick={()=>setZoom(z=>Math.max(1,z-.5))}>축소</button><button onClick={()=>setZoom(1)}>원래 크기</button></div><div className="zoom" onTouchStart={e=>{if(e.touches.length===2)pinch.current={distance:distance(e.touches),zoom}}} onTouchMove={e=>{if(e.touches.length===2&&pinch.current&&pinch.current.distance>0)setZoom(Math.max(1,Math.min(4,pinch.current.zoom*distance(e.touches)/pinch.current.distance)))}} onTouchEnd={()=>{pinch.current=null}} onTouchCancel={()=>{pinch.current=null}}><img alt="2026년 9월 삼성당 심사표" style={{width:`${zoom*100}%`}} src={import.meta.env.BASE_URL+'exam.png'}/></div></section>:mode==='dan'&&!q.trim()?section('유단자 무기술',dh.length,dh.map(k=><KCard key={k.canonicalId} k={k}/>)):<><Choices label="급수" value={filter} items={[["all","전체"],...d.exam.grades.map(g=>[String(g.grade),`${g.grade}급`] as const)]} onChange={filt}/>{d.exam.grades.filter(g=>eh.some(e=>e.grade===g.grade)).map(g=>section(`${g.grade}급 · 수련 ${g.sessions}회`,eh.filter(e=>e.grade===g.grade).length,(['basics','taijutsu','ken','jo'] as const).filter(c=>eh.some(e=>e.grade===g.grade&&e.group===c)).map(c=><div className="category-block" key={c}><h3 className="category-heading">{labels[c]}</h3>{eh.filter(e=>e.grade===g.grade&&e.group===c).map(e=><ExamCard key={e.examItemId} e={e}/>)}</div>)))}{!eh.length&&<p>검색 결과가 없습니다.</p>}{q.trim()&&section('유단자 무기술',dh.length,dh.map(k=><KCard key={k.canonicalId} k={k}/>))}</>}</>}
{menu==='beginner'&&(q.trim()?section('교본',bh.length,bh.map(b=><BCard key={b.title+"|"+b.url} b={b}/>)):<>{(()=>{const groups:typeof d.beginners[]=[];for(const b of d.beginners){if(!groups.length||b.title.startsWith('■'))groups.push([]);groups.at(-1)!.push(b)}return groups.map((g,i)=><details key={i} open><summary>{g[0].title}</summary>{g.map(b=><BCard key={b.title+"|"+b.url} b={b}/>)}</details>)})()}</>)}
{menu==='guide'&&section('수련 안내',gh.length,gh.map(g=><Guide key={g.id} g={g}/>))}<footer>영상 시청은 인터넷 연결이 필요합니다. 브라우저 메뉴에서 홈 화면에 추가할 수 있습니다.<div>공식 접속 주소: <a href="https://aikido-union.kr/samsungdang/handbook" target="_blank" rel="noopener noreferrer">aikido-union.kr/samsungdang/handbook</a></div></footer></main><nav aria-label="하단 메뉴">{([['home','홈'],['kata','카타'],['exam','심사표'],['system','체계도'],['terms','용어'],['guide','수련 안내']] as const).map(([id,title])=><button key={id} aria-current={menu===id?'page':undefined} aria-label={title} onClick={()=>go(id)}><span aria-hidden="true" className="nav-icon">{icons[id]}</span><span>{title}</span></button>)}</nav><ScrollControls/></>}
if('scrollRestoration' in history)history.scrollRestoration='manual';
createRoot(document.getElementById('root')!).render(<App/>);if('serviceWorker'in navigator)navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{updateViaCache:'none'}).catch(console.error);
