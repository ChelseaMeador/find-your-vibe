{
const VIBES=["Chill","Lurk-friendly","Low-talk","Chatty","Funny","Cozy","Competitive","Newbie-friendly","Late night","Music","Sober","LGBTQ+ friendly","Family-friendly","18+"];
const COLORS=["#a35bff","#ff5fa2","#2fb7ff","#ff9a3c","#1fc98f","#7a6bff","#e04fd0"];
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const okHandle=h=>/^[A-Za-z0-9_]{2,25}$/.test(h);
const safeImg=u=>typeof u==="string"&&u.startsWith("https://")?u:"";
let rows=[],sel=new Set(),pick=new Set(),q="",me=null,hit=null,loaded=false,live={},liveOnly=false;
const revCache={},draft={};
const stars=n=>"★★★★★".slice(0,n)+"☆☆☆☆☆".slice(0,5-n);
const ago=t=>{const m=Math.round((Date.now()-t)/60000);if(m<60)return m<=1?"just now":m+" min ago";const h=Math.round(m/60);if(h<24)return h+" h ago";return Math.round(h/24)+" d ago"};

const e=new URLSearchParams(location.search).get("error");
if(e){$("err").textContent=e;$("err").hidden=false;history.replaceState(null,"","/")}

const chipHtml=v=>`<button type="button" class="chip" aria-pressed="false" data-v="${esc(v)}">${esc(v)}</button>`;
$("chips").innerHTML=VIBES.map(chipHtml).join("");
function setPressed(box,set){for(const b of box.querySelectorAll(".chip"))b.setAttribute("aria-pressed",set.has(b.dataset.v))}
function color(h){let n=0;for(const c of h)n=(n*31+c.charCodeAt(0))%997;return COLORS[n%COLORS.length]}
function avatar(r){const h=r.handle||"?";const img=safeImg(r.avatar);return `<div class="av" style="background:${color(h)}">${img?`<img src="${esc(img)}" alt="">`:esc(h[0].toUpperCase())}</div>`}
function shown(){const t=q.trim().toLowerCase();return rows.filter(r=>(!liveOnly||live[r.id])&&[...sel].every(v=>r.vibes.includes(v))&&(!t||[r.handle,r.about,r.games.join(" ")].join(" ").toLowerCase().includes(t))).sort((a,b)=>(live[b.id]?1:0)-(live[a.id]?1:0))}
function card(r){
  const h=okHandle(r.handle)?r.handle:"",mine=me&&r.id===me.id;
  const L=live[r.id];
  return `<article class="card${hit===r.id?" hit":""}${L?" islive":""}" id="c-${esc(r.id)}">
  <div class="top">${avatar(r)}<div><h3>${esc(h)}</h3><div class="size">${esc(r.size)}</div></div></div>
  <div>${L?`<span class="livebadge">LIVE · ${esc(L.viewers)} watching</span>`:`<span class="offbadge">Offline</span>`}</div>
  ${L&&(L.title||L.category)?`<div class="livetitle">${esc(L.title)}${L.category?` <span class="meta">· ${esc(L.category)}</span>`:""}</div>`:""}

  <div class="tags">${r.vibes.map(v=>`<span class="tag${sel.has(v)?" on":""}">${esc(v)}</span>`).join("")}</div>
  ${r.about?`<p class="about">${esc(r.about)}</p>`:""}
  ${r.games.length?`<div class="meta"><b>Plays:</b> ${esc(r.games.join(", "))}</div>`:""}
  ${r.schedule?`<div class="meta"><b>Live:</b> ${esc(r.schedule)}</div>`:""}
  <div class="acts">${h?`<a class="watch" href="https://kick.com/${esc(h)}" target="_blank" rel="noopener">Watch on Kick</a>`:""}
  ${mine?`<a class="ghost small" style="display:inline-flex;align-items:center;padding:0 16px;border-radius:999px;color:var(--ink);text-decoration:none" href="#join">Edit mine</a>`:""}
  ${me&&me.admin&&!mine?`<button class="ghost small" type="button" data-rm="${esc(r.id)}">Remove</button>`:""}
  ${!mine?`<button class="ghost small" type="button" data-rep="${esc(r.id)}">Report</button>`:""}</div>
  </article>`;
}
function revPanel(r,mine){
  const list=revCache[r.id];
  if(!list)return `<div class="revs"><p class="meta">Loading reviews…</p></div>`;
  const myRev=me&&list.find(x=>x.reviewerId===me.id);
  const d=draft[r.id]||(draft[r.id]={rating:myRev?myRev.rating:0,body:myRev?myRev.body||"":""});
  let form="";
  if(!me)form=`<p class="meta"><a href="/auth/login" style="color:var(--kick)">Sign in with Kick</a> to leave a review of Find Your Vibe.</p>`;
  else if(!mine)form=`<div class="revform" data-form="${esc(r.id)}"><b>${myRev?"Edit your review":"Leave a review"}</b>
    <div class="starpick" role="group" aria-label="Your rating">${[1,2,3,4,5].map(n=>`<button type="button" data-star="${n}" aria-label="${n} star${n>1?"s":""}" class="${n<=d.rating?"on":""}">★</button>`).join("")}</div>
    <textarea maxlength="280" placeholder="What do you think of Find Your Vibe? Ideas welcome! (optional, 280 characters)" data-body="1">${esc(d.body)}</textarea>
    <div class="acts"><button class="go small" type="button" data-post="${esc(r.id)}">${myRev?"Update review":"Post review"}</button><span class="meta" data-rmsg="1"></span></div></div>`;
  const items=list.map(x=>{const own=me&&x.reviewerId===me.id;return `<div class="rev"><div class="rh"><span>${esc(x.reviewer)}</span><span class="st">${stars(x.rating)}</span></div>
    ${x.body?`<p>${esc(x.body)}</p>`:""}<div class="ra"><span class="meta">${esc(ago(x.createdAt))}</span>
    ${own||(me&&me.admin)?`<button type="button" data-rdel="${esc(r.id)}" data-who="${esc(x.reviewerId)}">Delete</button>`:""}
    ${!own?`<button type="button" data-rrep="${esc(r.id)}" data-who="${esc(x.reviewer)}">Report</button>`:""}</div></div>`}).join("");
  return `<div class="revs">${form}${items||`<p class="meta">No reviews yet.</p>`}</div>`;
}
async function loadRevs(id){try{const r=await fetch("/api/reviews?id="+encodeURIComponent(id));revCache[id]=(await r.json()).reviews||[]}catch{revCache[id]=[]}renderSite()}
function renderSite(){
  const box=$("siterev");if(!box)return;const list=revCache.site;
  const sum=$("sitesum");
  if(list&&list.length){const avg=list.reduce((a,x)=>a+x.rating,0)/list.length;sum.innerHTML=`<span class="bigstar">★ ${esc(avg.toFixed(1))}</span> <span class="meta">from ${esc(list.length)} review${list.length===1?"":"s"}</span>`}
  else sum.innerHTML=`<span class="meta">No reviews yet. Be the first to tell us what you think!</span>`;
  const a=document.activeElement;if(a&&a.closest&&a.closest("#siterev")&&a.tagName==="TEXTAREA")return;
  box.innerHTML=revPanel({id:"site"},false);
}
async function loadLive(){try{const r=await fetch("/api/live");const d=await r.json();live=d.live||{}}catch{}const a=document.activeElement;if(a&&a.closest&&a.closest("#list")&&a.tagName==="TEXTAREA")return;render()}
function render(){
  const s=shown();
  $("count").textContent=loaded?`${s.length} of ${rows.length} streamer${rows.length===1?"":"s"}`:"";
  if(!loaded){$("list").innerHTML="";return}
  if(!rows.length){$("list").innerHTML=`<div class="empty"><h3>No streamers listed yet</h3><p>Be the first small streamer people can find here.</p><a class="watch" href="#join">List your stream</a></div>`;return}
  if(!s.length){$("list").innerHTML=`<div class="empty"><h3>No one matches all those vibes yet</h3><p>Try fewer vibes, or a different search.</p><button class="go" type="button" id="clr2">Clear vibes</button></div>`;return}
  $("list").innerHTML=s.map(card).join("");
}
async function load(){
  try{const r=await fetch("/api/listings");const d=await r.json();rows=d.listings||[];loaded=true;$("status").textContent=""}
  catch{loaded=true;$("status").textContent="Couldn't load streamers right now. Refresh to try again."}
  render();fillMine();
}
$("chips").addEventListener("click",ev=>{const b=ev.target.closest(".chip");if(!b)return;const v=b.dataset.v;sel.has(v)?sel.delete(v):sel.add(v);hit=null;setPressed($("chips"),sel);render()});
$("liveonly").addEventListener("click",()=>{liveOnly=!liveOnly;$("liveonly").setAttribute("aria-pressed",liveOnly);render()});
$("q").addEventListener("input",ev=>{q=ev.target.value;hit=null;render()});
$("clear").addEventListener("click",()=>{sel.clear();hit=null;setPressed($("chips"),sel);render()});
$("siterev").addEventListener("input",ev=>{const f=ev.target.closest("[data-form]");if(f&&ev.target.dataset.body)draft[f.dataset.form].body=ev.target.value});
$("siterev").addEventListener("click",async ev=>{
  const t=ev.target.closest("button");if(!t)return;
  if(t.dataset.star){const f=t.closest("[data-form]");draft[f.dataset.form].rating=+t.dataset.star;renderSite();return}
  if(t.dataset.post){const id=t.dataset.post,d=draft[id],msg=t.parentElement.querySelector("[data-rmsg]");
    if(!d.rating){msg.textContent="Pick 1 to 5 stars first.";return}
    t.disabled=true;msg.textContent="Saving…";
    const r=await fetch("/api/reviews",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({id,rating:d.rating,body:d.body})}).catch(()=>null);
    if(r&&r.ok){delete revCache[id];delete draft[id];loadRevs(id)}else{let m="Couldn't save.";try{m=(await r.json()).error||m}catch{}msg.textContent=m;t.disabled=false}return}
  if(t.dataset.rdel){if(t.dataset.sure!=="1"){t.dataset.sure="1";t.textContent="Tap again to delete";return}
    const id=t.dataset.rdel;const r=await fetch("/api/reviews?id="+encodeURIComponent(id)+"&reviewer="+encodeURIComponent(t.dataset.who),{method:"DELETE"});
    if(r.ok){delete revCache[id];delete draft[id];loadRevs(id)}else t.textContent="Couldn't delete";return}
  if(t.dataset.rrep){if(t.dataset.sure!=="1"){t.dataset.sure="1";t.textContent="Tap again to report";return}
    const r=await fetch("/api/report",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:"site",reason:"site review by "+t.dataset.who})});t.textContent=r.ok?"Reported":"Couldn't report";t.disabled=true;return}
});
$("list").addEventListener("click",async ev=>{
  const t=ev.target.closest("button")||ev.target;
  if(t.dataset.rm){if(t.dataset.sure!=="1"){t.dataset.sure="1";t.textContent="Tap again to remove";return}
    const r=await fetch("/api/listings?id="+encodeURIComponent(t.dataset.rm),{method:"DELETE"});if(r.ok)load();else t.textContent="Couldn't remove";return}
  if(t.dataset.rep){if(t.dataset.sure!=="1"){t.dataset.sure="1";t.textContent="Tap again to report";return}
    const r=await fetch("/api/report",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:t.dataset.rep})});t.textContent=r.ok?"Reported, thanks":"Couldn't report";t.disabled=true}
});
$("rand").addEventListener("click",()=>{const s=shown();if(!s.length)return;const r=s[Math.floor(Math.random()*s.length)];hit=r.id;render();document.getElementById("c-"+r.id)?.scrollIntoView({behavior:"smooth",block:"center"})});
$("raidbtn").addEventListener("click",()=>{
  const out=$("raidout");
  const all=shown().filter(r=>(!me||r.id!==me.id)&&okHandle(r.handle));
  const lv=all.filter(r=>live[r.id]);
  const pool=lv.length?lv:all;
  if(!pool.length){out.innerHTML=`<p class="meta">No one matches yet. Clear some vibes, or invite small streamers you know!</p>`;return}
  const r=pool[Math.floor(Math.random()*pool.length)],h=r.handle;
  out.innerHTML=`<div class="top">${avatar(r)}<div><h3>${esc(h)}</h3><div class="size">${esc(r.size)}</div></div></div>
  <div class="tags">${r.vibes.map(v=>`<span class="tag">${esc(v)}</span>`).join("")}</div>
  <div class="cmd"><code>/raid ${esc(h)}</code><button class="ghost small" type="button" id="cp">Copy command</button></div>
  <p class="meta">${live[r.id]?`They're live now with ${esc(live[r.id].viewers)} watching. Go send that raid!`:"Nobody matching is live right now, so this pick is offline. Pick again or check back soon."}</p>
  <div class="acts"><a class="watch" href="https://kick.com/${esc(h)}" target="_blank" rel="noopener">Open their channel</a><button class="ghost small" type="button" id="again">Pick again</button></div>`;
  $("again").onclick=()=>$("raidbtn").click();
  $("cp").onclick=async x=>{try{await navigator.clipboard.writeText("/raid "+h);x.target.textContent="Copied!"}catch{x.target.textContent="Copy it by hand"}};
});

function say(t,c){const m=$("msg");if(m){m.textContent=t;m.className=c||""}}
function fillMine(){
  if(!me||!$("f"))return;const r=rows.find(x=>x.id===me.id);if(!r)return;
  $("size").value=r.size;$("games").value=r.games.join(", ");$("sched").value=r.schedule||"";$("about").value=r.about||"";
  pick=new Set(r.vibes);setPressed($("fv"),pick);$("jt").textContent="Your listing";$("save").textContent="Update my listing";$("del").hidden=false;
}
function renderAuth(){
  if(!me){
    $("authbox").innerHTML=`<a class="kickbtn" href="/auth/login">Sign in with Kick</a>`;
    $("joinbody").innerHTML=`<div class="empty" style="text-align:left"><h3>Sign in to list your stream</h3><p>It takes 10 seconds and proves the channel is yours.</p><a class="kickbtn" href="/auth/login">Sign in with Kick</a></div>`;
    return;
  }
  $("authbox").innerHTML=`<div class="who" style="padding:6px 12px"><b>${esc(me.handle)}</b></div>`;
  $("joinbody").innerHTML="";$("joinbody").appendChild($("formtpl").content.cloneNode(true));
  $("mename").textContent=me.handle;const img=safeImg(me.avatar);if(img)$("meav").src=img;else $("meav").remove();
  $("fv").innerHTML=VIBES.map(chipHtml).join("");
  $("fv").addEventListener("click",ev=>{const b=ev.target.closest(".chip");if(!b)return;const v=b.dataset.v;if(pick.has(v))pick.delete(v);else if(pick.size<5)pick.add(v);else{say("You can pick up to 5 vibes.","err");return}setPressed($("fv"),pick)});
  $("logout").addEventListener("click",async ev=>{ev.preventDefault();await fetch("/auth/logout",{method:"POST"});location.href="/"});
  let busy=false;
  $("f").addEventListener("submit",async ev=>{
    ev.preventDefault();if(!pick.size){say("Pick at least one vibe.","err");return}if(busy)return;busy=true;say("Saving…");
    const body={size:$("size").value,vibes:[...pick],games:$("games").value.split(",").map(s=>s.trim()).filter(Boolean),schedule:$("sched").value,about:$("about").value};
    const r=await fetch("/api/listings",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify(body)}).catch(()=>null);
    busy=false;
    if(r&&r.ok){say("You're listed! Viewers can find you now.","ok");$("save").textContent="Update my listing";$("del").hidden=false;load()}
    else{let m="Couldn't save. Try again.";try{m=(await r.json()).error||m}catch{}say(m,"err")}
  });
  $("del").addEventListener("click",async()=>{const b=$("del");if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="Tap again to remove";return}
    const r=await fetch("/api/listings",{method:"DELETE"});if(r.ok){location.reload()}else say("Couldn't remove it. Try again.","err")});
  fillMine();
}
(async()=>{try{const r=await fetch("/api/me");me=(await r.json()).user}catch{}renderAuth();load();loadLive();loadRevs("site");setInterval(loadLive,60000)})();
}
