(()=>{
  const loader=document.currentScript;
  const path=loader?.dataset.scriptSrc||'';
  if(!/^\/(?:[A-Za-z0-9_-]+\/)+script\.js$/.test(path))return;
  const host=location.hostname, officialHost=['jarvistax.vercel.app','jarvistax.in','www.jarvistax.in'].includes(host)||/^jarvistax(?:-[a-z0-9-]+)?-dreamscriptmusic-2230\.vercel\.app$/.test(host);
  if(location.protocol!=='https:'||!officialHost)return;
  const box=document.getElementById('analytics-preferences'),state=document.getElementById('analytics-state');
  if(!box||!state)return;
  const key='jarvis-analytics-opt';
  const permitted=()=>{try{return localStorage.getItem(key)==='yes'}catch{return false}};
  const publicPath=/^\/(?:|about\/?|(?:services|pricing)(?:\/[a-z0-9-]+)?\/?|resources(?:\/blogs(?:\/[a-z0-9-]+)?|\/(?:refund-payments|state-tax-filing))?\/?)$/;
  const referrerSafe=()=>{
    if(!document.referrer)return true;
    try{
      const ref=new URL(document.referrer);
      if(ref.origin===location.origin)return publicPath.test(ref.pathname)&&!ref.search&&!ref.hash;
      return ref.pathname==='/'&&!ref.search&&!ref.hash;
    }catch{return false}
  };
  function redact(event){
    if(!permitted()||!referrerSafe()||event?.type!=='pageview')return null;
    try{const u=new URL(event.url,location.origin);if(u.origin!==location.origin||!publicPath.test(u.pathname))return null;u.search='';u.hash='';return {...event,url:u.toString()}}catch{return null}
  }
  let injected=false;
  function start(){
    if(injected||!permitted()||!publicPath.test(location.pathname)||!referrerSafe())return;
    injected=true;
    window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};
    window.va('beforeSend',redact);
    const script=document.createElement('script');script.src=path;script.async=true;script.referrerPolicy='no-referrer';document.head.append(script);
  }
  function render(){
    const on=permitted();
    state.textContent='Analytics preference: '+(on?'On':'Off');
    box.querySelectorAll('[data-analytics-opt]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.analyticsOpt===(on?'yes':'no'))));
  }
  box.hidden=false;
  box.querySelectorAll('[data-analytics-opt]').forEach(button=>button.addEventListener('click',()=>{
    try{localStorage.setItem(key,button.dataset.analyticsOpt)}catch{}
    render();start();
  }));
  window.addEventListener('storage',e=>{if(e.key===key){render();start()}});
  render();start();
})();
