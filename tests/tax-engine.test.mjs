import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculateEstimate,bracketTax,normalizeEstimate,sheetSummary} from '../ui/tax-engine.mjs';
const base={year:2026,status:'single',state:'TX'};
const line=(r,label)=>r.lines.find(([k])=>k===label)[1];
test('2026 rate schedules match published bracket endpoints',()=>{
 for(const [status,income,tax] of [['single',12400,1240],['single',50400,5800],['single',105700,17966],['joint',100800,11600],['head',67450,7740],['separate',384350,103291.75]])assert.equal(bracketTax(income,status),tax);
});
test('W-2 refund and balance use 2026 standard deduction and payments once',()=>{
 const r=calculateEstimate({...base,wages:80000,federalPaid:10000});assert.equal(line(r,'Taxable income'),63900);assert.equal(r.federalTax,8770);assert.equal(r.federalBalance,1230);
 assert.equal(calculateEstimate({...base,wages:80000}).federalBalance,-8770);
});
test('qualified dividends are a subset, capital gains stack above ordinary income',()=>{
 assert.throws(()=>normalizeEstimate({...base,dividends:100,qualifiedDividends:110}),/cannot exceed/);
 const r=calculateEstimate({...base,wages:50000,dividends:10000,qualifiedDividends:10000});assert.equal(line(r,'Total income'),60000);assert.equal(r.federalTax,3820);
 const stacked=calculateEstimate({...base,wages:65550,longGains:10000});assert.equal(stacked.federalTax,7186);
});
test('netting capital losses reduces preferential income and caps annual ordinary loss',()=>{
 const r=calculateEstimate({...base,wages:80000,shortGains:-8000,longGains:5000});assert.equal(line(r,'Net capital gains / deductible loss'),-3000);
 assert.equal(line(calculateEstimate({...base,status:'separate',shortGains:-10000}),'Net capital gains / deductible loss'),-1500);
});
test('SE tax uses each spouse wage base and half regular SE tax adjustment',()=>{
 const r=calculateEstimate({...base,status:'joint',selfProfit:100000,spouseSelfProfit:100000,ssWages:184500,spouseSsWages:0});
 assert.equal(line(r,'Self-employment tax'),16807.7);assert.equal(line(r,'Adjustments (including half SE tax)'),8403.85);
 assert.equal(line(calculateEstimate({...base,selfProfit:400}),'Self-employment tax'),0);
});
test('NIIT and Additional Medicare distinguish income types and thresholds',()=>{
 const r=calculateEstimate({...base,wages:210000,medicareWages:210000,interest:10000});assert.equal(line(r,'Net Investment Income Tax'),380);assert.equal(line(r,'Additional Medicare tax'),90);
 const survivor=calculateEstimate({...base,status:'survivor',medicareWages:210000,interest:10000});assert.equal(line(survivor,'Additional Medicare tax'),90);
});
test('dependent credits require confirmation and phase out in $1000 increments',()=>{
 assert.equal(line(calculateEstimate({...base,wages:100000,children:1}),'Nonrefundable dependent credits'),0);
 assert.equal(line(calculateEstimate({...base,wages:200001,children:1,creditEligible:true}),'Nonrefundable dependent credits'),2150);
 assert.equal(calculateEstimate({...base,children:1,creditEligible:true}).federalBalance,0);
});
test('student loan phaseout, age deduction and simplified QBI are bounded',()=>{
 assert.equal(line(calculateEstimate({...base,wages:92500,studentLoan:2500}),'Adjustments (including half SE tax)'),1250);
 assert.equal(line(calculateEstimate({...base,status:'separate',studentLoan:2500}),'Adjustments (including half SE tax)'),0);
 assert.equal(line(calculateEstimate({...base,seniorCount:1}),'Standard deduction (including age addition)'),18150);
 assert.equal(line(calculateEstimate({...base,wages:100000,qbi:10000,qbiEligible:true}),'QBI deduction (simplified)'),2000);
 assert.equal(line(calculateEstimate({...base,wages:300000,qbi:10000,qbiEligible:true}),'QBI deduction (simplified)'),0);
});
test('detailed aggregates profits, records losses and prevents spouse allocation on single returns',()=>{
 const r=calculateEstimate({...base,mode:'detailed',businesses:[{receipts:10000,expenses:2000}],rentals:[{rent:10000,expenses:5000,depreciation:2000}],k1s:[{income:1000}]});
 assert.equal(line(r,'Self-employment profit included'),8000);assert.equal(line(r,'Positive rentals and pass-through income'),4000);
 assert.throws(()=>calculateEstimate({...base,mode:'detailed',businesses:[{owner:'spouse',receipts:10}]}),/joint/);
});
test('state amounts never masquerade as automatically calculated taxes; nonresident results withheld',()=>{
 assert.equal(calculateEstimate(base).stateBalance,null);
 assert.equal(calculateEstimate({...base,stateKnown:true,stateLiability:2000,statePaid:2500}).stateBalance,500);
 const r=calculateEstimate({...base,residency:'nonresident',wages:80000});assert.equal(r.federalTax,null);assert.equal(r.federalBalance,null);assert.equal(line(r,'Standard deduction (including age addition)'),null);
});
test('reject malformed amounts, unsafe text objects and oversized row lists',()=>{
 for(const extra of [{wages:'NaN'},{wages:Infinity},{wages:-2},{children:1.5},{wages:{}},{mode:'detailed',businesses:new Array(6).fill({})}])assert.throws(()=>calculateEstimate({...base,...extra}));
 const r=calculateEstimate({...base,notes:'x'.repeat(1000)});assert.equal(r.input.notes.length,400);assert.ok(sheetSummary(r).length<=2000);
});
