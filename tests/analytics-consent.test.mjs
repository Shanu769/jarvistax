import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../ui/analytics-consent.js',import.meta.url),'utf8');
function harness({path='/',consent=null,referrer='',origin='https://jarvistax.vercel.app',scriptSrc='/_analytics-test/script.js',blockedStorage=false}={}){
  const added=[],prefs={value:consent},state={};
  const buttons=['yes','no'].map(v=>({dataset:{analyticsOpt:v},attrs:{},addEventListener(_,fn){this.click=fn},setAttribute(k,v){this.attrs[k]=v}}));
  const box={hidden:true,querySelectorAll(){return buttons}};
  const location=new URL(origin+path);
  const context={URL,location,document:{currentScript:{dataset:{scriptSrc}},referrer,getElementById(id){return id==='analytics-state'?state:box},createElement(){return{}},head:{append(x){added.push(x)}}},window:{addEventListener(){}},localStorage:{getItem(){if(blockedStorage)throw Error('blocked');return prefs.value},setItem(k,v){if(blockedStorage)throw Error('blocked');prefs.value=v}}};
  vm.runInNewContext(code,context);
  return {added,box,buttons,context,state,get hook(){return context.window.vaq?.[0]?.[1]}};
}
test('explicit consent is required and revocation stops future pageviews',()=>{
 const h=harness();assert.equal(h.added.length,0);h.buttons[1].click();assert.equal(h.added.length,0);h.buttons[0].click();assert.equal(h.added.length,1);assert.equal(h.buttons[0].attrs['aria-pressed'],'true');
 assert.equal(h.hook({type:'pageview',url:'https://jarvistax.vercel.app/resources/blogs?query=private#frag'}).url,'https://jarvistax.vercel.app/resources/blogs');
 assert.equal(h.hook({type:'event',url:'https://jarvistax.vercel.app/',data:{email:'private'}}),null);
 h.buttons[1].click();assert.equal(h.hook({type:'pageview',url:'https://jarvistax.vercel.app/'}),null);h.buttons[0].click();assert.equal(h.added.length,1);
});
test('nonpublic routes and sensitive referrers never load tracking',()=>{
 for(const v of ['/contact','/api/consultations','/resources/tax-estimators','/private','/resources/blogs/../../contact'])assert.equal(harness({path:v,consent:'yes'}).added.length,0);
 for(const v of ['https://jarvistax.vercel.app/contact','https://jarvistax.vercel.app/resources/blogs?q=private','https://example.org/personal?token=private'])assert.equal(harness({referrer:v,consent:'yes'}).added.length,0);
 const h=harness({consent:'yes'});assert.equal(h.hook({type:'pageview',url:'https://evil.example/'}),null);assert.equal(h.hook({type:'pageview',url:'https://jarvistax.vercel.app/contact'}),null);
});
test('invalid script paths and unavailable browser storage fail closed',()=>{
 assert.equal(harness({scriptSrc:'https://somewhere.example/script.js',consent:'yes'}).added.length,0);
 const h=harness({blockedStorage:true});h.buttons[0].click();assert.equal(h.added.length,0);
});

test('tracking only loads on verified HTTPS Jarvis project origins',()=>{
 for(const origin of ['https://example.com','https://jarvistax.evil.example','http://jarvistax.vercel.app','https://jarvistax-otherteam.vercel.app'])assert.equal(harness({origin,consent:'yes'}).added.length,0);
 for(const origin of ['https://jarvistax.vercel.app','https://jarvistax.in','https://www.jarvistax.in','https://jarvistax-6xkzmzczr-dreamscriptmusic-2230.vercel.app'])assert.equal(harness({origin,consent:'yes'}).added.length,1);
});

test('state directory pageviews require consent and strip state anchors and query strings',()=>{
 const path='/resources/state-tax-filing';assert.equal(harness({path}).added.length,0);
 const h=harness({path,consent:'yes'});assert.equal(h.added.length,1);
 assert.equal(h.hook({type:'pageview',url:'https://jarvistax.vercel.app'+path+'?private=1#state-texas'}).url,'https://jarvistax.vercel.app'+path);
});
