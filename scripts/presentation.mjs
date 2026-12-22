const drawings = {
  individual: '<circle cx="11" cy="8" r="4"/><path d="M3 21v-2a6 6 0 0 1 6-5h3m3 4 2 2 5-6"/>',
  business: '<path d="M4 21V4h10v17M14 10h6v11M2 21h20M8 8h2M8 12h2M8 16h2"/>',
  'foreign-reporting': '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6.5q7 3 14 0M5 17.5q7-3 14 0"/>',
  'indian-tax': '<path d="M6 4h13M6 9h13M7 4h3a5 5 0 0 1 0 10H7l8 7"/>',
  bookkeeping: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 3v18M12 8h5M12 12h4"/>'
};
export const icon = id => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+drawings[id]+'</svg>';
export const arrow = '<svg aria-hidden="true" class="forward" viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
export function serviceTiles(catalog,esc){
  return Object.entries(catalog).map(([id,s])=>{
    const category = ['foreign-reporting','indian-tax'].includes(id)?'cross':id==='bookkeeping'?'business':id;
    return `<a class="service-tile" data-category="${category}" href="/services/${id}">
      <div class="service-symbol">${icon(id)}</div>
      <div><h3>${esc(s.name)}</h3><p>${esc(s.intro)}</p><span>Explore service ${arrow}</span></div>
    </a>`;
  }).join('');
}
const artwork = `<div class="guide-art" aria-hidden="true"><div class="paper"><strong>W-2</strong><i></i><i></i><i></i><i></i><i></i></div><div class="stamp"><svg width="30" viewBox="0 0 32 32" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"><path d="m7 16 6 6L25 9"/></svg></div></div>`;
export function directory(blogs,esc){
  const categories=[...new Set(blogs.map(b=>b.category))].sort();
  const cards=blogs.map((b,i)=>`<a class="blog-card${i===0?' lead-guide':''}" data-blog-card data-category="${esc(b.category)}" href="/resources/blogs/${b.slug}">
      <div class="blog-card-top"><span>${i===0?'2027 FILING SEASON':esc(b.category)}</span><small>${b.read}</small></div>
      <h2>${esc(b.title)}</h2><p>${esc(b.summary)}</p><b>Read guide ${arrow}</b>${i===0?artwork:''}</a>`).join('');
  return `<section class="section blog-directory">
    <div class="guide-head"><div><div class="eyebrow">JARVIS TAX INSIGHTS</div><h1>Tax guides</h1></div>
      <div class="browse-fields"><label class="blog-search">Search ${blogs.length} guides<input id="blog-search" type="search" placeholder="W-2, refund, HSA, FBAR…" autocomplete="off"></label>
      <label>Topic<select id="blog-topic"><option value="">All topics</option>${categories.map(c=>'<option value="'+esc(c)+'">'+esc(c.charAt(0)+c.slice(1).toLowerCase().replace('Irs','IRS'))+'</option>').join('')}</select></label></div>
    </div>
    <div class="guide-bar"><h2 id="guide-heading">Filing season picks</h2><span id="blog-count" role="status">${blogs.length} guides</span><button hidden id="clear-guides">Clear filters</button></div>
    <div class="blog-grid" id="guide-list">${cards}</div>
    <div class="guide-more"><button hidden class="pill outline" id="more-guides" aria-controls="guide-list">Show more guides</button></div>
  </section>`;
}
export function relatedLinks(article,blogs,esc){
  const related = article.related.map(slug=>blogs.find(b=>b.slug===slug));
  return '<section class="further"><h2>Related guides</h2>'+related.map(b=>'<a href="/resources/blogs/'+b.slug+'">'+esc(b.title)+arrow+'</a>').join('')+'</section>';
}
