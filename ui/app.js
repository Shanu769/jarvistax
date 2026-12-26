const services = [
  {id:'personal',name:'Personal filing',desc:'Federal and state returns for individuals and families.',words:'W-2 wages salary spouse child student 1040',docs:['Prior-year return','Income statements, including W-2s and 1099s','Records of payments and major life changes']},
  {id:'business',name:'Business filing',desc:'Return preparation for business owners and independent professionals.',words:'LLC freelancer partnership corporation schedule C 1065 1120',docs:['Prior business return, if available','Profit and loss statement and balance sheet','Payroll, contractor and estimated payment records']},
  {id:'cross',name:'US–India taxes',desc:'A review of income, residency and accounts across both countries.',words:'NRI cross border foreign international FBAR relocation',docs:['Travel and residency timeline','US and Indian income statements','Summary of foreign accounts and taxes paid']},
  {id:'planning',name:'Tax planning',desc:'Plan for changes in income, equity compensation and withholding.',words:'RSU investments stocks retirement withholding estimates',docs:['Recent pay statements','Equity or investment summaries','Expected changes in income']},
  {id:'notice',name:'IRS notice support',desc:'Understand a letter and prepare for the next response.',words:'audit letter deadline CP2000 state notice',docs:['The complete notice and its response date','Return for the tax year in question','Relevant payment or correspondence records']},
  {id:'review',name:'Return review',desc:'A second opinion on a draft or previously filed return.',words:'review amend amendment second opinion past year',docs:['The return you want reviewed','Supporting statements and schedules','Questions or discrepancies you want to discuss']}
];
const $=s=>document.querySelector(s);
const dialog=$('#dialog'), body=$('#dialogbody'), query=$('#query'), results=$('#results');
function stored(key){try{return localStorage.getItem('jarvis-'+key)}catch{return null}}
function save(key,value){try{localStorage.setItem('jarvis-'+key,value)}catch{}}
const guide = {
  personal:{title:'File my personal return',tag:'Individual & family',audiences:['individual'],phrase:'file my personal tax return',extra:'State returns or records of a move between states',scope:'Review wages, investment statements and family changes together to prepare your federal and state returns.'},
  business:{title:'File my business taxes',tag:'Business & self-employed',audiences:['business'],phrase:'file my business taxes',extra:'Year-end bank reconciliations and fixed asset purchases',scope:'Walk through your books, business structure and owner payments to identify the records your preparer needs.'},
  cross:{title:'File across two countries',tag:'US & India',audiences:['individual','cross'],phrase:'organize my US–India taxes',extra:'Both countries’ prior returns, if available',scope:'Map where you lived, worked and received income so your advisor can review your US and Indian filing questions together.'},
  planning:{title:'Plan for the year ahead',tag:'Year-round planning',audiences:['individual','business'],phrase:'check my estimated payments',extra:'Estimated payments already made this year',scope:'Discuss a stock vest, a change in salary or a new income stream and review how your withholding and scheduled payments fit the year ahead.'},
  notice:{title:'Understand a tax notice',tag:'IRS & state notices',audiences:['individual','business'],phrase:'understand an IRS notice',extra:'A timeline of earlier replies or calls',scope:'Identify what the notice asks for, the response date it gives and the records that can help explain the difference.'},
  review:{title:'Get a second opinion',tag:'Return review',audiences:['individual','business','cross'],phrase:'understand my previous returns',extra:'Any corrected or late-arriving income statements',scope:'Bring a draft or a previously filed return and the question that prompted your review. We’ll trace it back to the relevant statements.'}
};

