'use strict';
const one = selector => document.querySelector(selector);
const many = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const list = one('.paper-list'), papers = many('.paper');
const query = one('#query'), year = one('#year'), kind = one('#kind'), oral = one('#oral');
const filters = one('#filters'), options = one('#options'), selected = one('#selected'), all = one('#all');
const nav = one('nav'), menu = one('#menu-toggle'), profiles = one('#profiles'), theme = one('#theme');
const topics = {m:'Memorization',e:'Evaluation',t:'Training dynamics',s:'Social NLP'};
const routes = many('.route'), index = one('#publications');
let topic = '';
const slug = () => location.hash.slice(1);
function normalize(s) {
  return s.toLowerCase().replace(/memorisation/g,'memorization').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
const searchText = new Map(papers.map(p => [p,normalize(p.textContent)]));
const picks = papers.filter(p=>p.dataset.rank!=='0').sort((a,b)=>a.dataset.rank-b.dataset.rank);
let curated = true;
let lastMode;
function render() {
  const words = normalize(query.value).split(' ');
  const searching = Boolean(query.value.trim() || topic || kind.value || year.value || oral.checked);
  if(searching) curated = false;
  list.classList.toggle('curated',curated);
  list.classList.toggle('all-papers',!curated);
  selected.setAttribute('aria-pressed',String(curated));
  all.setAttribute('aria-pressed',String(!curated && !topic));
  index.dataset.route = topic || (curated ? 'selected' : 'all');
  if(curated!==lastMode){
    const order = curated ? [...picks,...papers.filter(p=>p.dataset.rank==='0')] : papers;
    list.append(...order);
    lastMode=curated;
  }
  let hits = 0;
  for (const p of papers) {
    const d = p.dataset;
    const match = (!curated || d.rank !== '0') && (!year.value || year.value===d.year) &&
      d.tags.includes(topic) && (!kind.value || d.kind===kind.value) &&
      (!oral.checked || d.oral==='1') && words.every(w => searchText.get(p).includes(w));
    p.hidden = !match;
    if(match) hits++;
  }
  one('#result-info').hidden=!searching;
  const labels=[topic && topics[topic],year.value,kind.value && kind.selectedOptions[0].text,oral.checked && 'Oral'].filter(Boolean);
  one('#total').textContent=hits ? [hits+(hits===1?' entry':' entries'),...labels].join(' · ') : 'No matches. Try a different topic, year or keyword.';
  one('#browse').hidden=!curated;
  for(const a of routes){
    if(a.dataset.tag===topic)a.setAttribute('aria-current','true');
    else a.removeAttribute('aria-current');
  }
}
function showOptions(show) {
  filters.setAttribute('aria-expanded',String(show));
  options.hidden=!show;
}
function reset(toSelected=false) {
  query.value=topic=kind.value=year.value='';
  oral.checked=false;
  curated=toSelected;
  showOptions(false);
}
function setHash(id){
  if(slug()!==id) {try{history.replaceState(null,'','#'+id)}catch{location.hash=id}}
}
function goToPapers() {
  const heading=one('#publication-title');
  heading.focus({preventScroll:true});
  one('#publications').scrollIntoView();
}
function chooseTopic(key,keepFilters=false) {
  if(!keepFilters) reset();
  topic=key;
  render();
  goToPapers();
}
for (const item of many('[data-tag]')) {
  const key=item.dataset.tag;
  const count=papers.filter(p=>p.dataset.tags.includes(key)).length;
  item.setAttribute('aria-label','Browse '+topics[key]+' ('+count+' entries)');
  if(item.tagName==='A'){
    item.href='#topic-'+key;
    item.querySelector('small').textContent=count;
  }
  item.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();
    const fromIndex = item.tagName==='A';
    const target = 'topic-'+key;
    if(slug()!==target) {
      try {history.pushState(null,'','#'+target)} catch {location.hash=target}
    }
    chooseTopic(key,fromIndex);
  });
}
function manualFilter(){
  if(slug().startsWith('topic-')||papers.some(p=>p.id===slug()))setHash(topic ? 'topic-'+topic : 'publications');
  render();
}
for(const field of [year,kind,oral])field.addEventListener('change',manualFilter);
query.addEventListener('input',manualFilter);
selected.onclick=()=>{reset(true);manualFilter();goToPapers()};
all.onclick=()=>{reset();manualFilter();goToPapers()};
one('.clear').onclick=()=>{reset();manualFilter();all.focus({preventScroll:true})};
one('#browse').onclick=()=>{reset();manualFilter();goToPapers()};
filters.onclick=()=>showOptions(options.hidden);
function followHash(){
  let target=slug();
  if(/^topic-[mest]$/.test(target)){chooseTopic(target.slice(-1));return}
  const paper=papers.find(p=>p.id===target);
  if(paper){
    reset();render();paper.querySelector('.notes').open=true;
    paper.scrollIntoView();
  }
  const section=document.getElementById(target);
  if(section && section.classList.contains('job'))section.open=true;
}
window.addEventListener('hashchange',followHash);
function toggleNav(open) {
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
}
menu.onclick=()=>toggleNav(!nav.classList.contains('open'));
document.addEventListener('click',e=>{
  if(!menu.contains(e.target))toggleNav(false);
  if(!profiles.contains(e.target))profiles.open=false;
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(nav.classList.contains('open')){toggleNav(false);menu.focus()}
    else if(profiles.open){profiles.open=false;profiles.querySelector('summary').focus()}
    else if(!options.hidden&&options.contains(e.target)){showOptions(false);filters.focus()}
  }
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches('input,select,textarea')){
    e.preventDefault();goToPapers();query.focus({preventScroll:true});
  }
});
function updateTheme(){
  const action = root.dataset.theme === 'dark' ? 'Switch to day view' : 'Switch to night view';
  theme.setAttribute('aria-label',action);
  theme.title = action;
  one('#theme-color').setAttribute('content',root.dataset.theme==='dark'?'#001c2b':'#fdecc7');
}
theme.onclick=()=>{
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('delhi-theme',root.dataset.theme)}catch{}
  updateTheme();
};
const anchors=many('nav a'),sections=anchors.map(a=>one(a.hash));
function trackSection(){
  const edge=one('header').offsetHeight+48;
  let active=0;
  sections.forEach((section,i)=>{if(section.getBoundingClientRect().top<=edge)active=i});
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)active=sections.length-1;
  for(const [i,a] of anchors.entries()) {
    if(i===Math.max(0,active))a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
// The masthead always shows the time in Delhi, independent of the visitor's time zone.
function showDelhiTime(){
  const local = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const clock=one('#clock');
  function tick() {
    clock.dateTime=local.format(new Date());
    clock.textContent=clock.dateTime+' IST';
  }
  tick();
  setInterval(tick,10000);
}
root.classList.add('ready');
updateTheme();render();followHash();trackSection();
try{showDelhiTime()} catch {one('#clock').textContent='Delhi'}
document.addEventListener('scroll',trackSection,{passive:true});
window.addEventListener('resize',trackSection);

// A narrow screen shows the rooftops first. Let keyboard users pan to the train too.
const panorama = one('.panorama');
function adaptPanorama(){
  const scrollable = panorama.scrollWidth > panorama.clientWidth + 1;
  if(scrollable){
    panorama.setAttribute('tabindex','0');
    panorama.setAttribute('aria-description','Swipe or use the left and right keys to pan.');
  } else {
    panorama.removeAttribute('tabindex');
    panorama.removeAttribute('aria-description');
  }
}
adaptPanorama();
window.addEventListener('resize',adaptPanorama);
