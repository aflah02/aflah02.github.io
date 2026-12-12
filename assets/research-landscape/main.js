'use strict';
const one = selector => document.querySelector(selector);
const many = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const list = one('.paper-list'), papers = many('.paper');
const query = one('#query'), year = one('#year'), topic = one('#topic'), kind = one('#kind'), oral = one('#oral');
const filters = one('#filters'), options = one('#options'), selected = one('#selected'), all = one('#all');
const nav = one('nav'), menu = one('#menu-toggle'), profiles = one('#profiles'), theme = one('#theme');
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
  const searching = Boolean(query.value.trim() || topic.value || kind.value || year.value || oral.checked);
  if(searching) curated = false;
  list.classList.toggle('curated',curated);
  list.classList.toggle('all-papers',!curated);
  selected.setAttribute('aria-pressed',String(curated));
  all.setAttribute('aria-pressed',String(!curated));
  if(curated!==lastMode){
    const order = curated ? [...picks,...papers.filter(p=>p.dataset.rank==='0')] : papers;
    list.append(...order);
    lastMode=curated;
  }
  let hits = 0;
  for (const p of papers) {
    const d = p.dataset;
    const match = (!curated || d.rank !== '0') && (!year.value || year.value===d.year) &&
      d.tags.includes(topic.value) && (!kind.value || d.kind===kind.value) &&
      (!oral.checked || d.oral==='1') && words.every(w => searchText.get(p).includes(w));
    p.hidden = !match;
    if(match) hits++;
  }
  one('#result-info').hidden=!searching;
  const labels=[topic.value && topic.selectedOptions[0].text,year.value,kind.value && kind.selectedOptions[0].text,oral.checked && 'Oral'].filter(Boolean);
  one('#total').textContent=hits ? [hits+(hits===1?' entry':' entries'),...labels].join(' · ') : 'No matches. Try a different topic, year or keyword.';
  one('#browse').hidden=!curated;
  for(const a of many('.pin')){
    if(a.dataset.tag===topic.value)a.setAttribute('aria-current','true');
    else a.removeAttribute('aria-current');
  }
}
function showOptions(show) {
  filters.setAttribute('aria-expanded',String(show));
  options.hidden=!show;
}
function reset(toSelected=false) {
  query.value=topic.value=kind.value=year.value='';
  oral.checked=false;
  curated=toSelected;
  showOptions(false);
}
function setHash(id){
  if(slug()!==id)history.replaceState(null,'','#'+id);
}
function goToPapers() {
  const heading=one('#publication-title');
  heading.focus({preventScroll:true});
  one('#publications').scrollIntoView();
}
function chooseTopic(key) {
  reset();
  topic.value=key;
  showOptions(true);
  render();
  goToPapers();
}
for (const item of many('[data-tag]')) {
  const key=item.dataset.tag;
  const name=[...topic.options].find(o=>o.value===key).text;
  item.setAttribute('aria-label','View '+papers.filter(p=>p.dataset.tags.includes(key)).length+' entries on '+name);
  if(item.tagName==='A'){
    item.href='#topic-'+key;
    item.querySelector('span').dataset.count=String(papers.filter(p=>p.dataset.tags.includes(key)).length);
  }
  item.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();
    if(slug()!=='topic-'+key) history.pushState(null,'','#topic-'+key);
    chooseTopic(key);
  });
}
function manualFilter(){
  if(slug().startsWith('topic-')||papers.some(p=>p.id===slug()))setHash('publications');
  render();
}
for(const field of [year,topic,kind,oral])field.addEventListener('change',manualFilter);
query.addEventListener('input',manualFilter);
selected.onclick=()=>{reset(true);manualFilter()};
all.onclick=()=>{reset();manualFilter()};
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
  const action = root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  theme.setAttribute('aria-label',action);
  theme.title = action;
}
theme.onclick=()=>{
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('ak-theme',root.dataset.theme)}catch{}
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
root.classList.add('ready');
updateTheme();render();followHash();trackSection();
document.addEventListener('scroll',trackSection,{passive:true});
window.addEventListener('resize',trackSection);