const footerInfo={
  disclaimer:{title:'Disclaimer',sections:[
    ['Website information','The service descriptions and educational resources on this site are for general information. Individual advice depends on your facts, documents and the tax year involved.'],
    ['Filing and notice deadlines','If you have a filing deadline or a notice with a response date, raise it with your advisor. An inquiry or calendar booking does not submit documents to a tax authority.']
  ]},
  terms:{title:'Terms and conditions',sections:[
    ['Using this website','The service descriptions and educational resources provide general information. Your advisor will discuss the work, fee and engagement terms for your situation before you proceed.'],
    ['Requests and appointments','The request form asks for a follow-up. A scheduled introductory call is a conversation about your needs. Sending a request or booking a call does not file a return or extend a deadline.']
  ]},
  privacy:{title:'Privacy',sections:[
    ['Contact requests','The form stores your contact details, chosen service, plan, situation, message, submission time, reference and a broad page category so Jarvis can follow up. If you allow optional analytics, a recognized referral or campaign channel may also be retained privately with the inquiry to understand lead sources. Raw referrer URLs, search terms and campaign text are not included in this attribution; no form entries or tax details are sent to analytics. Keep tax documents, identification numbers and bank details out of this form.'],
    ['Preferences and booking','Your theme and motion preferences are saved in your browser. The booking button opens Cal.com, where you select a time and provide your scheduling details.'],
    ['Tax estimates','Estimator entries stay in the page until you choose to submit them. With your consent, Jarvis stores your contact details, estimate inputs and results privately and sends a summary to the existing inquiry Google Sheet for follow-up. Downloaded reports are saved to your device.']
  ]}
};
function showFooterInfo(key){
  const info=footerInfo[key];
  if(info)show('<h2 id="dtitle">'+info.title+'</h2>'+info.sections.map(([title,copy])=>'<h3>'+title+'</h3><p>'+copy+'</p>').join(''));
}
function show(content){body.innerHTML=content;dialog.scrollTop=0;if(!dialog.open)dialog.showModal();document.body.style.overflow='hidden';$('.close').focus()}
function service(id){
  const s=services.find(v=>v.id===id);if(!s)return;
  if(results)results.hidden=true;
  show('<div class="eyebrow">'+guide[id].tag+'</div><h2 id="dtitle">'+s.name+'</h2><div class="scope"><h3>What we’ll review</h3><p>'+guide[id].scope+'</p></div><h3>What to bring</h3><ul class="record-list">'+s.docs.map(v=>'<li>'+v+'</li>').join('')+'</ul><div class="dialog-actions"><button class="pill dark consult" data-pick="'+id+'">Ask about this service</button><a class="pill" href="/resources/blogs">Read tax insights</a></div>');
}

services.push({id:'bookkeeping',name:'Bookkeeping',docs:['Bank and credit card statements','Income and expense records','Prior financial reports'],desc:'Monthly records and reporting.'});
guide.bookkeeping={tag:'Bookkeeping',extra:'A summary of accounts and reporting needs',scope:'Review monthly records, reconciliations and reporting needs.'};
services.push({id:'foreign-reporting',name:'Foreign account & FBAR reporting',docs:['Highest annual balance for each foreign account','Foreign income and tax statements','Prior FBAR, Form 8938 or Form 3520 filings'],desc:'Foreign accounts, assets, gifts and information reporting.'});
guide['foreign-reporting']={tag:'Foreign reporting',extra:'Travel and residency timeline',scope:'Map foreign accounts, assets, income and transfers to the relevant US information returns.'};
services.push({id:'indian-tax',name:'Indian tax filing',docs:['PAN and prior Indian return','Form 26AS, AIS and income statements','India property, investment and TDS records'],desc:'India return support and US–India coordination.'});
guide['indian-tax']={tag:'India tax',extra:'US and India residency timeline',scope:'Review Indian income, TDS, residency and the records needed to coordinate both countries.'};
const bookUrl=document.querySelector('a[href*="cal.com"]').href;
function formMarkup(service='personal',plan=''){
  return '<form class="inquiry">'+(plan?'<p class="selected-plan">Selected plan: <strong>'+plan.replace(':',' · ')+'</strong></p>':'')+'<div class="form-category"><button type="button" data-audience="personal" aria-pressed="'+(service==='personal')+'">Personal taxes</button><button type="button" data-audience="business" aria-pressed="'+(service==='business')+'">My business</button></div><div class="form-grid"><label>First name<input name="firstName" required autocomplete="given-name" maxlength="60"></label><label>Last name<input name="lastName" required autocomplete="family-name" maxlength="60"></label><label>Email<input name="email" type="email" required autocomplete="email" maxlength="254"></label><label>Phone<input name="phone" type="tel" required autocomplete="tel" maxlength="30" placeholder="+1 555 000 0000"></label><label>Service<select name="service">'+services.map(s=>'<option value="'+s.id+'" '+(s.id===service?'selected':'')+'>'+s.name+'</option>').join('')+'</select></label><label>Your situation (optional)<select name="situation"><option value="">Select your situation</option><option>First-time filing</option><option>Prior-year return</option><option>Moved between states or countries</option><option>Business owner</option><option>Stock or rental income</option></select></label></div><label>Message (optional)<textarea name="message" rows="4" maxlength="2000" placeholder="Tell us what you would like help with"></textarea></label><input type="hidden" name="plan" value="'+plan+'"><label class="honeypot" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label><p class="form-note">Share a brief inquiry. Keep tax documents and identification numbers out of this form.</p><button class="pill book" type="submit">Get my personalized quote</button><p role="status"></p></form>';
}
// Attribution is attached only to an explicitly submitted inquiry, never sent to analytics.
// When optional analytics is off, retain the broad entry area only.
function leadAttribution(){
 const path=location.pathname.replace(/\/$/,'');
 const area=path===''?'home':(path==='/resources/blogs'||path.startsWith('/resources/blogs/'))?'blogs':
  ['services','pricing','resources','contact','about'].find(v=>path==='/'+v||path.startsWith('/'+v+'/'))||'other';
 const out={area};
 if(stored('analytics-opt')!=='yes')return out;
 const known=['google','bing','duckduckgo','linkedin','facebook','instagram','youtube','pinterest','whatsapp','email'];
 const source=(new URLSearchParams(location.search).get('utm_source')||'').toLowerCase();
 out.analyticsOptIn=true;
 if(known.includes(source)){out.channel=source;return out}
 try{
  if(!document.referrer){out.channel='direct-or-unknown';return out}
  const ref=new URL(document.referrer);
  if(ref.origin===location.origin){out.channel='internal';return out}
  const hosts={google:['google.com','google.co.in','google.co.uk','google.ca','google.com.au'],bing:['bing.com'],duckduckgo:['duckduckgo.com'],linkedin:['linkedin.com','lnkd.in'],facebook:['facebook.com','fb.com'],instagram:['instagram.com'],youtube:['youtube.com','youtu.be'],pinterest:['pinterest.com','pinterest.in','pin.it'],whatsapp:['whatsapp.com','wa.me']};
  out.channel=Object.keys(hosts).find(key=>hosts[key].some(host=>ref.hostname===host||ref.hostname.endsWith('.'+host)))||'other-referral';
 }catch{out.channel='direct-or-unknown'}
 return out;
}

