import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../ui/google-analytics-consent.js',import.meta.url),'utf8');
const id='G-K34NX5JYTS';
function harness({path='/',consent=null,oldConsent='yes',referrer='',origin='https://jarvistax.vercel.app',blockedStorage=false}={}){
 const added=[],prefs=new Map([['jarvis-analytics-opt',oldConsent],['jarvis-ga4-opt-v1',consent]]),state={};
 const buttons=['yes','no'].map(v=>({dataset:{googleAnalyticsOpt:v},attrs:{},addEventListener(_,fn){this.click=fn},setAttribute(k,v){this.attrs[k]=v}}));
 const box={hidden:true,querySelectorAll(){return buttons}};const window={addEventListener(){}};
 const context={URL,Date,location:new URL(origin+path),document:{title:'Jarvis Tax',referrer,getElementById(id){return id==='google-analytics-state'?state:box},createElement(){return{}},head:{append(x){added.push(x)}}},window,localStorage:{getItem(k){if(blockedStorage)throw Error('blocked');return prefs.get(k)},setItem(k,v){if(blockedStorage)throw Error('blocked');prefs.set(k,v)}}};
 vm.runInNewContext(code,context);return{added,buttons,window,state,box,location:context.location,commands:()=>Array.from(window.dataLayer||[],x=>Array.from(x))};
}
test('existing Vercel consent never authorizes Google; separate opt-in gates script and explicit pageview',()=>{
 const h=harness();assert.equal(h.added.length,0);assert.equal(h.window['ga-disable-'+id],true);h.buttons[0].click();assert.equal(h.added.length,1);assert.equal(h.added[0].src,'https://www.googletagmanager.com/gtag/js?id='+id);assert.equal(h.added[0].referrerPolicy,'no-referrer');h.added[0].onload();
 const c=h.commands();assert.equal(c[0][0],'consent');assert.equal(c[0][1],'default');assert.equal(c[0][2].analytics_storage,'denied');assert.equal(c[1][2].analytics_storage,'granted');assert.equal(c[1][2].ad_storage,'denied');assert.equal(c[1][2].ad_user_data,'denied');assert.equal(c[1][2].ad_personalization,'denied');
 const config=c.find(x=>x[0]==='config')[2];assert.equal(config.send_page_view,false);assert.equal(config.allow_google_signals,false);assert.equal(config.allow_ad_personalization_signals,false);assert.equal(config.allow_enhanced_conversions,false);assert.equal(config.cookie_expires,7776000);const event=c.find(x=>x[0]==='event');assert.equal(event[1],'page_view');assert.equal(event[2].page_location,'https://jarvistax.vercel.app/');assert.equal(event[2].page_referrer,'');assert.equal(Object.keys(event[2]).sort().join(','),'page_location,page_referrer,page_title,send_to');
 h.buttons[1].click();assert.equal(h.window['ga-disable-'+id],true);assert.equal(h.commands().at(-1)[2].analytics_storage,'denied');h.buttons[0].click();assert.equal(h.added.length,1);assert.equal(h.commands().filter(x=>x[0]==='event').length,1);
});
test('no tag on sensitive pages, query strings, fragments, unsafe referrers, or alternate hosts',()=>{
 for(const path of ['/contact','/resources/tax-estimators','/privacy','/not-real','/resources/blogs?x=private','/resources/state-tax-filing#texas','/?email=test'])assert.equal(harness({path,consent:'yes'}).added.length,0,path);
 for(const referrer of ['https://jarvistax.vercel.app/contact','https://jarvistax.vercel.app/resources/blogs?private=1','https://example.org/private','https://example.org/?email=private'])assert.equal(harness({referrer,consent:'yes'}).added.length,0);
 for(const origin of ['http://jarvistax.vercel.app','https://jarvistax.in','https://jarvistax-verify-dreamscriptmusic-2230.vercel.app','https://jarvistax.vercel.app.evil.net'])assert.equal(harness({origin,consent:'yes'}).added.length,0);
 assert.equal(harness({blockedStorage:true,consent:'yes'}).added.length,0);
});
test('safe referrals are reduced to origin and public paths are eligible',()=>{
 const h=harness({path:'/services/individual',referrer:'https://jarvistax.vercel.app/resources/blogs',consent:'yes'});assert.equal(h.added.length,1);h.added[0].onload();assert.equal(h.commands().find(x=>x[0]==='event')[2].page_referrer,'https://jarvistax.vercel.app/');
});

test('revocation while Google tag is loading prevents config and pageview',()=>{
 const h=harness();h.buttons[0].click();h.buttons[1].click();h.added[0].onload();assert.equal(h.window['ga-disable-'+id],true);assert.equal(h.commands().filter(x=>x[0]==='config'||x[0]==='event').length,0);
});

 test('an initially sensitive query remains excluded even after history strips it',()=>{const h=harness({path:'/resources/blogs?private=1',consent:'yes'});h.location.search='';h.buttons[0].click();assert.equal(h.added.length,0);});
