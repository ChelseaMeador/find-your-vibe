{
const VIBES=["Chill","Lurk-friendly","Low-talk","Chatty","Funny","Cozy","Competitive","Newbie-friendly","Late night","Music","Sober","LGBTQ+ friendly","Family-friendly","18+"];
const COLORS=["#a35bff","#ff5fa2","#2fb7ff","#ff9a3c","#1fc98f","#7a6bff","#e04fd0"];
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const okHandle=h=>/^[A-Za-z0-9_]{2,25}$/.test(h);
const safeImg=u=>typeof u==="string"&&u.startsWith("https://")?u:"";
let rows=[],sel=new Set(),pick=new Set(),q="",me=null,hit=null,loaded=false;

const e=new URLSearchParams(location.search).get("error");
if(e){$("err").textContent=e;$("err").hidden=false;history.replaceState(null,"","/")}

const chipHtml=v=>`<button type="button" class="chip" aria-pressed="false" data-v="${esc(v)}">${esc(v)}</button>`;
$("chips").innerHTML=VIBES.map(chipHtml).join("");
function setPressed(box,set){for(const b of box.querySelectorAll(".chip"))b.setAttribute("aria-pressed",set.has(b.dataset.v))}
function color(h){let n=0;for(const c of h)n=(n*31+c.charCodeAt(0))%997;return COLORS[n%COLORS.length]}
function avatar(r){const h=r.handle||"?";const img=safeImg(r.avatar);return `<div class="av" style="background:${color(h)}">${img?`<img src="${esc(img)}" alt="">`:esc(h[0].toUpperCase())}</div>`}
function shown(){const t=q.trim().toLowerCase();return rows.filter(r=>[...sel].every(v=>r.vibes.includes(v))&&(!t||[r.handle,r.about,r.games.join(" ")].join(" ").toLowerCase().includes(t)))}
function card(r){
  const h=okHandle(r.handle)?r.handle:"",mine=me&&r.id===me.id;
  return `<article class="card${hit===r.id?" hit":""}" id="c-${esc(r.id)}">
  <div class="top">${avatar(r)}<div><h3>${esc(h)}</h3><div class="size">${esc(r.size)}</div></div></div>
  <div class="tags">${r.vibes.map(v=>`<span class="tag${sel.has(v)?" on":""}">${esc(v)}</span>`).join("")}</div>
  ${r.about?`<p class="about">${esc(r.about)}</p>`:""}
  ${r.games.length?`<div class="meta"><b>Plays:</b> ${esc(r.games.join(", "))}</div>`:""}
  ${r.schedule?`<div class="meta"><b>Live:</b> ${esc(r.schedule)}</div>`:""}
  <div class="acts">${h?`<a class="watch" href="https://kick.com/${esc(h)}" target="_blank" rel="noopener">Watch on Kick</a>`:""}
  ${mine?`<a class="ghost small" style="display:inline-flex;align-items:center;padding:0 16px;border-radius:999px;color:var(--ink);text-decoration:none" href="#join">Edit mine</a>`:""}
  ${me&&me.admin&&!mine?`<button class="ghost small" type="button" data-rm="${esc(r.id)}">Remove</button>`:""}
  ${!mine?`<button class="ghost small" type="button" data-rep="${esc(r.id)}">Report</button>`:""}</div></article>`;
}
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
$("q").addEventListener("input",ev=>{q=ev.target.value;hit=null;render()});
$("clear").addEventListener("click",()=>{sel.clear();hit=null;setPressed($("chips"),sel);render()});
$("list").addEventListener("click",async ev=>{
  const t=ev.target;
  if(t.id==="clr2"){sel.clear();setPressed($("chips"),sel);render();return}
  if(t.dataset.rm){if(t.dataset.sure!=="1"){t.dataset.sure="1";t.textContent="Tap again to remove";return}
    const r=await fetch("/api/listings?id="+encodeURIComponent(t.dataset.rm),{method:"DELETE"});if(r.ok)load();else t.textContent="Couldn't remove";return}
  if(t.dataset.rep){if(t.dataset.sure!=="1"){t.dataset.sure="1";t.textContent="Tap again to report";return}
    const r=await fetch("/api/report",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:t.dataset.rep})});t.textContent=r.ok?"Reported, thanks":"Couldn't report";t.disabled=true}
});
$("rand").addEventListener("click",()=>{const s=shown();if(!s.length)return;const r=s[Math.floor(Math.random()*s.length)];hit=r.id;render();document.getElementById("c-"+r.id)?.scrollIntoView({behavior:"smooth",block:"center"})});
$("raidbtn").addEventListener("click",()=>{
  const out=$("raidout");
  const pool=shown().filter(r=>(!me||r.id!==me.id)&&okHandle(r.handle));
  if(!pool.length){out.innerHTML=`<p class="meta">No one matches yet. Clear some vibes, or invite small streamers you know!</p>`;return}
  const r=pool[Math.floor(Math.random()*pool.length)],h=r.handle;
  out.innerHTML=`<div class="top">${avatar(r)}<div><h3>${esc(h)}</h3><div class="size">${esc(r.size)}</div></div></div>
  <div class="tags">${r.vibes.map(v=>`<span class="tag">${esc(v)}</span>`).join("")}</div>
  <div class="cmd"><code>/raid ${esc(h)}</code><button class="ghost small" type="button" id="cp">Copy command</button></div>
  <p class="meta">Check they're live first. If they're offline, pick again.</p>
  <div class="acts"><a class="watch" href="https://kick.com/${esc(h)}" target="_blank" rel="noopener">Check if they're live</a><button class="ghost small" type="button" id="again">Pick again</button></div>`;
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
(async()=>{try{const r=await fetch("/api/me");me=(await r.json()).user}catch{}renderAuth();load()})();
}