function wireForm(form){
 const token=crypto.randomUUID();
 let pending=false,retryPayload=null;
 const {phone,service,plan}=form.elements;
 const chosen=service.value,chosenPlan=plan.value;
 const syncService=()=>{
  const audience=['business','bookkeeping'].includes(service.value)?'business':'personal';
  for(const b of form.querySelectorAll('[data-audience]'))b.setAttribute('aria-pressed',String(b.dataset.audience===audience));
  if(form.querySelector('.selected-plan')){
   const badge=form.querySelector('.selected-plan');
   badge.hidden=chosen!==service.value;
   plan.value=badge.hidden?'':chosenPlan;
  }
 };
 syncService();
 service.addEventListener('change',syncService);
 const submit=form.querySelector('[type=submit]');
 const required=[...form.querySelectorAll('[required]')];
 const lockFields=(locked)=>form.querySelectorAll('input,select,textarea,[data-audience]').forEach(field=>field.disabled=locked);
 const updateSubmit=()=>{
  const digits=phone.value.replace(/\D/g,'');
  const valid=/^[+()0-9 .-]+$/.test(phone.value)&&digits.length>=7&&digits.length<=15;
  phone.setCustomValidity(phone.value&&!valid?'Enter a phone number with 7–15 digits.':'');
  form.elements.email.setCustomValidity(form.elements.email.value&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.elements.email.value.trim())?'Enter a complete email address.':'');
  const fullName=form.elements.firstName.value.trim()+' '+form.elements.lastName.value.trim();
  form.elements.lastName.setCustomValidity(fullName.length>100?'First and last name together must fit within 100 characters.':'');
  submit.disabled=pending||(!retryPayload&&required.some(field=>!field.value.trim()||!field.validity.valid));
 };
 form.addEventListener('focusout',e=>{
  if(required.includes(e.target))e.target.parentElement.querySelector('.field-error').textContent=e.target.validationMessage;
 });
 for(const field of required){
  const message=document.createElement('small');message.className='field-error';message.id=(form.closest('dialog')?'popup-':'page-')+field.name+'-hint';
  field.setAttribute('aria-describedby',message.id);
  field.after(message);
  field.addEventListener('input',()=>message.textContent='');
 }
 updateSubmit();
 form.addEventListener('input',updateSubmit);
 form.addEventListener('change',updateSubmit);
 form.addEventListener('click',e=>{
  const tab=e.target.closest('[data-audience]');if(!tab)return;
  if(tab.getAttribute('aria-pressed')!=='true'){service.value=tab.dataset.audience;syncService()}
 });
 form.onsubmit=async e=>{
  e.preventDefault();
  updateSubmit();if(submit.disabled)return;
  const payload=retryPayload||Object.fromEntries(new FormData(form));
  const digits=payload.phone.replace(/\D/g,'');
  if(digits.length<7||digits.length>15){form.querySelector('[role=status]').textContent='Enter a phone number with 7–15 digits.';return}
  const button=submit,status=form.querySelector('[role=status]');
  pending=true;lockFields(true);button.disabled=true;status.textContent='Saving your inquiry…';
  let definitiveRejection=false;
  try{
   const res=await fetch('/api/consultations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,name:payload.firstName.trim()+' '+payload.lastName.trim(),token,attribution:leadAttribution()})});
   definitiveRejection=!res.ok&&res.status<500;
   const result=await res.json();if(!res.ok)throw Error(result.error||'Unable to save. Please try again.');
   if(!/^JGA-[A-F0-9]{8}$/.test(result.reference||''))throw Error('Confirmation could not be verified. Please retry.');
   form.innerHTML='<h3>Request received.</h3><p>Your reference is '+result.reference+'.</p>';
  }catch(error){
   pending=false;
   // Network failures and 5xx responses may follow a durable write. Preserve the
   // original payload until acknowledged, preventing changed details on retry.
   retryPayload=definitiveRejection?null:payload;
   lockFields(Boolean(retryPayload));
   button.textContent=retryPayload?'Retry my inquiry':'Get my personalized quote';
   status.textContent=error.message+(retryPayload?' Your original details are preserved for retry.':'');
   updateSubmit();
  }
 };
}
function consultation(id='personal',plan=''){
 show('<div class="eyebrow">GET IN TOUCH</div><h2 id="dtitle">Let’s talk about your needs.</h2><div class="contact-short"><a href="mailto:info@jarvistax.co">info@jarvistax.co</a><a href="'+bookUrl+'" target="_blank" rel="noopener noreferrer">Book a free 30-min call</a></div>'+formMarkup(id,plan));
 wireForm(body.querySelector('form'));
}
if($('#contact-form')){$('#contact-form').innerHTML=formMarkup();wireForm($('#contact-form form'))}
document.addEventListener('click',e=>{
 const svc=e.target.closest('[data-service]'),contact=e.target.closest('.consult'),info=e.target.closest('[data-info]');
 if(contact){
  const path=location.pathname.split('/');
  const context=['services','pricing'].includes(path[1])?path[2]:'';
  const pick=contact.dataset.pick||(context==='accounting'?'bookkeeping':services.find(s=>s.id===context)?.id);
  consultation(pick,contact.dataset.plan);
 }
 else if(info)showFooterInfo(info.dataset.info);
 else if(svc)service(svc.dataset.service);
 else if(e.target.closest('.close,.done')||e.target===dialog)dialog.close();
 if(results&&!e.target.closest('.search'))results.hidden=true;
});
dialog.addEventListener('close',()=>document.body.style.overflow='');
const menu=$('.menubtn'),nav=$('nav');
nav.id='main-navigation';menu.setAttribute('aria-controls',nav.id);
const mobileActions=document.createElement('div');mobileActions.className='nav-mobile-actions';
mobileActions.innerHTML='<button class="pill dark consult" type="button">Get in touch</button><a class="pill book" href="'+bookUrl+'" target="_blank" rel="noopener noreferrer">Book a free 30-min call</a>';
nav.append(mobileActions);
// Keep conversion actions within reach on phones without covering data-entry screens.
if(!/^\/contact\/?$/.test(location.pathname)&&!/^\/resources\/tax-estimators\/?$/.test(location.pathname)){
 const dock=document.createElement('aside');
 dock.className='mobile-contact-dock';
 dock.setAttribute('aria-label','Quick contact');
 dock.innerHTML='<button class="pill outline consult" type="button">Get in touch</button><a class="pill book" href="'+bookUrl+'" target="_blank" rel="noopener noreferrer">Free 30-min call</a>';
 const articlePick=document.querySelector('.article-side .consult[data-pick]')?.dataset.pick;
 if(articlePick)dock.querySelector('.consult').dataset.pick=articlePick;
 document.body.append(dock);
 document.body.classList.add('has-mobile-contact-dock');
}

