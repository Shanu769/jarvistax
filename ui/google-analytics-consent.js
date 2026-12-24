(()=>{
  // A separate, explicit choice is required even for visitors who already allowed Vercel analytics.
  const id='G-K34NX5JYTS', key='jarvis-ga4-opt-v1';
  // Capture the entry URL before app.js can rewrite its query or fragment.
  const entry={path:location.pathname,search:location.search,hash:location.hash};
  const host=location.hostname;
  if(location.protocol!=='https:'||host!=='jarvistax.vercel.app')return;
  const box=document.getElementById('google-analytics-preferences'), state=document.getElementById('google-analytics-state');
  if(!box||!state)return;
  const publicPath=/^\/(?:|about\/?|(?:services|pricing)(?:\/[a-z0-9-]+)?\/?|resources(?:\/blogs(?:\/[a-z0-9-]+)?\/?|\/(?:refund-payments|state-tax-filing))?\/?)$/;
  const permitted=()=>{try{return localStorage.getItem(key)==='yes'}catch{return false}};
  const eligible=()=>{
    if(!publicPath.test(entry.path)||entry.search||entry.hash||location.pathname!==entry.path||location.search||location.hash)return false;
    if(!document.referrer)return true;
    try{const ref=new URL(document.referrer);return !ref.search&&!ref.hash&&(ref.origin===location.origin?publicPath.test(ref.pathname):ref.pathname==='/')}catch{return false}
  };
  let injected=false, loaded=false, configured=false;
  const blocked={analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  const allowed={...blocked,analytics_storage:'granted'};
  window['ga-disable-'+id]=true;
  function configure(){
    if(configured||!loaded||!permitted()||!eligible())return;
    configured=true;
    const tag=window.gtag;
    window['ga-disable-'+id]=false;
    tag('consent','update',allowed);
    tag('set','ads_data_redaction',true);
    tag('set','url_passthrough',false);
    tag('js',new Date());
    const safeLocation=location.origin+location.pathname;
    const safeReferrer=document.referrer?new URL(document.referrer).origin+'/':'';
    tag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,allow_enhanced_conversions:false,page_location:safeLocation,page_referrer:safeReferrer,cookie_flags:'SameSite=Lax;Secure',cookie_expires:7776000,cookie_update:false});
    tag('event','page_view',{send_to:id,page_location:safeLocation,page_referrer:safeReferrer,page_title:document.title});
  }
  function sync(){
    const on=permitted();
    state.textContent='Google Analytics preference: '+(on?'On':'Off');
    box.querySelectorAll('[data-google-analytics-opt]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.googleAnalyticsOpt===(on?'yes':'no'))));
    if(!on||!eligible()){
      window['ga-disable-'+id]=true;
      if(injected&&typeof window.gtag==='function')window.gtag('consent','update',blocked);
      return;
    }
    if(injected){
      if(configured){window['ga-disable-'+id]=false;window.gtag('consent','update',allowed);}
      else configure();
      return;
    }
    injected=true;
    window.dataLayer=window.dataLayer||[];
    window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
    window.gtag('consent','default',blocked);
    const script=document.createElement('script');script.async=true;script.referrerPolicy='no-referrer';script.src='https://www.googletagmanager.com/gtag/js?id='+id;
    script.onload=()=>{loaded=true;configure();};
    document.head.append(script);
  }
  box.hidden=false;
  box.querySelectorAll('[data-google-analytics-opt]').forEach(button=>button.addEventListener('click',()=>{
    try{localStorage.setItem(key,button.dataset.googleAnalyticsOpt)}catch{}
    sync();
  }));
  window.addEventListener('storage',e=>{if(e.key===key)sync()});
  window.addEventListener('hashchange',sync);
  window.addEventListener('popstate',sync);
  sync();
})();
