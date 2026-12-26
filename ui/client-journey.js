// Progressive client guidance. Existing server-rendered pages remain unchanged.
// This module has no storage, analytics, API or submission code.
const path = location.pathname.replace(/\/$/, '') || '/';
function make(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function makeLink(label, href, className) {
  const el = make('a', label, className);
  el.href = href;
  return el;
}
const note = text => make('p', text, 'client-guidance-note');
function list(items, className) {
  const ul = make('ul', '', className);
  for (const text of items) ul.append(make('li', text));
  return ul;
}
const prepare = {
  individual: ['Tax year and filing state(s)', 'Types of income, such as W-2, 1099 or investments', 'Any prior-year returns, moves or notice deadlines'],
  business: ['Entity type, tax year and states', 'Overview of income, expenses, owners and payroll', 'Outstanding filings or approaching deadlines'],
  'foreign-reporting': ['Tax year and countries involved', 'Types of foreign income, accounts and assets (summary only)', 'Residency timeline and prior reporting, if any'],
  'indian-tax': ['Tax year and US–India residency timeline', 'Types of income, property or investments in India', 'Prior filings and approaching deadlines'],
  bookkeeping: ['Business type and months to reconcile', 'Overview of accounts and transaction activity', 'Existing records, reporting needs and catch-up period']
};
const privacyText = 'Do not include tax documents, account numbers or identification numbers in the initial inquiry.';
if (path === '/') {
  const rates = document.querySelector('.home-rates');
  const about = document.querySelector('#about');
  const book = document.querySelector('.hero a[href="https://cal.com/jarvistax/30min"]');
  if (rates) {
    rates.before(note('Starting prices in USD. Your final fee depends on the forms, tax years and scope we review together.'));
    const units = { '/pricing/individual': 'Per return · Compare plans →', '/pricing/business': 'Per year · Compare plans →', '/pricing/bookkeeping': 'Compare monthly plans →' };
    for (const a of rates.querySelectorAll('a')) {
      const unit = units[a.getAttribute('href')];
      if (unit) a.append(make('small', unit, 'client-price-unit'));
    }
  }
  if (about && book) {
    const section = make('section', '', 'section client-journey');
    section.setAttribute('aria-labelledby', 'client-journey-title');
    const heading = make('h2', 'From questions to a clear plan.');
    heading.id = 'client-journey-title';
    const steps = make('ol', '', 'journey-steps');
    const details = [
      ['Start with a conversation', 'Book a free 30-minute call or send a short inquiry about your situation and deadlines.'],
      ['Confirm your scope and fee', 'Discuss the relevant returns, options, timing, and who will prepare and review your work.'],
      ['Agree the next steps', 'If you decide to proceed, confirm the terms, document-sharing method and timeline before sending tax records.']
    ];
    details.forEach(([title, text], index) => {
      const li = make('li');
      const number = make('span', String(index+1).padStart(2, '0'));
      number.setAttribute('aria-hidden', 'true');
      li.append(number, make('h3',title), make('p',text));
      steps.append(li);
    });
    const panel=make('div', '', 'start-panel');
    const prep=make('div');
    const privacy=make('p', privacyText+' ');
    privacy.append(makeLink('Read our privacy notice.', '/privacy'));
    prep.append(make('h3','Before your first call'), list(['Relevant tax year and states or countries','A summary of income, business or reporting needs','Any filing or tax notice deadline']), privacy);
    const actions=make('div','','start-actions');
    const booking=book.cloneNode(true);
    booking.className='pill book';
    booking.textContent='Book a free 30-min call';
    const consult=make('button','Get in touch','pill outline consult');
    consult.type='button';
    actions.append(booking, consult, makeLink('Learn how we work →','/about','textlink'));
    panel.append(prep,actions);
    section.append(make('div','YOUR NEXT STEP','eyebrow'),heading,note('Here’s what to expect before you decide to move forward.'),steps,panel);
    about.before(section);
  }
} else if (/^\/pricing(?:\/(?:individual|business|bookkeeping))?$/.test(path)) {
  const grid = document.querySelector('.price-grid');
  if (grid) grid.before(note('Prices are in USD. Choosing a plan starts a quote request, not a payment or engagement. Your final fee is agreed before work begins.'));
} else if (path.startsWith('/services/')) {
  const name=path.split('/').pop();
  const items=prepare[name==='accounting'?'bookkeeping':name];
  const aside=document.querySelector('.service-detail aside');
  if (items && aside) {
    const firstLink=aside.querySelector('a');
    if(firstLink){
      aside.insertBefore(make('p','Have a brief summary ready:'),firstLink);
      aside.insertBefore(list(items,'client-call-prep'),firstLink);
      aside.insertBefore(note(privacyText),firstLink);
      if(name==='foreign-reporting'||name==='indian-tax'){
        const pricing=aside.querySelector('a[href="/pricing/individual"]');
        if(pricing) pricing.textContent='Base plans & custom quote';
      }
    }
  }
}