function closeMenu(){
 nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu');menu.textContent='☰';
 for(const button of nav.querySelectorAll('.expand-nav')){button.setAttribute('aria-expanded','false');button.closest('.navgroup').classList.remove('expanded')}
}
menu.onclick=()=>{const open=!nav.classList.contains('open');closeMenu();if(open){nav.classList.add('open');menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label','Close menu');menu.textContent='×'}};
nav.addEventListener('click',e=>{if(e.target.closest('a,.consult'))closeMenu()});
document.addEventListener('click',e=>{if(!e.target.closest('header'))closeMenu()});
matchMedia('(min-width:1181px)').addEventListener('change',closeMenu);
for(const button of document.querySelectorAll('.expand-nav')){
 button.onclick=()=>{const group=button.closest('.navgroup'),open=group.classList.toggle('expanded');button.setAttribute('aria-expanded',String(open))};
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const wasOpen=nav.classList.contains('open');closeMenu();if(wasOpen)menu.focus();if(results)results.hidden=true}});
function setTheme(dark){document.documentElement.dataset.theme=dark?'dark':'light';$('.theme').textContent=dark?'☾':'☼';$('.theme').setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode')}
setTheme(stored('theme')==='dark');$('.theme').onclick=()=>{const dark=document.documentElement.dataset.theme!=='dark';setTheme(dark);save('theme',dark?'dark':'light')};
if(query){
 const search=()=>{const q=query.value.toLowerCase().trim();results.innerHTML=services.filter(s=>(s.name+' '+s.desc+' '+(s.words||'')).toLowerCase().includes(q)).map(s=>'<button data-service="'+s.id+'">'+s.name+'</button>').join('')||'<p>Try “filing”, “business” or “India”.</p>';if(q){
   const link=document.createElement('a');
   link.href='/resources/blogs?q='+encodeURIComponent(q);
   link.textContent='Search tax guides for “'+q+'”';results.append(link);
  }
  results.hidden=false};
 query.oninput=query.onfocus=search;
 document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!dialog.open&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.closest('input,select,textarea,[contenteditable]')){
   e.preventDefault();query.focus();
  }
 });
 query.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();results.querySelector('button,a')?.click()}};
}
document.querySelector('.filters')?.addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;for(const x of document.querySelectorAll('[data-filter]'))x.setAttribute('aria-pressed',String(x===b));for(const tile of document.querySelectorAll('#services .service-tile'))tile.hidden=b.dataset.filter!=='all'&&tile.dataset.category!==b.dataset.filter;});
const blogSearch=$('#blog-search');
if(blogSearch){
 const topic=$('#blog-topic'),more=$('#more-guides'),clear=$('#clear-guides');
 const normalize=value=>value.toLowerCase().replace(/[^a-z0-9]/g,'');
 const guides=[...document.querySelectorAll('[data-blog-card]')].map(card=>({
  card,text:normalize(card.querySelector('h2').textContent+' '+card.querySelector('p').textContent+' '+card.dataset.category)
 }));
 const filters=new URLSearchParams(location.search);
 blogSearch.value=filters.get('q')||'';
 if([...topic.options].some(o=>o.value===filters.get('topic')))topic.value=filters.get('topic');
 const batch=12;
 let limit=Math.max(batch,Math.min(guides.length,history.state?.limit||batch));
 function render(expand=false){
  const terms=blogSearch.value.trim().split(/\s+/).map(normalize).filter(Boolean);
  let total=0,firstNew;
  for(const {card,text} of guides){
   const matches=(!topic.value||card.dataset.category===topic.value)&&terms.every(word=>text.includes(word));
   const visible=matches&&++total<=limit;
   if(expand&&visible&&card.hidden&&!firstNew)firstNew=card;
   card.hidden=!visible;
  }
  const filtered=!!(blogSearch.value||topic.value);
  clear.hidden=!filtered;
  $('#guide-heading').textContent=!total?'No matching guides':filtered?'Matching guides':'Filing season picks';
  $('#blog-count').textContent=Math.min(total,limit)+' of '+total;
  more.hidden=total<=limit;
  more.textContent='Show '+Math.min(batch,Math.max(0,total-limit))+' more guides';
  history.replaceState({limit,search:blogSearch.value,topic:topic.value},'',location.pathname);
  firstNew?.focus();
 }
 if(history.state?.search!==undefined){blogSearch.value=history.state.search;topic.value=history.state.topic}
 const reset=()=>{limit=batch;render()};
 blogSearch.addEventListener('input',reset);
 topic.onchange=reset;
 clear.onclick=()=>{blogSearch.value=topic.value='';reset();blogSearch.focus()};
 more.onclick=()=>{limit+=batch;render(true)};
 render();
}
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
let paused=reduce.matches||stored('pause')==='1';
const hero=$('.hero');
if(hero){
 const slides=[
  ['US tax filing,','with a clear plan.','Federal, state and cross-border tax help. Know your scope and fee before work starts.','/services'],
  ['One team for all','your financial needs.','Discuss your filing needs and prepare your records with a clear plan.','/contact'],
  ['Individual taxes','starting at $49.','Explore Essential, Plus and Premium support for your return.','/pricing/individual'],
  ['Your business.','Our tax expertise.','Business filing starts at $250 for the Starter package.','/pricing/business'],
  ['Simplify your books.','Plan your next move.','Monthly bookkeeping and reports to prepare for tax season.','/services/bookkeeping']
 ];
 let active=0,touchX=0,transitioning=false;
 const slideArea=hero.querySelector('.slides');
 function render(i){
  if(transitioning)return;
  const next=(i+slides.length)%slides.length;
  const update=()=>{active=next;const s=slides[active];hero.querySelector('h1').innerHTML=s[0]+'<em>'+s[1]+'</em>';$('#hero-description').textContent=s[2]};
  if(reduce.matches){update();return}
  transitioning=true;
  slideArea.classList.add('slide-exit');
  setTimeout(()=>{
   update();slideArea.classList.remove('slide-exit');slideArea.classList.add('slide-enter');
   setTimeout(()=>{slideArea.classList.remove('slide-enter');transitioning=false},420);
  },360);
 }
 hero.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX},{passive:true});
 hero.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-touchX;if(Math.abs(dx)>60)render(active+(dx<0?1:-1))},{passive:true});
 const sync=()=>{document.body.classList.toggle('paused',paused);$('.motion').setAttribute('aria-pressed',String(paused));$('.motion').ariaLabel=paused?'Play animations':'Pause animations';$('.motion').title=paused?'Play animations':'Pause animations';$('.motion').textContent=paused?'▷':'Ⅱ'};
 $('.motion').onclick=()=>{paused=!paused;save('pause',paused?'1':'0');sync()};sync();
 reduce.addEventListener('change',e=>{if(e.matches){paused=true;sync()}});
 setInterval(()=>{if(!paused&&!document.hidden&&!dialog.open)render(active+1)},matchMedia('(max-width:680px)').matches?6000:4500);
 let taskIndex=0;setInterval(()=>{if(paused||document.hidden||dialog.open)return;taskIndex=(taskIndex+1)%6;const s=services[taskIndex];$('#current-task').textContent=guide[s.id].phrase;$('#current-task').dataset.service=s.id},3800);
}
reduce.addEventListener('change',e=>{if(e.matches){paused=true;document.body.classList.add('paused')}});
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
 const light=$('.dot-light'),pointer=$('.pointer');
 pointer.style.display='block';
 window.addEventListener('pointermove',e=>{if(paused||dialog.open)return;light.style.setProperty('--light-x',e.clientX+'px');light.style.setProperty('--light-y',e.clientY+'px');light.classList.add('on');pointer.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)'});
 document.addEventListener('pointerover',e=>pointer.classList.toggle('over',Boolean(e.target.closest('a,button,input,select,summary'))));
 document.documentElement.addEventListener('pointerleave',()=>{light.classList.remove('on');pointer.style.display='none'});
 document.documentElement.addEventListener('pointerenter',()=>pointer.style.display='block');
}

// Optional display-only guidance on existing home, pricing and service pages.
// The original HTML and all navigation/booking functions work without it.
if (/^\/(?:pricing(?:\/(?:individual|business|bookkeeping))?|services\/(?:individual|business|foreign-reporting|indian-tax|bookkeeping|accounting))?\/?$/.test(location.pathname)) {
  import('/client-journey.js').catch(() => {});
}
