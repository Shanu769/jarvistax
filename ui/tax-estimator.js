import {calculateEstimate,STATUSES,STATES,NUMBER_FIELDS,SOURCES,MODEL_VERSION} from './tax-engine.mjs';
const root=document.querySelector('#tax-estimator');
if(root){
 const form=document.querySelector('#estimate-inputs'),contact=document.querySelector('#estimate-contact');
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 const money=n=>n===null?'Review needed':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
 const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 let mode=new URLSearchParams(location.search).get('mode')==='detailed'?'detailed':'quick',step=0,result=null,submissionToken=crypto.randomUUID(),saved=null,busy=false;
 function read(){
  const fd=new FormData(form),d={year:2026,mode,status:fd.get('status'),state:fd.get('state'),residency:fd.get('residency'),dependentFiler:fd.has('dependentFiler'),spouseItemizes:fd.has('spouseItemizes'),creditEligible:fd.has('creditEligible'),qbiEligible:fd.has('qbiEligible'),stateKnown:fd.has('stateKnown'),notes:fd.get('notes')};
  for(const key of NUMBER_FIELDS)d[key]=fd.get(key)||0;
  const groups={wage:['wages','spouseWages','ssWages','spouseSsWages','medicareWages','spouseMedicareWages'],investment:['interest','dividends','qualifiedDividends'],gains:['shortGains','longGains'],self:['selfProfit','spouseSelfProfit'],rental:['rentalProfit'],other:['otherIncome']};
  for(const [key,fields] of Object.entries(groups))if(!fd.getAll('incomeType').includes(key))for(const field of fields)d[field]=0;
  if(d.status!=='joint')for(const key of ['spouseWages','spouseSsWages','spouseMedicareWages','spouseSelfProfit'])d[key]=0;
  if(!d.stateKnown)d.stateLiability=0;
  for(const category of ['businesses','k1s','rentals'])d[category]=all('#estimate-'+category+' [data-estimate-row]').map(row=>Object.fromEntries([...row.querySelectorAll('[data-key]')].map(el=>[el.dataset.key,el.value])));
  return d;
 }
 function syncVisibility(){
  const joint=form.elements.status.value==='joint';
  for(const el of all('[data-joint]'))el.hidden=!joint;
  const types=new FormData(form).getAll('incomeType');
  for(const el of all('[data-income-panel]'))el.hidden=!types.includes(el.dataset.incomePanel);
  for(const el of all('[data-detailed-only]'))el.hidden=mode!=='detailed';
  $('[data-state-amount]').hidden=!form.elements.stateKnown.checked;
  for(const b of all('[data-estimate-mode]'))b.setAttribute('aria-pressed',String(b.dataset.estimateMode===mode));
 }
 function updatePreview(){
  try{const r=calculateEstimate(read());$('#preview-label').textContent=!r.valid?'Review required':r.federalBalance>=0?'Estimated federal refund':'Estimated federal balance due';$('#preview-amount').textContent=r.valid?money(Math.abs(r.federalBalance)):'Review needed';$('#preview-tax').textContent=money(r.federalTax);$('#preview-paid').textContent=money(r.input.federalPaid);$('#preview-detail').textContent='2026 · '+STATUSES[r.input.status]+' · '+STATES[r.input.state]+'. State results are separate.';}catch{$('#preview-amount').textContent='—';$('#preview-tax').textContent='—';$('#preview-paid').textContent='—';$('#preview-label').textContent='Your next step starts here.';$('#preview-detail').textContent='Choose a state and enter valid numbers to see your preview.'}
 }
 function showStep(next){step=next;for(const el of all('[data-estimate-step]'))el.hidden=Number(el.dataset.estimateStep)!==step;all('.estimate-steps li').forEach((el,i)=>{if(i===step)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});$('#estimate-error').textContent='';$('#'+['details-title','numbers-title','estimate-title'][step]).focus({preventScroll:true});if(step>0)root.scrollIntoView({block:'start',behavior:'auto'})}
 function validate(){
  for(const el of form.querySelectorAll('input[type=number]')){if(!el.closest('[hidden]')&&!el.checkValidity()){el.reportValidity();return false}}
  if(!form.elements.state.value){form.elements.state.reportValidity();return false}
  try{calculateEstimate(read());return true}catch(e){$('#estimate-error').textContent=e.message;return false}
 }
 function render(){
  result=calculateEstimate(read());const r=result,d=r.input;
  $('#estimate-household').textContent=STATUSES[d.status]+' · '+STATES[d.state]+' · '+d.year+' · '+(mode==='quick'?'Quick estimate':'Business & investment estimate');
  $('#estimate-result').innerHTML='<div class="estimate-total"><span>'+(!r.valid?'FEDERAL REVIEW REQUIRED':r.federalBalance>=0?'ESTIMATED FEDERAL REFUND':'ESTIMATED FEDERAL BALANCE DUE')+'</span><strong>'+(!r.valid?'Review needed':money(Math.abs(r.federalBalance)))+'</strong><p>Federal tax '+money(r.federalTax)+' · Payments '+money(d.federalPaid)+'</p></div><div class="estimate-table-wrap"><table class="estimate-table"><caption>Your line-by-line 2026 estimate · USD</caption><thead><tr><th scope="col">Calculation</th><th scope="col">Amount</th></tr></thead><tbody>'+r.lines.map(([label,value])=>'<tr><th scope="row">'+escape(label)+'</th><td>'+money(value)+'</td></tr>').join('')+'</tbody></table></div><p class="estimate-note">Federal marginal bracket: '+(r.marginalRate*100).toFixed(0)+'% · Modeled federal effective rate: '+(r.effectiveRate*100).toFixed(1)+'%. State amounts are user supplied. These are estimates, not refund guarantees.</p><div class="estimate-review"><h3>What to review before relying on this</h3><ul>'+r.warnings.map(w=>'<li>'+escape(w)+'</li>').join('')+'</ul></div><div class="estimate-next"><h3>Plan your next conversation</h3><p>Confirm deduction eligibility, reconcile W-2 and brokerage statements, and review tax payments before deciding whether to change withholding or make another payment.</p><button type="button" class="pill outline consult" data-pick="planning">Get in touch</button> <a class="pill book" href="https://cal.com/jarvistax/30min" target="_blank" rel="noopener noreferrer">Book a consultation</a></div>';
  showStep(2);
 }
 function invalidate(){submissionToken=crypto.randomUUID();saved=null;$('#estimate-downloads').hidden=true;$('#estimate-save-status').textContent='';contact.hidden=false;updateContact()}
 form.addEventListener('input',()=>{if(busy)return;invalidate();syncVisibility();updatePreview()});
 form.addEventListener('change',()=>{syncVisibility();updatePreview()});
 root.addEventListener('click',e=>{
  const next=e.target.closest('[data-next-step]');if(next){const n=Number(next.dataset.nextStep);if(n===0||validate())showStep(n)}
  const changeMode=e.target.closest('[data-estimate-mode]');if(changeMode&&!busy){mode=changeMode.dataset.estimateMode;invalidate();syncVisibility();showStep(0);updatePreview()}
  if(e.target.closest('.estimate-reset')&&!busy){form.reset();for(const category of ['businesses','k1s','rentals'])$('#estimate-'+category).replaceChildren();result=null;invalidate();syncVisibility();showStep(0);updatePreview()}
  const add=e.target.closest('[data-add-row]');if(add&&!busy)addRow(add.dataset.addRow);
  const remove=e.target.closest('[data-remove-row]');if(remove&&!busy){const container=remove.closest('[data-estimate-row]').parentElement;remove.closest('[data-estimate-row]').remove();container.parentElement.querySelector('[data-add-row="'+container.id.replace('estimate-','')+'"]')?.focus();invalidate();updatePreview()}
 });
 form.addEventListener('submit',e=>{e.preventDefault();if(validate())render()});
 let rowId=0;
 function addRow(category){
  const container=$('#estimate-'+category);if(container.children.length>=5){$('#estimate-error').textContent='Use up to five entries per category.';return}
  const row=document.createElement('fieldset');row.dataset.estimateRow='';row.className='estimate-row';const id=++rowId;
  const input=(key,label,signed=false)=>'<label>'+label+'<input data-key="'+key+'" type="number" step="0.01" '+(signed?'':'min="0" ')+'max="100000000" value="0" inputmode="decimal"></label>';
  row.innerHTML='<legend>'+(category==='businesses'?'Business':category==='rentals'?'Property':'K-1')+' '+id+'</legend><label>Label (optional)<input data-key="label" maxlength="60" placeholder="A short label, no account numbers"></label><div class="estimate-fields">'+(category==='businesses'?'<label>Tax treatment<select data-key="kind"><option value="sole">Sole proprietor / disregarded LLC</option><option value="scorp">S corporation — owner return</option></select></label><label>Owner<select data-key="owner"><option value="self">You</option><option value="spouse">Spouse — joint return only</option></select></label>'+input('receipts','Gross receipts')+input('expenses','Business expenses (before owner pay)')+input('retirement','Retirement contributions (review only)')+input('insurance','Health insurance (review only)'):category==='rentals'?input('rent','Gross rent')+input('expenses','Operating expenses (excluding depreciation)')+input('depreciation','Allowable depreciation already calculated'):input('income','Positive ordinary K-1 income / loss',true))+'</div><button class="pill outline" type="button" data-remove-row>Remove entry</button>';
  container.append(row);row.querySelector('input').focus();invalidate();updatePreview();
 }
 function updateContact(){contact.querySelector('[type=submit]').disabled=busy||!contact.checkValidity()||!contact.elements.phone.value.trim()}
 contact.addEventListener('input',updateContact);contact.addEventListener('change',updateContact);
 contact.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||!contact.reportValidity()||!result)return;
  const fields=Object.fromEntries(new FormData(contact));const digits=fields.phone.replace(/\D/g,'');
  if(!/^[+()0-9 .-]{7,30}$/.test(fields.phone)||digits.length<7||digits.length>15){$('#estimate-save-status').textContent='Enter a phone number with 7–15 digits.';return}
  busy=true;updateContact();for(const b of all('[data-estimate-mode],.estimate-reset,[data-next-step]'))b.disabled=true;
  const frozen=result;
  $('#estimate-save-status').textContent='Saving your contact details and estimate…';
  try{
   const response=await fetch('/api/consultations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({firstName:fields.firstName,lastName:fields.lastName,name:(fields.firstName+' '+fields.lastName).trim(),email:fields.email,phone:fields.phone,website:fields.website,service:'planning',token:submissionToken,estimator:frozen.input,estimatorConsent:true})});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Unable to save. Please retry.');
   saved={result:frozen,reference:data.reference,name:(fields.firstName+' '+fields.lastName).trim()};contact.hidden=true;$('#estimate-downloads').hidden=false;downloadPdf();$('#estimate-save-status').textContent='Saved to Jarvis. Reference '+data.reference+'. Your PDF is ready.';
   // Keep confirmation visible after hiding the submitted form.
   $('#estimate-downloads').querySelector('p')?.remove();const p=document.createElement('p');p.textContent='Request received. Reference '+data.reference+'. You can download your report again below.';$('#estimate-downloads').prepend(p);
  }catch(error){$('#estimate-save-status').textContent=error.message}
  finally{busy=false;for(const b of all('[data-estimate-mode],.estimate-reset,[data-next-step]'))b.disabled=false;updateContact()}
 });
 function saveFile(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
 function reportLines(){
  const r=saved.result,d=r.input;
  return ['JARVIS GLOBAL ADVISORY','2026 TAX ESTIMATE - PLANNING REPORT','Reference: '+saved.reference,'Prepared for: '+saved.name,'Created: '+new Date().toISOString(),'Model: '+MODEL_VERSION,'Filing status: '+STATUSES[d.status],'Resident state: '+STATES[d.state],'Tax residency: '+d.residency,'Mode: '+d.mode,'',...r.lines.map(([label,n])=>label.padEnd(51)+' '+(n===null?'Review needed':n.toFixed(2))),'','INPUTS',...NUMBER_FIELDS.map(key=>key+': '+d[key]),'Dependent credit eligibility confirmed: '+d.creditEligible,'QBI eligibility confirmed: '+d.qbiEligible,'State liability supplied: '+d.stateKnown,...['businesses','k1s','rentals'].flatMap(key=>d[key].map((row,i)=>key+' '+(i+1)+': '+Object.entries(row).map(([k,v])=>k+'='+v).join('; '))),d.notes?'Client note: '+d.notes:'','','REVIEW ITEMS',...r.warnings,'','OFFICIAL REFERENCES',...SOURCES.flatMap(([label,url])=>[label,url]),'','Jarvis Global Advisory | jarvistax.vercel.app','Book a consultation: https://cal.com/jarvistax/30min'];
 }
 // Small text PDF writer. ASCII encoding keeps byte offsets deterministic.
 function downloadPdf(){
  if(!saved)return;
  const lines=reportLines().flatMap(line=>{const text=line.replace(/[^\x20-\x7E]/g,'-'),out=[];for(let i=0;i<text.length||i===0;i+=88)out.push(text.slice(i,i+88));return out});
  const chunks=[];for(let i=0;i<lines.length;i+=48)chunks.push(lines.slice(i,i+48));
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'];
  const kids=[];for(const chunk of chunks){const pageId=objects.length+1,streamId=pageId+1;kids.push(pageId+' 0 R');const commands='BT /F1 10 Tf 12 TL 42 750 Td '+chunk.map((line,i)=>(i?'T* ':'')+'('+line.replace(/([\\()])/g,'\\$1')+') Tj').join('\n')+' ET';objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+streamId+' 0 R >>','<< /Length '+commands.length+' >>\nstream\n'+commands+'\nendstream')}
  objects[1]='<< /Type /Pages /Count '+chunks.length+' /Kids ['+kids.join(' ')+'] >>';let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});const start=pdf.length;pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF';saveFile(new Blob([pdf],{type:'application/pdf'}),'Jarvis-2026-estimate-'+saved.reference+'.pdf');
 }
 $('#estimate-pdf').addEventListener('click',downloadPdf);
 $('#estimate-csv').addEventListener('click',()=>{if(!saved)return;const rows=[['Jarvis Global Advisory','2026 planning estimate'],['Reference',saved.reference],['Calculation','Amount USD'],...saved.result.lines.map(([k,v])=>[k,v===null?'Review needed':v])];saveFile(new Blob([rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'Jarvis-2026-estimate-table.csv')});
 syncVisibility();updatePreview();updateContact();
}
