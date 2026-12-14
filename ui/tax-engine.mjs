// 2026 planning model. Sources and exclusions are visible beside every result.
export const TAX_YEAR=2026;
export const MODEL_VERSION='2026.1';
export const STATUSES={single:'Single',joint:'Married filing jointly',separate:'Married filing separately',head:'Head of household',survivor:'Qualifying surviving spouse'};
export const STATES=Object.fromEntries('AL:Alabama|AK:Alaska|AZ:Arizona|AR:Arkansas|CA:California|CO:Colorado|CT:Connecticut|DE:Delaware|DC:District of Columbia|FL:Florida|GA:Georgia|HI:Hawaii|ID:Idaho|IL:Illinois|IN:Indiana|IA:Iowa|KS:Kansas|KY:Kentucky|LA:Louisiana|ME:Maine|MD:Maryland|MA:Massachusetts|MI:Michigan|MN:Minnesota|MS:Mississippi|MO:Missouri|MT:Montana|NE:Nebraska|NV:Nevada|NH:New Hampshire|NJ:New Jersey|NM:New Mexico|NY:New York|NC:North Carolina|ND:North Dakota|OH:Ohio|OK:Oklahoma|OR:Oregon|PA:Pennsylvania|RI:Rhode Island|SC:South Carolina|SD:South Dakota|TN:Tennessee|TX:Texas|UT:Utah|VT:Vermont|VA:Virginia|WA:Washington|WV:West Virginia|WI:Wisconsin|WY:Wyoming'.split('|').map(x=>x.split(':')));
export const SOURCES=[
 ['2026 tax brackets, deductions and capital gains thresholds','https://www.irs.gov/pub/irs-drop/rp-25-32.pdf'],
 ['Self-employment tax','https://www.irs.gov/taxtopics/tc554'],
 ['2026 Social Security wage base','https://www.irs.gov/instructions/iw2w3'],
 ['Additional Medicare tax','https://www.irs.gov/taxtopics/tc560'],
 ['Net Investment Income Tax','https://www.irs.gov/individuals/net-investment-income-tax'],
 ['Child and dependent credit eligibility','https://www.irs.gov/credits-deductions/individuals/child-tax-credit-and-credit-for-other-dependents'],
 ['Capital gains and losses','https://www.irs.gov/taxtopics/tc409']
];
const rates=[.10,.12,.22,.24,.32,.35,.37];
const limits={single:[12400,50400,105700,201775,256225,640600],joint:[24800,100800,211400,403550,512450,768700],separate:[12400,50400,105700,201775,256225,384350],head:[17700,67450,105700,201750,256200,640600]};
const standard={single:16100,joint:32200,separate:16100,head:24150,survivor:32200};
const capital={single:[49450,545500],joint:[98900,613700],separate:[49450,306850],head:[66200,579600],survivor:[98900,613700]};
export const NUMBER_FIELDS=['wages','spouseWages','ssWages','spouseSsWages','medicareWages','spouseMedicareWages','interest','dividends','qualifiedDividends','shortGains','longGains','selfProfit','spouseSelfProfit','rentalProfit','otherIncome','hsa','ira','studentLoan','otherAdjustments','qbi','federalPaid','statePaid','stateLiability','children','dependents','seniorCount'];
const signed=new Set(['shortGains','longGains','selfProfit','spouseSelfProfit','rentalProfit']);
function number(value,key){
 if(value===undefined||value===null||value==='')return 0;
 if((typeof value!=='number'&&typeof value!=='string')||!Number.isFinite(Number(value)))throw Error('Enter a valid number for '+key+'.');
 const n=Number(value),max=['children','dependents'].includes(key)?20:key==='seniorCount'?2:1e8;
 if(n>max||n<(signed.has(key)?-1e8:0))throw Error('Check the amount for '+key+'.');
 if(max<=20&&!Number.isInteger(n))throw Error('Use a whole number for '+key+'.');
 return n;
}
export function normalizeEstimate(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Enter your estimator details.');
 if(Number(input.year)!==TAX_YEAR)throw Error('This estimator supports tax year 2026.');
 if(!Object.hasOwn(STATUSES,input.status)||!Object.hasOwn(STATES,input.state))throw Error('Choose a filing status and resident state.');
 const d={year:TAX_YEAR,mode:input.mode==='detailed'?'detailed':'quick',status:input.status,state:input.state,residency:input.residency==='nonresident'?'nonresident':'resident',dependentFiler:input.dependentFiler===true,spouseItemizes:input.spouseItemizes===true,creditEligible:input.creditEligible===true,qbiEligible:input.qbiEligible===true,stateKnown:input.stateKnown===true};
 for(const key of NUMBER_FIELDS)d[key]=number(input[key],key);
 if(d.status!=='joint'&&(d.spouseWages||d.spouseSelfProfit||d.spouseSsWages||d.spouseMedicareWages))throw Error('Spouse income is available only for a joint return.');
 if(d.seniorCount>(d.status==='joint'?2:1))throw Error('Check the number of people age 65 or older.');
 if(d.qualifiedDividends>d.dividends)throw Error('Qualified dividends cannot exceed total ordinary dividends.');
 if(d.hsa+d.ira+d.otherAdjustments>1e8)throw Error('Check your adjustments.');
 d.notes=typeof input.notes==='string'?input.notes.trim().slice(0,400):'';
 d.businesses=normalizeRows(input.businesses,['receipts','expenses','retirement','insurance'],d.mode==='detailed');
 d.rentals=normalizeRows(input.rentals,['rent','expenses','depreciation'],d.mode==='detailed');
 d.k1s=normalizeRows(input.k1s,['income'],d.mode==='detailed',true);
 if(d.status!=='joint'&&d.businesses.some(row=>row.owner==='spouse'))throw Error('Spouse businesses require a joint return.');
 return d;
}
function normalizeRows(rows,fields,enabled,allowSigned=false){
 if(!enabled)return [];
 if(rows===undefined)return [];
 if(!Array.isArray(rows)||rows.length>5)throw Error('Use up to five entries per detailed category.');
 return rows.map(row=>{
  if(!row||typeof row!=='object')throw Error('Check your detailed entry.');
  const r={label:typeof row.label==='string'?row.label.trim().slice(0,60):'',kind:['sole','scorp','partnership','trust'].includes(row.kind)?row.kind:'sole',owner:row.owner==='spouse'?'spouse':'self'};
  for(const key of fields){const n=Number(row[key]||0);if(!Number.isFinite(n)||Math.abs(n)>1e8||(!allowSigned&&n<0))throw Error('Check the amount for '+key+'.');r[key]=n}
  return r;
 });
}
export function bracketTax(amount,status){
 const brackets=limits[status==='survivor'?'joint':status];let previous=0,tax=0;
 for(let i=0;i<rates.length;i++){const upper=brackets[i]??Infinity;tax+=Math.max(0,Math.min(amount,upper)-previous)*rates[i];previous=upper;if(amount<=upper)break}
 return tax;
}
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
export function calculateEstimate(input){
 const d=normalizeEstimate(input),warnings=[];
 const joint=d.status==='joint';
 let selfProfit=d.selfProfit,spouseProfit=d.spouseSelfProfit,passThrough=0,rentals=d.rentalProfit;
 for(const row of d.businesses){const profit=row.receipts-row.expenses;if(row.kind==='sole'){if(row.owner==='spouse')spouseProfit+=profit;else selfProfit+=profit}else{passThrough+=Math.max(0,profit);warnings.push('S corporation profit is treated as pass-through income. Owner salary must be included in W-2 wages; entity tax and reasonable compensation are not modeled.')}
  if(row.retirement||row.insurance)warnings.push('Business retirement and health insurance amounts are recorded for review, not automatically deducted. Enter an eligible deduction in Other adjustments only after confirming it.');
 }
 for(const row of d.k1s){passThrough+=Math.max(0,row.income);warnings.push('K-1 income is a preliminary positive-income assumption. Basis, passive losses, self-employment classification and trust character need review.')}
 for(const row of d.rentals)rentals+=row.rent-row.expenses-row.depreciation;
 if(selfProfit<0||spouseProfit<0||rentals<0)warnings.push('Business and rental losses are recorded but not deducted automatically; basis, at-risk, passive-loss and excess-business-loss limits need review.');
 const profits=[Math.max(0,selfProfit),Math.max(0,spouseProfit)];
 const ss=[d.ssWages,d.spouseSsWages];let seTax=0,seNet=0;
 for(let i=0;i<2;i++){const net=profits[i]*.9235;const taxable=net>=400?net:0;seNet+=taxable;seTax+=Math.min(taxable,Math.max(0,184500-ss[i]))*.124+taxable*.029}
 const wages=d.wages+d.spouseWages;
 const capitalTotal=d.shortGains+d.longGains;
 const capitalIncome=Math.max(capitalTotal,d.status==='separate'?-1500:-3000);
 const preferentialCapital=Math.min(Math.max(0,d.longGains),Math.max(0,capitalTotal));
 const grossIncome=wages+d.interest+d.dividends+capitalIncome+profits[0]+profits[1]+Math.max(0,rentals)+passThrough+d.otherIncome;
 const baseAdjust=d.hsa+d.ira+d.otherAdjustments+seTax/2;
 const loanMagi=grossIncome-baseAdjust;
 const loanStart=joint?175000:85000,loanRange=joint?30000:15000;
 const studentLoan=d.status==='separate'?0:Math.min(d.studentLoan,2500)*Math.max(0,Math.min(1,1-(loanMagi-loanStart)/loanRange));
 const adjustments=baseAdjust+studentLoan,agi=grossIncome-adjustments;
 const std=standard[d.status]+d.seniorCount*(['single','head'].includes(d.status)?2050:1650);
 // Enhanced senior deduction is deliberately excluded until all Schedule 1-A eligibility is reviewed.
 if(d.seniorCount)warnings.push('The age-65 additional standard deduction is included. The separate enhanced senior deduction of up to $6,000 per eligible person is not included; request a review.');
 const beforeQbi=Math.max(0,agi-std),preferred=Math.min(beforeQbi,d.qualifiedDividends+preferentialCapital);
 const qbiThreshold=joint?403500:d.status==='separate'?201775:201750;
 let qbiDeduction=0;
 if(d.qbiEligible&&d.qbi>0){if(beforeQbi<=qbiThreshold)qbiDeduction=Math.min(d.qbi*.2,Math.max(0,beforeQbi-preferred)*.2);else warnings.push('QBI is not deducted above the simplified income threshold. Wage/property limits, SSTB classification and phase-in rules require review.')}
 const taxable=Math.max(0,beforeQbi-qbiDeduction),preferredTaxable=Math.min(preferred,taxable),ordinary=taxable-preferredTaxable;
 const [zeroCap,fifteenCap]=capital[d.status];
 const atZero=Math.min(preferredTaxable,Math.max(0,zeroCap-ordinary));
 const atFifteen=Math.min(preferredTaxable-atZero,Math.max(0,fifteenCap-Math.max(ordinary,zeroCap)));
 const gainsTax=atFifteen*.15+Math.max(0,preferredTaxable-atZero-atFifteen)*.2;
 const incomeTax=Math.min(bracketTax(taxable,d.status),bracketTax(ordinary,d.status)+gainsTax);
 const creditPhaseout=Math.ceil(Math.max(0,agi-(joint?400000:200000))/1000)*50;
 const availableCredit=d.creditEligible?Math.max(0,d.children*2200+d.dependents*500-creditPhaseout):0;
 const credits=Math.min(incomeTax,availableCredit);
 const niitThreshold=joint||d.status==='survivor'?250000:d.status==='separate'?125000:200000;
 const investment=Math.max(0,d.interest+d.dividends+Math.max(0,capitalTotal)+Math.max(0,rentals));
 const niit=Math.min(investment,Math.max(0,agi-niitThreshold))*.038;
 const medicareThreshold=joint?250000:d.status==='separate'?125000:200000;
 const addMedicare=Math.max(0,d.medicareWages+d.spouseMedicareWages+seNet-medicareThreshold)*.009;
 const totalTax=Math.max(0,incomeTax-credits)+seTax+niit+addMedicare;
 const federalBalance=d.federalPaid-totalTax;
 if(d.children||d.dependents)warnings.push('Dependent credits are included only if you confirm eligibility. Refundable ACTC and EITC are not included, so actual refunds may be higher.');
 if(wages+d.otherIncome>0&&agi<75000)warnings.push('Refundable credits such as EITC are not modeled. This estimate can overstate tax or understate a refund.');
 if(d.hsa||d.ira||d.otherAdjustments)warnings.push('HSA, IRA and other adjustment amounts are treated as already eligible deductible amounts. Contribution limits, coverage and other eligibility tests are not determined here.');
 if(d.qbiEligible&&d.qbi)warnings.push('QBI uses the eligible amount you entered, after related adjustments. Carryovers, REIT/PTP income and the new minimum deduction are not modeled.');
 if(d.mode==='detailed')warnings.push('Detailed mode estimates an individual owner return, not a corporation or partnership tax return. Entity choice, depreciation recapture, AMT and ISO exercise consequences need review.');
 if(!d.stateKnown)warnings.push(STATES[d.state]+' tax is not calculated. State/local taxes, credits, residency and allocation require review. Enter a separately calculated state liability to compare payments.');
 warnings.push('Uses the standard deduction and rate schedules, not the IRS tax-table rounding. Excludes itemized deductions, AMT, foreign tax/treaty rules, Social Security benefit taxation, special 25%/28% gains, education/energy credits, Schedule 1-A deductions, penalties and local taxes.');
 if(d.residency==='nonresident')warnings.unshift('Nonresident or dual-status returns need a separate review. No federal refund or balance estimate is issued for this selection.');
 if(d.dependentFiler)warnings.unshift('A filer who can be claimed as a dependent needs separate standard-deduction and possible kiddie-tax calculations. No federal result is issued.');
 if(d.status==='separate'&&d.spouseItemizes)warnings.unshift('A separate return when the spouse itemizes needs a deduction review. No federal result is issued.');
 const valid=d.residency==='resident'&&!d.dependentFiler&&!(d.status==='separate'&&d.spouseItemizes);
 const lines=[
  ['W-2 wages',wages],['Taxable interest',d.interest],['Ordinary dividends (qualified included)',d.dividends],['Net capital gains / deductible loss',capitalIncome],['Self-employment profit included',profits[0]+profits[1]],['Positive rentals and pass-through income',Math.max(0,rentals)+passThrough],['Other taxable income',d.otherIncome],['Total income',grossIncome],['Adjustments (including half SE tax)',valid?adjustments:null],['Adjusted gross income',valid?agi:null],['Standard deduction (including age addition)',valid?std:null],['QBI deduction (simplified)',valid?qbiDeduction:null],['Taxable income',valid?taxable:null],['Income tax before credits',valid?incomeTax:null],['Nonrefundable dependent credits',valid?credits:null],['Self-employment tax',valid?seTax:null],['Net Investment Income Tax',valid?niit:null],['Additional Medicare tax',valid?addMedicare:null],['Total federal tax',valid?totalTax:null],['Federal withholding + estimated payments',d.federalPaid],['Federal refund (+) / balance due (-)',valid?federalBalance:null],['State tax liability (user supplied)',d.stateKnown?d.stateLiability:null],['State withholding + estimated payments',d.statePaid],['State refund (+) / balance due (-)',d.stateKnown?d.statePaid-d.stateLiability:null]
 ].map(([label,value])=>[label,value===null?null:round(value)]);
 return {model:MODEL_VERSION,year:TAX_YEAR,input:d,valid,lines,warnings:[...new Set(warnings)],federalTax:valid?round(totalTax):null,federalBalance:valid?round(federalBalance):null,stateBalance:d.stateKnown?round(d.statePaid-d.stateLiability):null,marginalRate:valid&&ordinary>0?rates[limits[d.status==='survivor'?'joint':d.status].filter(x=>ordinary>x).length]:0,effectiveRate:valid&&grossIncome>0?totalTax/grossIncome:0};
}
export function sheetSummary(result){
 const d=result.input;
 const inputs='Income inputs: wages '+d.wages+', spouse '+d.spouseWages+', SS wages '+d.ssWages+'/'+d.spouseSsWages+', Medicare wages '+d.medicareWages+'/'+d.spouseMedicareWages+', interest '+d.interest+', dividends '+d.dividends+' (qualified '+d.qualifiedDividends+'), ST/LT '+d.shortGains+'/'+d.longGains+', SE '+d.selfProfit+'/'+d.spouseSelfProfit+', rental '+d.rentalProfit+', other '+d.otherIncome+'.';
 const details='Adjustments entered: HSA '+d.hsa+', IRA '+d.ira+', student loan '+d.studentLoan+', other '+d.otherAdjustments+'. QBI '+d.qbi+' eligible '+d.qbiEligible+'. Dependents '+d.children+'/'+d.dependents+' eligibility '+d.creditEligible+'. Age65+ '+d.seniorCount+'.';
 const table=result.lines.map(([label,value])=>label+': '+(value===null?'Review needed':value.toFixed(2))).join('\n');
 const header='JARVIS TAX ESTIMATOR '+TAX_YEAR+' | '+d.mode+' | '+STATUSES[d.status]+' | '+STATES[d.state]+' | '+d.residency;
 let summary=[header,table,'Planning only; exclusions apply. Full inputs and review flags retained privately with submission ID.'].join('\n');
 for(const extra of [inputs,details,d.notes?'Client note: '+d.notes:''])if(extra&&summary.length+extra.length+1<=2000)summary+='\n'+extra;
 return summary;
}
