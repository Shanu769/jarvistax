import {directory,relatedLinks,serviceTiles} from './presentation.mjs';
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {estimatorPage} from './estimator-page.mjs';
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const settings=await read('content/settings.json'),catalog=await read('content/catalog.json'),pricing=await read('content/pricing.json');
// Keep the current working hostname until the custom domain is live and verified.
const siteUrl=new URL(process.env.SITE_URL||settings.siteUrl||'https://jarvistax.vercel.app').origin;
await rm('ui/resources/blogs',{recursive:true,force:true});
await rm('ui/resources/filing-checklist.html',{force:true});
await rm('ui/how-it-works.html',{force:true});
let template=await readFile('content/home.html','utf8');
// Publish the existing Jarvis monogram as a crawler-accessible square favicon.
template=template.replace(/<link rel="icon" href="[^"]*">/,'<link rel="icon" type="image/svg+xml" sizes="any" href="/jarvis-icon.svg">');
await mkdir('ui',{recursive:true});
await writeFile('ui/jarvis-icon.svg','<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="#6741e9"/><path d="M25 8v16q0 9-15 6l2-6q6 2 6-2V8z" fill="white"/></svg>');
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const booking='<a class="pill book" href="'+settings.booking+'" target="_blank" rel="noopener noreferrer">Book a free 30-min call</a>';
const links={services:'/services',pricing:'/pricing',checklist:'/resources/blogs',process:'/about',contact:'/contact',about:'/about',top:'/'};
for(const [old,url] of Object.entries(links))template=template.replaceAll('href="#'+old+'"','href="'+url+'"');
const mega=Object.entries(catalog).map(([id,s])=>'<a href="/services/'+id+'"><b>'+esc(s.name)+'</b><small>'+esc(s.intro)+'</small></a>').join('')+'<a class="mega-all" href="/services"><b>View all service pages</b><small>Tax filing, reporting, planning and bookkeeping.</small></a>';
const resources='<a href="/resources/state-tax-filing"><b>US State Tax Filing</b><small>All 50 states, filing records and official resources.</small></a><a href="/resources/tax-estimators"><b>Tax Estimators</b><small>Your details, your numbers and your estimate.</small></a><a href="/resources/refund-payments"><b>Refund &amp; Payment Center</b><small>Official federal and state gateways.</small></a><a href="/resources/blogs"><b>Blogs</b><small>Detailed Jarvis tax guides and worked examples.</small></a>';
template=template.replace(/<nav aria-label="Main">.*?<\/nav>/s,'<nav aria-label="Main"><div class="navgroup"><a href="/services">Services</a><button class="expand-nav" aria-expanded="false" aria-controls="service-menu" aria-label="Expand services"><span class="chevron" aria-hidden="true"></span></button><div id="service-menu" class="mega">'+mega+'</div></div><a href="/pricing">Pricing</a><div class="navgroup"><a href="/resources">Resources</a><button class="expand-nav" aria-expanded="false" aria-controls="resource-menu" aria-label="Expand resources"><span class="chevron" aria-hidden="true"></span></button><div id="resource-menu" class="mega resource-menu">'+resources+'</div></div><a href="/about">About us</a><a href="/contact">Contact us</a></nav>');
template=template.replace('<button data-check="business">Records to gather</button>','<a href="/services/bookkeeping">Records to gather</a>');
template=template.replaceAll('<span class="monogram">','<span class="monogram" aria-hidden="true">');
template=template.replaceAll('aria-label="Jarvis Global Advisory home"','title="Jarvis Global Advisory home"');
for(const [key,label] of [['privacy','Privacy Policy'],['terms','Terms &amp; Conditions'],['disclaimer','Disclaimer']]){
 template=template.replace('<button data-info="'+key+'">'+label+'</button>','<a href="/'+key+'">'+label+'</a>');
}
template=template.replaceAll('info@jarvistax.co',settings.email).replaceAll('{{booking}}',settings.booking);
template=template.replace('<script defer src="/interact.js"></script>','<script defer src="/app.js"></script>');
// Vercel injects its own same-origin analytics script path at build time.
// The legacy route was confirmed to serve Vercel analytics JavaScript on this project's current deployment and preview. The consent loader separately verifies the official HTTPS origin before loading it.
let analyticsPath='';
try { analyticsPath=JSON.parse(process.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG||'{}').analytics?.scriptSrc||''; } catch {}
if(!/^\/(?:[A-Za-z0-9_-]+\/)+script\.js$/.test(analyticsPath)) analyticsPath='';
if(!analyticsPath) analyticsPath='/_vercel/insights/script.js';
if(analyticsPath){
 template=template.replace('<script defer src="/app.js"></script>','<script defer src="/google-analytics-consent.js"></script><script defer src="/app.js"></script>');
 template=template.replace('</head>','<script defer src="/analytics-consent.js" data-script-src="'+esc(analyticsPath)+'"></script></head>');
 template=template.replace('<div class="footer-base">','<div id="analytics-preferences" class="analytics-preferences" hidden><p><strong>Optional website analytics</strong> · Off unless you allow it.</p><div class="analytics-actions"><button type="button" data-analytics-opt="yes" aria-pressed="false">Allow analytics</button><button type="button" data-analytics-opt="no" aria-pressed="true">Keep analytics off</button></div><p id="analytics-state" role="status"></p></div><div id="google-analytics-preferences" class="analytics-preferences" hidden><p><strong>Optional Google Analytics</strong> · Separately off unless you allow it. Measures eligible public page visits using cookies; no advertising or form tracking. <a href="/privacy">Privacy details</a>.</p><div class="analytics-actions"><button type="button" data-google-analytics-opt="yes" aria-pressed="false">Allow Google Analytics</button><button type="button" data-google-analytics-opt="no" aria-pressed="true">Keep Google Analytics off</button></div><p id="google-analytics-state" role="status"></p></div><div class="footer-base">');
}
const head=template.slice(0,template.indexOf('<main id="main">'));
const tail=template.slice(template.indexOf('<footer id="footer"'));
const page=(title,content)=>head.replace(/<title>.*?<\/title>/,'<title>'+esc(title)+' · Jarvis Global Advisory</title>').replace(/name="description" content="[^"]*"/,'name="description" content="'+esc(title+' from Jarvis Global Advisory. Explore your options and book a free introductory call.')+'"')+'<main id="main">'+content+'</main>'+tail;
const intro=(label,title,copy)=>'<section class="section page-intro"><a class="breadcrumb" href="/">Home</a><div class="eyebrow">'+label+'</div><h1>'+title+'</h1><p>'+copy+'</p></section>';
const cta='<section class="section"><div class="call-banner"><div><h2>Let’s talk through your next step.</h2><p>Bring your questions and a summary of your situation.</p><div class="cta-pair"><button class="pill consult">Get in touch</button>'+booking+'</div></div><ul><li>Choose the right service</li><li>Discuss your records and deadlines</li><li>Confirm the scope and quote</li></ul></div></section>';
const routes={};
const serviceSearchCopy={
 individual:{heading:'US Individual Tax Filing',description:'Get help with US individual tax returns (Form 1040 or 1040-NR), federal and state filing questions, W-2 and investment income, and prior-year returns.'},
 business:{heading:'US Small Business Tax Filing',description:'Discuss US business tax returns for sole proprietors, LLCs, partnerships, S corporations and C corporations, including records and filing deadlines.'},
 'foreign-reporting':{heading:'US Foreign Account & FBAR Reporting',description:'Get support with US foreign account reporting questions, including FBAR, FATCA Form 8938, foreign income and foreign tax credit coordination.'},
 'indian-tax':{heading:'US–India Tax Filing & NRI Advisory',description:'Discuss Indian income-tax filing, NRI matters, Indian property and investments, and coordination with your US tax reporting.'},
 bookkeeping:{heading:'Small Business Bookkeeping & Accounting',description:'Get help preparing business records for tax filing through monthly bookkeeping, reconciliations, financial reports and catch-up work.'}
};
const serviceGuideSlugs={
  "individual": [
    "first-time-filer-checklist",
    "how-to-read-form-w-2-before-filing",
    "moving-between-states-during-the-year",
    "remote-work-and-multi-state-returns",
    "form-1040-nr-filing-guide",
    "prior-year-return-amendments"
  ],
  "business": [
    "single-member-llc-federal-filing",
    "form-1065-filing-guide",
    "form-1120-s-filing-guide",
    "form-1120-filing-guide",
    "schedule-c-expense-categories",
    "qualified-business-income-deduction"
  ],
  "foreign-reporting": [
    "fbar-aggregate-balance-calculation",
    "fatca-form-8938-thresholds",
    "foreign-gift-reporting-on-form-3520",
    "foreign-tax-credit-and-form-1116",
    "indian-mutual-funds-and-pfic-rules",
    "nri-us-tax-filing-checklist"
  ],
  "indian-tax": [
    "indian-itr-for-us-residents",
    "nri-us-tax-filing-checklist",
    "rnor-status-and-india-tax-filing",
    "dtaa-relief-documentation",
    "tds-and-form-26as-reconciliation",
    "sale-of-indian-property-and-us-reporting"
  ],
  "bookkeeping": [
    "month-end-bookkeeping-checklist",
    "catch-up-bookkeeping-before-filing",
    "business-and-personal-money-separation",
    "reconcile-stripe-or-paypal-payouts-to-sales",
    "avoiding-duplicate-credit-card-expenses",
    "recording-owner-cash-put-into-a-business"
  ]
};
const serviceGuideLabels={individual:'Prepare your individual return',business:'Prepare your business return','foreign-reporting':'Review foreign reporting questions','indian-tax':'Coordinate US and India tax records',bookkeeping:'Get your business records filing-ready'};
// Publish the existing footer information unchanged at accessible, linkable URLs.
const legal={
 privacy:{title:'Privacy',sections:[
    ['Contact requests','The form stores your contact details, chosen service, plan, situation, message, submission time, reference and a broad page category so Jarvis can follow up. If you allow optional analytics, a recognized referral or campaign channel may also be retained privately with the inquiry to understand lead sources. Raw referrer URLs, search terms and campaign text are not included in this attribution; no form entries or tax details are sent to analytics. Keep tax documents, identification numbers and bank details out of this form.'],
  ['Preferences and booking','Your theme and motion preferences are saved in your browser. The booking button opens Cal.com, where you select a time and provide your scheduling details.'],
  ...(analyticsPath?[['Optional website analytics','If you allow it, Vercel Web Analytics counts visits to selected public pages. Contact, estimator and private paths are excluded; query strings and URL fragments are removed from pageview URLs. Form entries, tax details and custom events are not sent by this integration. Your choice is remembered in this browser and you can disable future tracking in the footer.']]:[]),
  ['Optional Google Analytics','Separately, you may explicitly opt in to Google Analytics 4 for eligible public pages on jarvistax.vercel.app. Google Analytics uses cookies to measure page visits and general traffic information. Advertising features, automatic form interaction measurement and enhanced measurement are disabled; contact and tax estimator pages, URLs with query strings or fragments, and sensitive referrers are excluded. We do not send tax information, contact forms, account numbers or other personally identifiable information to Google Analytics. You can keep it off or withdraw consent from the separate footer controls; Google Analytics is not loaded unless you opt in. See <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">how Google uses information from sites that use its services</a>.'],
  ['Tax estimates','Estimator entries are calculated in your browser without being saved to local storage. If you submit the report form with consent, your contact details, normalized estimate inputs, calculation results, model version and submission reference are stored privately for Jarvis follow-up. A calculation summary is sent to the same Jarvis inquiry Google Sheet. Closing or resetting an unsubmitted estimate clears it from the page; it does not delete a request already submitted. Reports download to your device.']
 ]},
 terms:{title:'Terms and conditions',sections:[
  ['Using this website','The service descriptions and educational resources provide general information. Your advisor will discuss the work, fee and engagement terms for your situation before you proceed.'],
  ['Requests and appointments','The request form asks for a follow-up. A scheduled introductory call is a conversation about your needs. Sending a request or booking a call does not file a return or extend a deadline.']
 ]},
 disclaimer:{title:'Disclaimer',sections:[
  ['Website information','The service descriptions and educational resources on this site are for general information. Individual advice depends on your facts, documents and the tax year involved.'],
  ['Filing and notice deadlines','If you have a filing deadline or a notice with a response date, raise it with your advisor. An inquiry or calendar booking does not submit documents to a tax authority.']
 ]}
};
for(const [key,info] of Object.entries(legal)){
 routes['/'+key]=page(info.title,'<section class="section page-intro"><a class="breadcrumb" href="/">Home</a><h1>'+info.title+'</h1></section><article class="section legal-copy">'+info.sections.map(([title,copy])=>'<section><h2>'+title+'</h2><p>'+copy+'</p></section>').join('')+'</article>');
}
const tiles=serviceTiles(catalog,esc);
routes['/services']=page('Services',intro('SERVICES','Support for every stage.','Explore individual, business, cross-border and bookkeeping support.')+'<section class="section tile-grid">'+tiles+'</section>'+cta);
for(const [id,s] of Object.entries(catalog)){
 const searchCopy=serviceSearchCopy[id];
 routes['/services/'+id]=page(searchCopy?.heading||s.name,intro('SERVICES',esc(searchCopy?.heading||s.name),esc(searchCopy?.description||s.intro))+'<section class="section service-detail"><div><h2>What we can help with</h2><ul>'+s.items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div><aside><h3>Prepare for your conversation</h3><p>Bring recent returns, relevant statements and a short timeline. We’ll confirm the filing years, scope, deadline and quote before work begins.</p><a class="pill outline" href="/resources/blogs">Read tax insights</a><a class="pill outline" href="/pricing/'+(id==='foreign-reporting'||id==='indian-tax'?'individual':id)+'">View pricing</a></aside></section>'+cta.replace('class="pill consult"','class="pill consult" data-pick="'+(id==='individual'?'personal':id)+'"'));
}
routes['/services/accounting']=routes['/services/bookkeeping'].replaceAll('<title>Bookkeeping &amp; accounting','<title>Accounting');
function pricePage(category){
 const d=pricing[category];
 return page(d.title+' pricing',intro('PRICING','Compare our plans.', 'We confirm your fee before work begins. Choose a service to see what each plan covers.')+'<section class="section pricing-content"><div class="price-tabs">'+Object.entries(pricing).map(([id,v])=>'<a '+(id===category?'aria-current="page"':'')+' href="/pricing/'+id+'">'+v.title+'</a>').join('')+'</div><h2>'+d.title+'</h2><div class="price-grid">'+d.plans.map(p=>'<article class="price-card"><h3>'+p.name+'</h3><p class="plan-tag">'+p.tag+'</p><div class="price">'+(p.price===null?'Quote':'<small>From</small> $'+p.price)+'</div><p class="unit">'+(p.price===null?'after an introductory consultation':d.unit)+'</p><ul>'+p.features.map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul><button class="pill '+(p===d.plans[1]?'book':'outline')+' consult" data-plan="'+category+':'+p.name+'" data-pick="'+(category==='individual'?'personal':category)+'">'+(p.price===null?'Get a custom quote':'Choose '+p.name)+'</button></article>').join('')+'</div><div class="price-help"><h3>Add-ons and complex work</h3><p>Additional states, entities, properties, foreign reporting, catch-up bookkeeping, amendments and notice responses may change the fee. Request one complete quote for the full scope.</p><details><summary>How is my final price confirmed?</summary><p>We review the forms and records involved, identify add-ons, then confirm the scope and fee before work starts.</p></details><details><summary>What should I bring to the first call?</summary><p>Bring the tax year, a list of income or business activities, the states or countries involved and any deadline or notice date.</p></details></div></section>'+cta.replace('class="pill consult"','class="pill consult" data-pick="'+(category==='individual'?'personal':category)+'"'));
}
for(const category of Object.keys(pricing))routes['/pricing/'+category]=pricePage(category);
routes['/pricing']=pricePage('individual');
const contact=intro('CONTACT','Start the right conversation.','Tell us the filing year, deadline and service you need. Please keep tax documents, SSNs and bank details out of this form.')+'<section class="section contact-layout compact-contact"><aside><h2>Connect with Jarvis.</h2><p>Individual returns, business filings, foreign reporting, India tax matters and bookkeeping.</p><div class="contact-method"><b>Email</b><a class="textlink" href="mailto:'+settings.email+'">'+settings.email+'</a></div><div class="contact-method"><b>Consultation</b><p>Choose your time zone on the calendar for a free 30-minute Google Meet. If no slot fits your US schedule, use the inquiry form to request a preferred callback time and time zone.</p></div><div class="contact-options">'+booking+'</div><div class="safety-card"><b>Protect your information</b><p>Send only a short description. Secure document-sharing steps are discussed after the scope is confirmed.</p></div></aside><div id="contact-form"></div></section>';
routes['/contact']=page('Contact us',contact);
routes['/about']=page('About us',intro('ABOUT JARVIS','Clear guidance for connected financial lives.','Jarvis Global Advisory supports individuals, families and business owners whose tax questions may cross states, entities or countries.')+'<section class="section about-story"><div><div class="eyebrow">WHO WE ARE</div><h2>One team, one clear view.</h2><p>We bring US tax filing, business compliance, foreign reporting, India tax support and bookkeeping into one coordinated conversation. The goal is simple: understand the facts, explain the choices and keep the next step visible.</p></div><div class="value-grid"><article><b>Clarity first</b><p>Plain-language explanations before decisions are made.</p></article><article><b>Scope before work</b><p>Services, records, timing and fees are confirmed up front.</p></article><article><b>Connected support</b><p>Individual, business and cross-border facts are reviewed together.</p></article><article><b>Year-round thinking</b><p>Filing is connected to notices, estimates and future planning.</p></article></div></section><section class="section about-story"><div><div class="eyebrow">BEFORE YOU ENGAGE</div><h2>Know who is handling your return.</h2><p>During the introductory call, ask who will prepare and review your return, what relevant qualifications and experience they have, and how documents will be exchanged securely. Confirm the service, timing and fee before sending tax records or starting work.</p></div><div class="value-grid"><article><b>Free 30-minute consultation</b><p>Discuss your filing year, states, income types and questions without uploading tax documents.</p></article><article><b>Clear scope and pricing</b><p>Review what is included and any additional forms or services before you commit.</p></article><article><b>Official tax resources</b><p>Check source links in our <a href="/resources/blogs">tax guides</a> and <a href="/resources/state-tax-filing">state filing directory</a>.</p></article><article><b>Privacy first</b><p>Keep identification numbers and tax documents out of the initial inquiry. See our <a href="/privacy">privacy notice</a>.</p></article></div></section><section class="section practice-grid"><div><div class="eyebrow">PRACTICE AREAS</div><h2>Built around the situations clients actually face.</h2></div><div class="tile-grid">'+tiles+'</div></section>'+cta);
const refs=await read('content/references.json');
const blogs=await read('content/blogs.json');
for(const b of blogs) {
  const count=(b.summary+' '+b.detail+' '+b.example+' '+b.nextStep).split(/\s+/).length;
  b.read=Math.max(1,Math.ceil(count/200))+' min read';
  const sources=b.sources.map(key=>{
    const {label,url}=refs[key];
    return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>';
  }).join('');
  b.body='<section><h2>What to check</h2>'+b.detail.split(/\n{2,}/).map(paragraph=>'<p>'+esc(paragraph)+'</p>').join('')+'</section>'+
    '<section class="example"><h2>Example</h2><p>'+esc(b.example)+'</p></section>'+
    '<section><h2>'+esc(b.nextHeading||'Your next step')+'</h2><p>'+esc(b.nextStep)+'</p></section>'+
    '<section><h2>Sources</h2><div class="official-links">'+sources+'</div></section>';
}
const slugs=new Set(blogs.map(b=>b.slug));
if(slugs.size!==blogs.length || blogs.some(b=>!b.related.every(slug=>slugs.has(slug)&&slug!==b.slug))) throw Error('Duplicate guide or invalid related link');
const guideBySlug=new Map(blogs.map(b=>[b.slug,b]));
for(const [id,guideSlugs] of Object.entries(serviceGuideSlugs)){
 if(!catalog[id]||guideSlugs.some(slug=>!guideBySlug.has(slug))) throw Error('Invalid service guide selection: '+id);
 const guides=guideSlugs.map(slug=>guideBySlug.get(slug));
 const section='<section class="section further" aria-label="Relevant tax guides"><h2>'+esc(serviceGuideLabels[id])+'</h2><p>Start with these practical guides, then discuss the filing scope and records with Jarvis.</p>'+guides.map(g=>'<a href="/resources/blogs/'+g.slug+'">'+esc(g.title)+'</a>').join('')+'</section>';
 const route='/services/'+id;
 routes[route]=routes[route].replace('<section class="section"><div class="call-banner">',section+'<section class="section"><div class="call-banner">');
}
// Keep the alternate accounting route identical to its canonical service page.
routes['/services/accounting']=routes['/services/bookkeeping'].replaceAll('<title>Bookkeeping &amp; accounting','<title>Accounting');
const resourceCards='<a class="resource-feature" href="/resources/tax-estimators"><span>01</span><div><h2>Tax Estimators</h2><p>Explore a 2026 federal estimate and download a line-by-line planning report.</p><b>Start your estimate</b></div></a><a class="resource-feature" href="/resources/refund-payments"><span>02</span><div><h2>Refund &amp; Payment Center</h2><p>Official federal and state refund, payment and account-access gateways in one place.</p><b>Open the center</b></div></a><a class="resource-feature" href="/resources/blogs"><span>03</span><div><h2>Blogs</h2><p>'+blogs.length+' practical articles for individuals, businesses, planning and US–India tax situations.</p><b>Explore all blogs</b></div></a><a class="resource-feature" href="/resources/state-tax-filing"><span>04</span><div><h2>US State Tax Filing</h2><p>Find filing preparation guidance and official resources for all 50 states and DC.</p><b>Find your state</b></div></a>';
routes['/resources']=page('Resources',intro('RESOURCES','Useful tools, not just links.','Explore tax estimators, state filing resources, official refund and payment gateways, and Jarvis tax guides.')+'<section class="section resource-hub">'+resourceCards+'</section>'+cta);
routes['/resources/tax-estimators']=page('Tax Estimators',estimatorPage());
const federalGateways=[['https://www.irs.gov/wheres-my-refund','Federal refund status'],['https://www.irs.gov/payments','Federal payment portal'],['https://www.irs.gov/payments/your-online-account','IRS Online Account setup'],['https://www.irs.gov/payments/direct-pay','IRS Direct Pay'],['https://www.irs.gov/payments/pay-your-taxes-by-debit-or-credit-card','Pay federal tax by card'],['https://www.irs.gov/businesses/business-tax-account','IRS Business Tax Account']];
const stateGateways=[['https://taxadmin.org/state-tax-agencies/','All-state refund and payment directory'],['https://www.ftb.ca.gov/','California Franchise Tax Board'],['https://www.tax.ny.gov/','New York Tax Department'],['https://www.nj.gov/treasury/taxation/','New Jersey Division of Taxation'],['https://tax.ohio.gov/','Ohio Tax Portal'],['https://mypath.pa.gov/','Pennsylvania myPATH'],['https://tax.illinois.gov/','Illinois Department of Revenue'],['https://gtc.dor.ga.gov/','Georgia Tax Center'],['https://www.ncdor.gov/','North Carolina Department of Revenue'],['https://comptroller.texas.gov/taxes/','Texas Comptroller'],['https://dor.wa.gov/','Washington Department of Revenue']];
const gatewayCards=(items,label)=>items.map(([url,title])=>'<a class="gateway" href="'+url+'" target="_blank" rel="noopener noreferrer"><small>'+label+'</small><h3>'+title+'</h3><span>Open official gateway ↗</span></a>').join('');
routes['/resources/refund-payments']=page('Refund & Payment Center',intro('REFUND & PAYMENT CENTER','Official gateways, one clear starting point.','Check a refund, make a payment or access a tax account using the official government destination.')+'<section class="section safety-banner"><b>Security reminder</b><p>Jarvis will never ask for your IRS, ID.me, bank or state-portal password. Confirm the government domain before entering personal information.</p></section><section class="section gateway-section"><div class="sectionhead"><div><div class="eyebrow">FEDERAL</div><h2>IRS refund and payment tools.</h2></div></div><div class="gateway-grid">'+gatewayCards(federalGateways,'IRS.GOV')+'</div></section><section class="section gateway-section"><div class="sectionhead"><div><div class="eyebrow">STATE</div><h2>State tax gateways.</h2></div></div><div class="gateway-grid">'+gatewayCards(stateGateways,'OFFICIAL STATE SITE')+'</div></section><section class="section deadline-note"><h2>Before you submit a payment</h2><ol><li>Confirm the tax type and tax year.</li><li>Verify the taxpayer or business name and identification information.</li><li>Save the confirmation number and payment receipt.</li></ol></section>'+cta);
const stateResources=await read('content/state-tax-resources.json');
if(stateResources.length!==51||new Set(stateResources.map(r=>r.slug)).size!==51||!stateResources.some(r=>r.state==='District of Columbia'))throw Error('State tax resource directory must contain 50 states and DC');
const stateRoute='/resources/state-tax-filing';
const stateLink='<a class="pill outline" href="'+stateRoute+'">Explore tax filing by state</a>';
const ext=(href,label)=>'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>';
const stateCases=[
 ['Lived in one state','Gather your W-2 state wage and withholding boxes, estimated payments, prior state return and your home address history. Confirm that your work, rental and business income have not created a filing obligation elsewhere.'],
 ['Moved between states','List move dates and addresses. Keep pay statements before and after the move, and records of rental and investment income. State residency and source rules differ, so identify which returns and credits need reviewing.'],
 ['Remote work or commuting','Record the location of your employer, the states where you physically worked, payroll withholding, and any employer-required remote work arrangement. Work location, domicile and applicable reciprocal agreements can affect the filings.'],
 ['Business in multiple states','List registration states, employee and contractor locations, sales and inventory locations, entity type, and any notices. State income, franchise, sales and payroll taxes are separate questions from a federal return.'],
 ['No general state income tax','Do not assume there is nothing to file. Federal requirements, income sourced to another state, and state business, excise or local obligations may still matter. Check the tax year and the appropriate official agency.']
];
const stateIndex='<nav class="state-index" aria-label="Jump to a state">'+stateResources.map(r=>'<a href="#state-'+esc(r.slug)+'">'+esc(r.state)+'</a>').join('')+'</nav>';
const stateCards=stateResources.map(r=>'<li class="state-card" id="state-'+esc(r.slug)+'"><h3>'+esc(r.state)+'</h3>'+(r.note?'<p>'+esc(r.note)+'</p>':'')+'<ul>'+ (r.topicUrl?'<li>'+ext(r.topicUrl,r.topicLabel)+'</li>':'')+(r.forms?'<li>'+ext(r.forms,'State tax forms and information')+'</li>':'')+'<li>'+ext(r.irs,'IRS directory: state business and tax links')+'</li>'+(!r.forms?'<li>'+ext('https://taxadmin.org/state-tax-forms/','Find state forms in the tax administrator directory')+'</li>':'')+'</ul></li>').join('');
const stateHub=intro('US STATE TAX RESOURCES','US State Tax Filing Guide: All 50 States','Filing a US return for tax year 2026? Identify state and federal filing questions, prepare your records, and find official links for every state and Washington, DC.')+
 '<section class="section state-overview"><h2>Which state tax records should you prepare?</h2><p>Federal and state returns are separate. A move, remote job, rental property or business activity can create questions in more than one state. The requirements depend on where you live, where your income comes from and the tax year.</p><div class="state-case-grid">'+stateCases.map(([title,body])=>'<article class="state-card"><h3>'+esc(title)+'</h3><p>'+esc(body)+'</p></article>').join('')+'</div><p class="state-note">The guidance is educational, not a determination that a return is required. State agencies publish tax-year-specific forms and rules; consult those sources and confirm your filing scope before work begins.</p><div class="cta-pair"><a class="pill outline" href="/services/individual">Individual tax filing</a><a class="pill outline" href="/services/business">Business tax filing</a></div></section>'+
 '<section class="section state-directory" aria-labelledby="state-directory-title"><h2 id="state-directory-title">Find state tax forms and official resources</h2><p>Choose a state to jump to its reference links. All 50 states and the District of Columbia are included. For general government links, we use the IRS state-by-state directory; some records also include direct agency guidance and tax forms.</p>'+stateIndex+'<ul class="state-card-grid">'+stateCards+'</ul></section>'+
 '<section class="section further"><h2>Related US tax filing guides</h2>'+['first-time-filer-checklist','moving-between-states-during-the-year','remote-work-and-multi-state-returns','multi-state-move-tax-planning','how-to-check-a-state-refund'].map(slug=>'<a href="/resources/blogs/'+slug+'">'+esc(guideBySlug.get(slug).title)+'</a>').join('')+'<a href="/resources/refund-payments">Official refund and payment tools</a><h3>Source directories</h3>'+ext('https://www.irs.gov/businesses/small-businesses-self-employed/state-government-websites','IRS state government websites')+ext('https://taxadmin.org/state-tax-forms/','Federation of Tax Administrators: state tax forms')+'</section>'+cta;
routes[stateRoute]=page('US State Tax Filing Guide: All 50 States',stateHub);
const stateDiscovery='<section class="section further"><h2>Filing across state lines?</h2><p>Find official state resources and prepare your multi-state records before discussing filing scope.</p>'+stateLink+'</section>';
for(const id of ['individual','business'])routes['/services/'+id]=routes['/services/'+id].replace('<section class="section"><div class="call-banner">',stateDiscovery+'<section class="section"><div class="call-banner">');
routes['/resources/refund-payments']=routes['/resources/refund-payments'].replace('<section class="section deadline-note">','<section class="section further"><h2>Looking for another state?</h2>'+stateLink+'</section><section class="section deadline-note">');
routes['/resources/blogs']=page('Blogs',directory(blogs,esc));
const guideService={'CROSS-BORDER':'cross','TAX PLANNING':'planning','BUSINESS TAX':'business'};
const guideServicePage={'CROSS-BORDER':'foreign-reporting','BUSINESS TAX':'business','TAX PLANNING':'individual'};
const guideServiceOverrides={};
for(const id of ['individual','business','bookkeeping','indian-tax']) for(const slug of serviceGuideSlugs[id])guideServiceOverrides[slug]=id;
for(const slug of ['f-1-and-opt-tax-residency','first-year-h-1b-tax-guide','substantial-presence-test-calculation','h-1b-job-change-tax-records','students-who-need-form-8843','form-1042-s-for-international-students','itin-application-and-renewal','dual-status-return-overview'])guideServiceOverrides[slug]='individual';
for(const slug of ['a-year-round-small-business-tax-plan','entity-choice-tax-projection','solo-401-k-vs-sep-ira'])guideServiceOverrides[slug]='business';
for(const b of blogs){
 const serviceId=guideService[b.category]||'personal';
 const target=guideServiceOverrides[b.slug]||guideServicePage[b.category]||'individual';
 const serviceLink='<a class="pill outline" href="/services/'+target+'">'+esc(catalog[target].name)+'</a>'+(['moving-between-states-during-the-year','remote-work-and-multi-state-returns','multi-state-move-tax-planning','how-to-check-a-state-refund','first-time-filer-checklist'].includes(b.slug)?stateLink:'');
 const body='<section class="section article-shell"><article><a class="breadcrumb" href="/resources/blogs">All Jarvis blogs</a><div class="eyebrow">'+esc(b.category)+'</div><h1>'+esc(b.title)+'</h1><p class="article-lead">'+esc(b.summary)+'</p><div class="article-meta">Jarvis Global Advisory · '+b.read+' · Updated <time datetime="'+b.updated+'">'+new Intl.DateTimeFormat("en-US",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(b.updated))+'</time></div>'+b.body+'<aside class="article-note"><strong>General information</strong><p>Rules, limits and forms can change by year and jurisdiction. Verify the current official instructions and your facts before acting.</p></aside></article><aside class="article-side"><h2>Discuss your situation</h2><p>Bring your questions, relevant tax year and a summary of the facts. Jarvis can help you identify the next step.</p><div class="cta-stack"><button class="pill dark consult" data-pick="'+serviceId+'">Get in touch</button>'+booking+serviceLink+'</div></aside></section>';
 routes['/resources/blogs/'+b.slug]=page(b.title,body.replace('</article>',relatedLinks(b,blogs,esc)+'</article>'));
}
let home=template.slice(template.indexOf('<main id="main">')+16,template.indexOf('</main>'));
home=home.replace(/<section id="pricing"[\s\S]*?(?=<section id="contact")/,'<section class="section"><div class="eyebrow">PRICING</div><h2>A starting point for every return.</h2><div class="home-rates"><a href="/pricing/individual">Individual filing <b>From $49</b></a><a href="/pricing/business">Business filing <b>From $250</b></a><a href="/pricing/bookkeeping">Bookkeeping <b>From $149/month</b></a></div></section>');
home=home.replace('<div class="hero-inner">','<div class="hero-inner"><div class="slides">').replace('<div class="taskline">','<p id="hero-description">Federal, state and cross-border tax help. Know your scope and fee before work starts.</p></div><div class="taskline">');
home=home.replace('<div id="cards" class="cards"></div>','<div class="tile-grid">'+tiles+'</div>');
home=home.replace(/<section id="checklist"[\s\S]*?(?=<section id="process")/,'').replace(/<section id="process"[\s\S]*?(?=<section id="about")/,'');
const trustItems='<span>Client-focused support</span><span>Clear service scope</span><span>Upfront pricing</span><span>Secure inquiry process</span><span>Secure documentation</span><span>Official IRS portal links</span>';
home=home.replace('<section id="services"','<div class="trust-strip" aria-label="Jarvis service commitments"><div class="trust-track"><div class="trust-set">'+trustItems+'</div><div class="trust-set" aria-hidden="true">'+trustItems+'</div></div></div><section id="services"');
const audiences=[['Individual tax filing','/services/individual'],['NRIs','/services/foreign-reporting'],['Business','/services/business'],['Green card holders','/services/individual']];
home=home.replace('<section id="services"','<section class="section audience-section" aria-labelledby="audience-title"><h2 id="audience-title">Who we serve</h2><div class="audience-links">'+audiences.map(([label,url])=>'<a class="pill outline" href="'+url+'">'+label+'</a>').join('')+'</div></section><section id="services"');
const homeContact=home.match(/<section id="contact"[\s\S]*?<\/section>/)?.[0]||'';
home=home.replace(homeContact,'');
home=home.replace('<a class="scroll" href="/services">','<a class="scroll" href="#services">');

const homeResources='<section class="section home-resources"><div class="eyebrow">RESOURCES</div><h2>Tax resources.</h2><div class="resource-hub">'+resourceCards.replaceAll('<h2>','<h3>').replaceAll('</h2>','</h3>')+'</div></section>';
const picks='<div class="home-picks"><h3>Filing season picks</h3>'+blogs.slice(0,3).map(b=>'<a href="/resources/blogs/'+b.slug+'">'+esc(b.title)+'</a>').join('')+'</div>';
home=home.replace('<section class="section faq">',homeResources.replace('</section>',picks+'</section>')+'<section class="section faq">');
routes['/']=page('Jarvis Tax | US Tax Filing & US–India Advisory',home+homeContact);
const canonicalRoute=route=>route==='/services/accounting'?'/services/bookkeeping':route==='/pricing/individual'?'/pricing':route;
const plain=html=>html.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const jsonLd=data=>JSON.stringify(data).replace(/</g,'\\u003c');
const pageName=route=>plain(routes[route].match(/<title>(.*?)<\/title>/s)[1].replace(' · Jarvis Global Advisory',''));
const descriptions={
 '/':'Jarvis Tax (Jarvis Global Advisory) offers US tax filing and US–India tax advisory for individuals and businesses. Individual filing from $49. Book a free consultation.',
 '/services':'Explore individual tax filing, business returns, foreign reporting, Indian tax filing and bookkeeping services from Jarvis Global Advisory.',
 '/pricing':'Compare Essential, Plus, Premium and Custom individual filing plans. Starting prices from $49, with scope and fees confirmed before work.',
 '/resources':'Explore Jarvis tax estimators, state filing resources, official federal and state refund and payment gateways, and tax blogs.',
 '/resources/state-tax-filing':'Prepare for US federal and state tax filing with an all-50-state directory, multi-state and remote-work checklists, official tax forms and business resources.',
 '/resources/tax-estimators':'Estimate your 2026 federal tax, review the line-by-line breakdown and share your numbers with Jarvis. Download a PDF report after submitting your contact details.',
 '/resources/blogs':'Browse Jarvis tax guides for individuals, businesses and US–India tax situations. Search topics and open each guide for its explanation and references.',
 '/resources/refund-payments':'Find official IRS and state portals to check tax refunds, make payments and access your online tax accounts.',
 '/contact':'Contact Jarvis Global Advisory about your filing year, deadline and service needs, request a personalized quote or book a free 30-minute consultation.',
 '/about':'Learn about Jarvis Global Advisory and its approach to US tax filing, business compliance, foreign reporting, India tax support and bookkeeping.'
};
const organization={'@type':'Organization','@id':siteUrl+'/#organization',name:'Jarvis Global Advisory',alternateName:'Jarvis Tax',url:siteUrl+'/',email:settings.email,logo:{'@type':'ImageObject',url:siteUrl+'/jarvis-icon.svg',width:192,height:192}};
const website={'@type':'WebSite','@id':siteUrl+'/#website',url:siteUrl+'/',name:'Jarvis Global Advisory',alternateName:['Jarvis Tax','Jarvis'],publisher:{'@id':organization['@id']},inLanguage:'en'};
for(const [route,html] of Object.entries(routes)){
 const canonical=canonicalRoute(route),url=siteUrl+canonical;
 const article=blogs.find(b=>route==='/resources/blogs/'+b.slug);
 const service=route.startsWith('/services/')?catalog[route.split('/').pop()]:null;
 const price=route.startsWith('/pricing/')?pricing[route.split('/').pop()]:null;
 const serviceCopy=canonical.startsWith('/services/')?serviceSearchCopy[canonical.split('/').pop()]:null;
 const title=route==='/'?'Jarvis Tax | US Tax Filing & US–India Advisory':serviceCopy?serviceCopy.heading+' · Jarvis Tax':pageName(route)+' · Jarvis Global Advisory';
 const description=descriptions[canonical]||article?.summary||serviceCopy?.description||service?.intro||price?.intro||(legal[route.slice(1)]?.sections[0][1])||plain(html.match(/<main[^>]*>[\s\S]*?<p>([\s\S]*?)<\/p>/)?.[1]||pageName(route));
 const webpage={'@type':'WebPage','@id':url+'#webpage',url,name:title,description,isPartOf:{'@id':website['@id']},inLanguage:'en'};
 const graph=[organization,website,webpage];
 if(route!=='/'){
  const ancestors=['/'];
  if(route.startsWith('/services/'))ancestors.push('/services');
  if(route.startsWith('/pricing/')&&canonical!=='/pricing')ancestors.push('/pricing');
  if(route.startsWith('/resources/'))ancestors.push('/resources');
  if(article)ancestors.push('/resources/blogs');
  ancestors.push(canonical);
  graph.push({'@type':'BreadcrumbList','@id':url+'#breadcrumbs',itemListElement:ancestors.map((path,i)=>({'@type':'ListItem',position:i+1,name:path==='/'?'Home':pageName(path),item:siteUrl+path}))});
  webpage.breadcrumb={'@id':url+'#breadcrumbs'};
 }
 if(service)graph.push({'@type':'Service','@id':url+'#service',name:service.name,description:service.intro,url,provider:{'@id':organization['@id']}});
 if(article)graph.push({'@type':'Article',dateModified:article.updated,'@id':url+'#article',headline:article.title,description:article.summary,articleSection:article.category,author:{'@id':organization['@id']},publisher:{'@id':organization['@id']},mainEntityOfPage:{'@id':webpage['@id']},inLanguage:'en'});
 const meta='<link rel="canonical" href="'+esc(url)+'"><meta property="og:site_name" content="Jarvis Global Advisory"><meta property="og:type" content="'+(article?'article':'website')+'"><meta property="og:url" content="'+esc(url)+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="'+esc(title)+'"><meta name="twitter:description" content="'+esc(description)+'"><script type="application/ld+json">'+jsonLd({'@context':'https://schema.org','@graph':graph})+'</script>';
 const output=html.replace(/<title>.*?<\/title>/,'<title>'+esc(title)+'</title>').replace(/name="description" content="[^"]*"/,'name="description" content="'+esc(description)+'"').replace('</head>',meta+(route==='/'?'<meta name="google-site-verification" content="BjYogra4XNs0XpzvHQGef9X9vIbpQ9DRKV0w4SaLFVA">':'')+'</head>');
 const file=route==='/'?'ui/index.html':'ui'+route+'.html';await mkdir(file.slice(0,file.lastIndexOf('/')),{recursive:true});await writeFile(file,output);
}
await writeFile('ui/settings.json',JSON.stringify(settings));
await writeFile('ui/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(routes).filter(r=>canonicalRoute(r)===r).map(r=>'<url><loc>'+esc(siteUrl+r)+'</loc></url>').join('')+'</urlset>');
console.log('Built '+Object.keys(routes).length+' pages');

await writeFile('ui/robots.txt','User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+siteUrl+'/sitemap.xml\n');
