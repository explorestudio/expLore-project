        // ═══════════════════════════════════════════════════════
        // INTRO ANIMÉE — ville en trois plans, musée, poussière, nébuleuse,
        // passant à la tête d'or et sa carte, anneau qui devient le o d'ExpLore.
        // Reprise à l'identique de l'artefact retravaillé (25/10).
        // API : Intro2.start() / Intro2.stop()
        // Les boutons « Commencer » et « passer » appellent finishIntroBD() /
        // skipIntroBD(), qui font le fondu de l'overlay puis Intro2.stop().
        // ═══════════════════════════════════════════════════════
        const Intro2 = (function () {
            'use strict';

            /* ═══════════ Réglages (secondes, sauf mention) ═══════════ */
            const D={ fade:1.2, enterA:1.6, text:4.0, suite:5.8 };       // plans 1 à 6 : l'ouverture
            const SPEED_A=26, SPEED_B=23;                                  // px par seconde, les deux promeneurs
            const SPEED_PASSANT=48, SPEED_EXIT=62;                         // le passant à la tête jaune, la sortie des silhouettes
            const OUT_NORMAL=1000;                                         // disparition des autres phrases
            const TRAIL_EVERY=.075, TRAIL_CAP=420;
            const OUT_MS=1800;                                             // disparition lente de la première phrase
            const T_PHRASE_B=OUT_MS/1000+.8;                               // la deuxième phrase vient 0,8 s après que la première a disparu
            const T_PHRASE_C=OUT_NORMAL/1000+1.6;                          // la troisième phrase vient 1,6 s après que la deuxième a disparu : on voit d'abord l'accrétion seule
            const PHRASES=[
                "Ce que nous oublions ne disparaît pas.",
                "Une matière reste là, autour de nous.",
                "Elle s'attache à des endroits."
            ];
            const BEATS=['open','trail','accretion','nebula','title'];

            const $=id=>document.getElementById(id);
            // Éléments résolus dans start() : le module est défini une fois, l'intro peut être rejouée.
            let textEl=null, nextEl=null, startEl=null, brandEl=null, gapEl=null, oEl=null, says=[], reduce=false;
            const TAU=6.2832;
            const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
            function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let q=Math.imul(a^a>>>15,1|a);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296;};}

            /* ═══════════ Scène ═══════════ */
            let cv=null, ctx=null;
            let W=0,H=0,dpr=1,t=0,dt=.016,lastT=0,elapsed=0,introA=0;
            let skyL=null,cityL=null;
            let streetY=0,laneB=0,laneF=0,FIG=0,MU=null;
            let buildings=[], wins=[], cyc=[], ambient=[], trail=[], walkers=[], clouds=[], motes=[], docked=[], blobs=[];
            let startedAt=0, nextWin=0, canAdvance=false, busy=false, emitting=false, ev={}, beat=0, sched=[];
            let popOn=false, nSpawned=0, lastSpawnT=0;
            let deposit=0, nebForm=0, nebTarget=0, gathered=false, cardAt=0, ring=null, titleOn=false, titleA=0;
            const NEB={x:0,y:0}, NEB0={x:0,y:0};
            let plainL=null, dissolve=0, dissolveOn=false, nebMove=0, nebMoveOn=false, nebE=0;

            const after=(sec,fn)=>{ sched.push({at:t+sec,fn}); };

            const LAYERS=[
                { col:'#19234f', wMin:.045, wMax:.080, hMin:.10, hMax:.21, gap:[.005,.040], fog:.20 },   // plan lointain, plus clair
                { col:'#121a43', wMin:.055, wMax:.095, hMin:.15, hMax:.28, gap:[.030,.085], fog:.13 },
                { col:'#0c1233', wMin:.060, wMax:.110, hMin:.19, hMax:.34, gap:[.060,.130], fog:.08 }    // plan proche, le plus sombre
            ];
            const LOBES=[[-.30,-.015,.075],[-.17,-.07,.115],[0,-.12,.15],[.18,-.07,.115],[.31,-.02,.08],[.06,-.04,.10]];

            function mkLayer(){
                const c=document.createElement('canvas'); c.width=Math.round(W*dpr); c.height=Math.round(H*dpr);
                const g=c.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0); return [c,g];
            }
            const topAt=x=>{ let y=streetY; for(const b of buildings) if(x>=b.x&&x<=b.x+b.w&&b.top<y) y=b.top; return y; };

            function resize(){
                dpr=Math.min(window.devicePixelRatio||1,2);
                W=cv.clientWidth; H=cv.clientHeight;
                cv.width=W*dpr; cv.height=H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
                streetY=H*.675; laneB=H*.716; laneF=H*.740; FIG=Math.min(H,W)*.16;
                build();
            }

            function build(){
                const rnd=mulberry(20261025);

                /* — silhouette de la ville : trois plans, de plus en plus sombres — */
                buildings=[];
                LAYERS.forEach((L,li)=>{
                    let x=-(.02+rnd()*.03);
                    while(x<1.02){
                        const w=L.wMin+rnd()*(L.wMax-L.wMin);
                        let h=L.hMin+rnd()*(L.hMax-L.hMin); if(rnd()<.18) h*=1.22;       // quelques tours
                        buildings.push({x:x*W,w:w*W,top:streetY-h*H,layer:li,roof:rnd()});
                        x+=w+L.gap[0]+rnd()*(L.gap[1]-L.gap[0]);
                    }
                });

                /* — le musée : un temple bas, au premier plan. La nébuleuse s'y attachera. — */
                MU={ w:W*.26, x:W*.47, stepsH:H*.013, colH:H*.070, entH:H*.012, pedH:H*.034 };
                MU.top=streetY-(MU.stepsH+MU.colH+MU.entH+MU.pedH);
                buildings=buildings.filter(b=>!(b.layer===2 && b.x+b.w/2>MU.x-14 && b.x+b.w/2<MU.x+MU.w+14));
                buildings.push({x:MU.x-MU.w*.03,w:MU.w*1.06,top:MU.top,layer:3,museum:true});
                NEB0.x=MU.x+MU.w/2; NEB0.y=MU.top+H*.02; NEB.x=NEB0.x; NEB.y=NEB0.y;

                /* — couche du ciel : dégradé, étoiles, lune — */
                let [sc,sg]=mkLayer();
                const gr=sg.createLinearGradient(0,0,0,streetY);
                gr.addColorStop(0,'#09102c'); gr.addColorStop(.5,'#141f55'); gr.addColorStop(1,'#26397a');
                sg.fillStyle=gr; sg.fillRect(0,0,W,H);
                for(let i=0;i<26;i++){                                             // peu d'étoiles, plutôt hautes : elles ne brouillent pas la poussière
                    const y=rnd()*streetY*.40, a=.22+rnd()*.48;
                    sg.fillStyle='rgba(222,226,255,'+a.toFixed(2)+')';
                    sg.beginPath(); sg.arc(rnd()*W,y,.4+rnd()*.8,0,TAU); sg.fill();
                }
                const mx=W*.76, my=H*.165, R=W*.052;
                const halo=sg.createRadialGradient(mx,my,R*.6,mx,my,R*4);
                halo.addColorStop(0,'rgba(243,234,210,.16)'); halo.addColorStop(1,'rgba(243,234,210,0)');
                sg.fillStyle=halo; sg.fillRect(mx-R*4,my-R*4,R*8,R*8);
                sg.save(); sg.beginPath(); sg.arc(mx,my,R,0,TAU); sg.clip();
                sg.beginPath(); sg.rect(mx-R-2,my-R-2,2*R+4,2*R+4); sg.arc(mx+R*.5,my-R*.18,R*.9,0,TAU,true);
                sg.fillStyle='#f3ead2'; sg.fill('evenodd'); sg.restore();
                skyL=sc;
                let [pc,pg]=mkLayer();                                                      // le fond nu de l'écran titre
                const pgr=pg.createRadialGradient(W/2,H*.36,0,W/2,H*.36,Math.max(W,H)*.75);
                pgr.addColorStop(0,'#101a42'); pgr.addColorStop(.5,'#0a1030'); pgr.addColorStop(1,'#04061a');
                pg.fillStyle=pgr; pg.fillRect(0,0,W,H); plainL=pc;

                /* — couche de la ville : bâtiments, brume, rue, sol, lampadaire — */
                let [cc,cg]=mkLayer();
                LAYERS.forEach((L,li)=>{
                    cg.fillStyle=L.col;
                    for(const b of buildings) if(b.layer===li){
                        cg.fillRect(b.x,b.top,b.w,streetY-b.top+2);
                        if(b.roof<.35){ cg.fillRect(b.x+b.w*.42,b.top-H*.012,b.w*.16,H*.012+1); }                 // local technique
                        else if(b.roof<.5){ cg.fillRect(b.x+b.w*.5-1,b.top-H*.03,2,H*.03+1); }                    // antenne
                    }
                    const f=cg.createLinearGradient(0,streetY-H*.15,0,streetY);
                    f.addColorStop(0,'rgba(70,90,170,0)'); f.addColorStop(1,'rgba(70,90,170,'+L.fog+')');
                    cg.fillStyle=f; cg.fillRect(0,streetY-H*.15,W,H*.15);
                });
                drawMuseum(cg);
                genWindows(rnd);
                cg.fillStyle='rgba(110,130,210,.055)';                                                          // les fenêtres existent toutes, à peine visibles
                for(const w of wins) cg.fillRect(w.x,w.y,w.w,w.h);

                const sy2=H*.775;
                const sgr=cg.createLinearGradient(0,streetY,0,sy2); sgr.addColorStop(0,'#1d2755'); sgr.addColorStop(1,'#151d44');
                cg.fillStyle=sgr; cg.fillRect(0,streetY,W,sy2-streetY);
                cg.fillStyle='rgba(140,160,230,.20)'; cg.fillRect(0,streetY,W,1.2);                              // le trottoir
                cg.fillStyle='rgba(200,210,255,.11)';                                                           // marquage de la chaussée
                for(let x=-10;x<W;x+=46) cg.fillRect(x,(streetY+sy2)/2-1,24,2);

                const ggr=cg.createLinearGradient(0,sy2,0,H); ggr.addColorStop(0,'#111838'); ggr.addColorStop(1,'#080c22');
                cg.fillStyle=ggr; cg.fillRect(0,sy2,W,H-sy2);
                for(let k=0;k<3;k++){                                                                           // brume en vagues, au premier plan
                    const y0=H*(.80+.055*k), amp=H*(.010+.004*k), fr=.011-.002*k, ph=rnd()*6;
                    cg.beginPath(); cg.moveTo(0,H);
                    for(let x=0;x<=W+6;x+=6) cg.lineTo(x,y0+amp*Math.sin(x*fr+ph));
                    cg.lineTo(W,H); cg.closePath();
                    cg.fillStyle='rgba('+(60+k*10)+','+(80+k*10)+',160,'+(.11-.02*k)+')'; cg.fill();
                }
                for(const lx of [W*.333]){                                                                      // un seul lampadaire, au tiers gauche
                    const by=streetY+H*.012, ty=by-H*.14;
                    cg.strokeStyle='#080c22'; cg.lineWidth=3; cg.beginPath(); cg.moveTo(lx,by); cg.lineTo(lx,ty); cg.stroke();
                    const lg=cg.createRadialGradient(lx,ty,0,lx,ty,H*.05);
                    lg.addColorStop(0,'rgba(250,214,140,.42)'); lg.addColorStop(1,'rgba(250,214,140,0)');
                    cg.fillStyle=lg; cg.fillRect(lx-H*.05,ty-H*.05,H*.1,H*.1);
                    cg.fillStyle='#f6d58c'; cg.beginPath(); cg.arc(lx,ty,3.2,0,TAU); cg.fill();
                    cg.fillStyle='rgba(250,214,140,.06)'; cg.beginPath(); cg.ellipse(lx,streetY+H*.045,W*.13,H*.017,0,0,TAU); cg.fill();
                }
                cityL=cc;

                /* — nuages, poussière en stase, masses de la nébuleuse — */
                clouds=[ {y:.135,x:W*.18,s:1.0,sp:2.2,a:.30}, {y:.265,x:W*.74,s:.82,sp:-1.5,a:.26}, {y:.345,x:W*.40,s:.66,sp:1.0,a:.22} ];
                if(!gathered) seedDust(rnd);
                blobs=Array.from({length:7},()=>({
                    dx:(rnd()-.5)*1.5, dy:(rnd()-.5)*.85, rs:.55+rnd()*.85, sp:.10+rnd()*.22, ph:rnd()*TAU, amp:.10+rnd()*.22, w:.55+rnd()*.5
                }));
            }

            function drawMuseum(g){
                const {x,w,stepsH,colH,entH,pedH,top}=MU, floor=streetY-stepsH;
                for(let i=0;i<3;i++){                                                       // les marches
                    const ww=w*(1.09-.03*i), y=streetY-stepsH*(i+1)/3;
                    g.fillStyle=i%2?'#27316a':'#2d3874'; g.fillRect(x+w/2-ww/2,y,ww,stepsH/3+.6);
                }
                g.fillStyle='#0e1538'; g.fillRect(x+w*.05,floor-colH,w*.90,colH);           // le mur en retrait
                const dw=w*.10, dh=colH*.64;                                                 // la porte, éclairée
                g.fillStyle='rgba(250,214,140,.10)'; g.fillRect(x+w/2-dw/2-5,floor-dh-5,dw+10,dh+5);
                g.fillStyle='rgba(250,222,150,.62)'; g.fillRect(x+w/2-dw/2,floor-dh,dw,dh);
                const cw=w*.046;                                                             // six colonnes
                for(let i=0;i<6;i++){
                    const xc=x+w*(.08+i*(.84/5));
                    g.fillStyle='#2f3b78'; g.fillRect(xc-cw/2,floor-colH,cw,colH);
                    g.fillStyle='#3a4788'; g.fillRect(xc-cw*.75,floor-colH,cw*1.5,2.6); g.fillRect(xc-cw*.75,floor-2.6,cw*1.5,2.6);
                    g.fillStyle='rgba(8,12,34,.35)'; g.fillRect(xc+cw*.12,floor-colH+2.6,cw*.38,colH-5.2);
                }
                g.fillStyle='#2a3570'; g.fillRect(x,floor-colH-entH,w,entH);               // l'entablement
                g.fillStyle='rgba(8,12,34,.30)'; g.fillRect(x,floor-colH-entH*.35,w,entH*.35);
                g.fillStyle='#252f66';                                                       // le fronton
                g.beginPath(); g.moveTo(x-w*.012,top+pedH); g.lineTo(x+w/2,top); g.lineTo(x+w*1.012,top+pedH); g.closePath(); g.fill();
                g.fillStyle='#19214f';
                g.beginPath(); g.moveTo(x+w*.07,top+pedH-2); g.lineTo(x+w/2,top+pedH*.22); g.lineTo(x+w*.93,top+pedH-2); g.closePath(); g.fill();
                g.fillStyle='rgba(250,222,150,.42)'; g.beginPath(); g.arc(x+w/2,top+pedH*.66,pedH*.13,0,TAU); g.fill();
            }

            /* ── Fenêtres : toutes existent ; quelques-unes seulement s'allument, d'autres s'éteignent pour laisser la place ── */
            function genWindows(rnd){
                wins=[]; cyc=[];
                const ww=Math.max(3,W*.0125), hh=ww*1.3, px=ww*2.3, py=hh*2.3;
                for(const b of buildings){
                    if(b.museum) continue;
                    const cols=Math.floor((b.w-ww*1.2)/px), rows=Math.floor((streetY-b.top-hh*3)/py);
                    if(cols<1||rows<1) continue;
                    const ox=b.x+(b.w-(cols-1)*px-ww)/2;
                    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
                        const x=ox+c*px, y=b.top+hh*1.6+r*py;
                        if(x<0||x+ww>W) continue;
                        let hidden=false;
                        for(const o of buildings){ if(o.layer>b.layer && x+ww>o.x && x<o.x+o.w && y+hh>o.top){ hidden=true; break; } }
                        if(hidden) continue;
                        wins.push({x,y,w:ww,h:hh,layer:b.layer,kind:'off',a:0,on:false,until:0,rest:0,at:0});
                    }
                }
                const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
                const front=shuffle(wins.filter(w=>w.layer>=1));
                front.slice(0,6).forEach(w=>{ w.kind='on'; w.at=.4+rnd()*2.2; });                              // allumées pour de bon
                const rest=shuffle(wins.filter(w=>w.kind==='off')).slice(0,36);
                rest.forEach(w=>{ w.kind='cycle'; });                                                           // s'allument puis s'éteignent
                cyc=rest;
                nextWin=1.2;
            }
            const MAXLIT=7;
            function stepWindows(){
                const ct=elapsed-.8;
                if(ct<0) return;
                for(const w of wins){
                    if(w.kind==='on' && !w.on && ct>=w.at) w.on=true;
                    if(w.kind==='cycle' && w.on && ct>=w.until){ w.on=false; w.rest=ct+4+Math.random()*6; }
                }
                const lit=cyc.filter(w=>w.on).length;
                if(ct>=nextWin && lit<MAXLIT){
                    const pool=cyc.filter(w=>!w.on&&w.rest<=ct);
                    if(pool.length){ const w=pool[Math.floor(Math.random()*pool.length)]; w.on=true; w.until=ct+5+Math.random()*8; }
                    nextWin=ct+.9+Math.random()*2.4;
                }
            }
            function drawWindows(){
                const k=1-Math.exp(-dt*3.2);
                for(const w of wins){
                    if(w.kind==='off') continue;
                    w.a+=((w.on?1:0)-w.a)*k;
                    if(w.a<.01) continue;
                    ctx.fillStyle='rgba(248,224,150,'+(w.a*.16).toFixed(3)+')'; ctx.fillRect(w.x-2,w.y-2,w.w+4,w.h+4);
                    ctx.fillStyle='rgba(250,228,156,'+(w.a*.95).toFixed(3)+')'; ctx.fillRect(w.x,w.y,w.w,w.h);
                }
            }

            /* ── Poussière mémorielle : sprites de halo, grains en stase, traînées ── */
            let SPR=null;
            function makeSprites(){
                const mk=c=>{ const s=document.createElement('canvas'); s.width=s.height=64; const g=s.getContext('2d');
                    const gr=g.createRadialGradient(32,32,0,32,32,32);
                    gr.addColorStop(0,'rgba('+c+',.60)'); gr.addColorStop(.35,'rgba('+c+',.24)'); gr.addColorStop(1,'rgba('+c+',0)');
                    g.fillStyle=gr; g.fillRect(0,0,64,64); return s; };
                SPR={v:mk('150,108,250'),h:mk('204,194,255')};
            }
            function seedDust(rnd){
                ambient=[];
                const pockets=[ [.14,.70,.14,.050,20],[.40,.74,.16,.045,22],[.70,.70,.15,.050,20],[.88,.80,.10,.050,12],
                                                [.28,.58,.10,.060,15],[.62,.52,.10,.070,15],[.50,.64,.12,.040,12],[.08,.57,.07,.050,8],[.85,.58,.08,.060,9] ];
                for(const [cx,cy,rx,ry,n] of pockets){
                    for(let i=0;i<n;i++){
                        let x=0,y=0,ok=false;
                        for(let tries=0;tries<14&&!ok;tries++){
                            x=W*cx+(rnd()+rnd()-1)*rx*W; y=H*cy+(rnd()+rnd()-1)*ry*H;
                            ok = x>4 && x<W-4 && y>topAt(x)+8;                         // sous la ligne des toits
                        }
                        if(!ok) continue;
                        ambient.push(grain(x,y,rnd,false));
                    }
                }
            }
            function grain(x,y,rnd,fresh){
                return { x0:x, y0:y, fresh,
                    ax:(fresh?.8:1.5)+rnd()*(fresh?1.6:3), ay:(fresh?.8:1.5)+rnd()*(fresh?1.6:3),
                    wx:.12+rnd()*.28, wy:.10+rnd()*.26, px:rnd()*TAU, py:rnd()*TAU,
                    r:(fresh?1.2:.85)+rnd()*(fresh?1.3:1.1), a:(fresh?.62:.36)+rnd()*.32, hi:rnd()<(fresh?.32:.2),
                    ph:rnd()*TAU, sp:.2+rnd()*.5, born:t };
            }
            const gpos=g=>({ x:g.x0+g.ax*Math.sin(g.wx*t+g.px)+g.ax*.4*Math.sin(g.wx*2.3*t+g.py),
                                              y:g.y0+g.ay*Math.sin(g.wy*t+g.py)+g.ay*.4*Math.sin(g.wy*1.9*t+g.px) });
            function drawGrain(g,mul){
                const q=gpos(g), x=q.x, y=q.y;
                const a=g.a*(.6+.4*Math.sin(t*g.sp+g.ph))*mul;
                const col=g.hi?'221,214,254':'167,139,250';
                const R=g.r*(g.fresh?6.2:4.2);                                       // le halo violacé autour du grain
                ctx.globalAlpha=Math.min(1,a*(g.fresh?1.0:.75));
                ctx.drawImage(g.hi?SPR.h:SPR.v,x-R,y-R,2*R,2*R);
                ctx.globalAlpha=1;
                ctx.fillStyle='rgba('+col+','+Math.min(1,a).toFixed(3)+')'; ctx.beginPath(); ctx.arc(x,y,g.r,0,TAU); ctx.fill();
            }

            /* ── Accrétion : toute la poussière en l'air devient mobile et rejoint le musée ── */
            function gather(){
                if(gathered) return;
                gathered=true;
                for(const g of ambient.concat(trail)){
                    const q=gpos(g);
                    motes.push({ x:q.x, y:q.y, vx:0, vy:0, r:g.r*1.15, a:Math.min(.85,g.a*1.3), hi:g.hi, ph:g.ph, sp:g.sp+.3, life:1 });
                }
                ambient=[]; trail=[];
            }
            function dock(){
                docked.push({ ang:Math.random()*TAU, rad:Math.random(), sp:.15+Math.random()*.5, r:.7+Math.random()*1.1, hi:Math.random()<.4 });
                if(docked.length>200) docked.shift();
                deposit++;
            }
            const nebRadius=()=>Math.min(W,H)*(.045+Math.min(deposit,100)*.0010)*(.55+.45*nebForm)*(1+.4*nebE);
            function stepMotes(){
                const kk=dt*60;
                for(let i=motes.length-1;i>=0;i--){
                    const m=motes[i];
                    m.life+=dt;
                    const dx=NEB.x-m.x, dy=NEB.y-m.y, d=Math.hypot(dx,dy)||1;
                    m.vx+=(dx/d)*.020*kk; m.vy+=(dy/d)*.020*kk;
                    m.vx+=(-dy/d)*.004*kk; m.vy+=(dx/d)*.004*kk;
                    const f=Math.pow(.975,kk); m.vx*=f; m.vy*=f;
                    if(d<nebRadius()*.8){ motes.splice(i,1); dock(); continue; }
                    m.x+=m.vx*kk; m.y+=m.vy*kk;
                    const tw=.6+.4*Math.sin(t*m.sp+m.ph), a=Math.min(1,m.a*tw*Math.min(1,m.life*1.6)), R=m.r*4;
                    ctx.globalAlpha=a*.7; ctx.drawImage(m.hi?SPR.h:SPR.v,m.x-R,m.y-R,2*R,2*R); ctx.globalAlpha=1;
                    ctx.fillStyle='rgba('+(m.hi?'221,214,254':'167,139,250')+','+a.toFixed(3)+')';
                    ctx.beginPath(); ctx.arc(m.x,m.y,m.r,0,TAU); ctx.fill();
                }
            }
            function drawNebula(){
                if(deposit<1 && nebForm<.01) return;
                const r=nebRadius(), x=NEB.x, y=NEB.y;
                const k=Math.min(1,deposit/45)*nebForm;
                if(k>.003){
                    ctx.save();
                    ctx.globalCompositeOperation='lighter';                       // les masses se mêlent à la nuit
                    const veil=ctx.createRadialGradient(x,y,0,x,y,r*4.2);
                    veil.addColorStop(0,'rgba(104,52,190,'+(.15*k).toFixed(3)+')');
                    veil.addColorStop(.55,'rgba(94,40,170,'+(.055*k).toFixed(3)+')');
                    veil.addColorStop(1,'rgba(80,30,150,0)');
                    ctx.fillStyle=veil; ctx.fillRect(x-r*4.4,y-r*4.4,r*8.8,r*8.8);
                    for(const b of blobs){
                        const br=r*b.rs*(1+b.amp*Math.sin(t*b.sp*2.1+b.ph));
                        const bx=x+b.dx*r*(1+.10*Math.sin(t*b.sp+b.ph));
                        const by=y+b.dy*r*(1+.14*Math.cos(t*b.sp*1.3+b.ph));
                        const g=ctx.createRadialGradient(bx,by,0,bx,by,br*2.4);
                        g.addColorStop(0,'rgba(150,84,240,'+(.16*k*b.w).toFixed(3)+')');
                        g.addColorStop(.35,'rgba(126,60,216,'+(.095*k*b.w).toFixed(3)+')');
                        g.addColorStop(.7,'rgba(100,42,180,'+(.036*k*b.w).toFixed(3)+')');
                        g.addColorStop(1,'rgba(90,35,165,0)');
                        ctx.fillStyle=g; ctx.fillRect(bx-br*2.5,by-br*2.5,br*5,br*5);
                    }
                    ctx.restore();
                }
                for(const d of docked){                                         // les grains qui tournent autour du point d'accrétion
                    const ang=d.ang+t*d.sp*.35;
                    const px=x+Math.cos(ang)*r*d.rad*1.5, py=y+Math.sin(ang*1.25)*r*d.rad*.95;
                    const a=(d.hi?.8:.5)*(.6+.4*Math.sin(t*d.sp+d.ang));
                    ctx.fillStyle=(d.hi?'rgba(238,230,255,':'rgba(176,144,255,')+a.toFixed(3)+')';
                    ctx.beginPath(); ctx.arc(px,py,d.r,0,TAU); ctx.fill();
                }
            }

            /* ── Nuages : très lents ── */
            function drawClouds(){
                for(const c of clouds){
                    const cw=W*.52*c.s;
                    if(!reduce){ c.x+=c.sp*dt; if(c.x>W+cw*.6) c.x=-cw*.6; if(c.x<-cw*.6) c.x=W+cw*.6; }
                    const y=c.y*H;
                    ctx.save(); ctx.beginPath(); ctx.rect(c.x-cw,y-cw,2*cw,cw); ctx.clip();
                    ctx.fillStyle='rgba(116,128,176,'+c.a+')';
                    for(const [dx,dy,r] of LOBES){ ctx.beginPath(); ctx.arc(c.x+dx*cw,y+dy*cw,r*cw,0,TAU); ctx.fill(); }
                    ctx.restore();
                }
            }

            /* ── Silhouettes ── */
            function mkWalker(x,dir,v,front,sc){
                return { x, dir, v, lane:front?laneF:laneB, sc:sc||(front?1.06:.90), gph:Math.random()*TAU, amp:1, alpha:1,
                                  headX:0, headY:0, headR:6, next:0, emit:emitting, dead:false, leaving:false,
                                  gold:false, chosen:false, target:null, fading:false };
            }
            /* ── Le flux de passants : il y en a toujours au moins une dans le champ, tant que le joueur n'a pas lancé l'accrétion ── */
            const CAST=[
                { side:'L', m:[{sc:1.06,front:true, v:SPEED_A}] },                                                   // 1re entrée
                { side:'R', m:[{sc:.90, front:false,v:SPEED_B}] },                                                   // 2e entrée : la seule qui croise la première ; ensuite tout le monde va dans le même sens
                { side:'L', m:[{sc:1.02,front:true, v:25,off:0},{sc:.60,front:false,v:25,off:.36}] },                // 3e : un parent et son enfant
                { side:'L', m:[{sc:.84, front:true, v:24}] },
                { side:'L', m:[{sc:1.10,front:false,v:26}] },
                { side:'L', m:[{sc:.94, front:true, v:24,off:0},{sc:.56,front:false,v:24,off:.34}] }                 // un autre parent et son enfant
            ];
            const castAt=i=>CAST[i<CAST.length?i:2+((i-2)%(CAST.length-2))];
            function spawnEntry(i,side){
                const e=castAt(i), sd=side||e.side, dir=sd==='L'?1:-1, x0=sd==='L'?-FIG*.5:W+FIG*.5;
                for(const m of e.m) walkers.push(mkWalker(x0-dir*(m.off||0)*FIG,dir,m.v,m.front,m.sc));
            }
            function stepPopulation(){
                if(!popOn || t-lastSpawnT<1.5) return;
                const rem=w=>(w.dir>0?W+FIG-w.x:w.x+FIG)/Math.max(8,w.v);                // secondes avant la sortie
                const healthy=walkers.filter(w=>!w.chosen&&!w.leaving&&!w.dead&&rem(w)>7).length;
                if(healthy>=2) return;                                                   // deux silhouettes qui ont encore de la route : rien à faire
                const free=sd=>{ const x0=sd==='L'?-FIG*.5:W+FIG*.5, gd=sd==='L'?1:-1; return !walkers.some(w=>w.dir===gd&&Math.abs(w.x-x0)<FIG*1.3); };   // seules les silhouettes qui vont dans le même sens gênent l'entrée
                const side=castAt(nSpawned).side;
                if(!free(side)) return;                                                  // l'entrée est occupée : on attend qu'elle se libère
                // Une nouvelle entrée n'arrive pas pendant qu'une silhouette qui va dans l'autre sens est encore au milieu du cadre :
                // on attend qu'elle soit presque sortie.
                const goes=side==='L'?1:-1;
                if(walkers.some(w=>!w.chosen&&!w.dead&&w.dir===-goes&&(side==='L'?w.x>FIG*.6:w.x<W-FIG*.6))) return;
                spawnEntry(nSpawned++,side); lastSpawnT=t;
            }
            const passantTarget=()=>W-NEB.x;                                    // symétrique de la nébuleuse par rapport au centre
            function spawnPassant(x){
                const w=mkWalker(x===undefined?-FIG*.3:x,1,SPEED_PASSANT,true);       // il entre par la gauche
                w.gold=true; w.chosen=true; w.emit=false; w.target=passantTarget();
                walkers.push(w); return w;
            }
            function drawWalker(w){
                const h=FIG*w.sc, x=w.x;
                const gait=Math.sin(w.gph)*w.amp, bob=Math.abs(Math.cos(w.gph))*h*.035*w.amp;
                const y=w.lane-bob, R=h*.13;
                w.headX=x; w.headY=y-h*.90; w.headR=R;
                if(w.alpha<=.01) return;
                ctx.save();
                ctx.globalAlpha=introA*w.alpha;
                ctx.lineCap='round'; ctx.lineJoin='round'; ctx.lineWidth=Math.max(1.6,h*.06);
                if(!(w.chosen && ring)){                                          // la tête du passant devient l'anneau du titre
                    if(w.gold){
                        ctx.save(); ctx.strokeStyle='rgba(224,174,40,.95)'; ctx.shadowColor='rgba(214,163,23,.55)'; ctx.shadowBlur=10;
                        ctx.beginPath(); ctx.arc(x,w.headY,R,0,TAU); ctx.stroke(); ctx.restore();
                    } else {
                        ctx.strokeStyle='rgba(236,228,212,.9)'; ctx.beginPath(); ctx.arc(x,w.headY,R,0,TAU); ctx.stroke();
                    }
                }
                ctx.strokeStyle='rgba(236,228,212,.9)';
                ctx.beginPath(); ctx.moveTo(x,y-h*.77); ctx.lineTo(x-w.dir*h*.04,y-h*.38); ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(x-w.dir*h*.04,y-h*.38); ctx.lineTo(x+gait*h*.16,y);
                ctx.moveTo(x-w.dir*h*.04,y-h*.38); ctx.lineTo(x-gait*h*.16,y);
                ctx.stroke();
                ctx.beginPath(); ctx.moveTo(x,y-h*.68); ctx.lineTo(x-gait*h*.13,y-h*.40); ctx.stroke();
                ctx.restore();
            }
            function stepWalkers(){
                walkers.sort((p,q)=>p.lane-q.lane);                                   // le fond d'abord
                for(const w of walkers){
                    if(w.target!==null){
                        const d=w.target-w.x;
                        if(Math.abs(d)<1.5){
                            w.x=w.target; w.target=null; w.v=0;
                            w.dir=Math.sign(NEB.x-w.x)||1;                                 // il fait face à la nébuleuse
                            if(w.chosen && !cardAt) cardAt=t+.7;                           // et sort sa carte de sa poche
                        } else { w.dir=Math.sign(d); w.v=Math.min(SPEED_PASSANT,Math.abs(d)*1.2+10); }
                    }
                    else if(w.leaving) w.v+=(SPEED_EXIT-w.v)*(1-Math.exp(-dt*1.4));
                    w.x+=w.dir*w.v*dt;
                    w.amp+=((w.v>2?1:0)-w.amp)*(1-Math.exp(-dt*6));
                    if(w.v>2) w.gph+=dt*2.3*Math.max(.6,Math.min(3.4,w.v/14))/w.sc;      // les petits pas des plus petits
                    if(w.fading) w.alpha=Math.max(0,w.alpha-dt*1.1);
                    if(w.emit){
                        // Dans le mouvement qu'elle fait : un grain de poussière quitte la tête. Il reste dans l'air, ou,
                        // une fois l'accrétion commencée, il file vers le musée : on voit encore les traînées pendant que les silhouettes s'en vont.
                        w.next-=dt;
                        if(w.next<=0 && w.x>-6 && w.x<W+6){
                            w.next=TRAIL_EVERY+Math.random()*.05;
                            const g=grain(w.headX+(Math.random()-.5)*w.headR*.9, w.headY-w.headR*.1+(Math.random()-.5)*w.headR*.9, Math.random, true);
                            if(gathered) motes.push({ x:g.x0, y:g.y0, vx:0, vy:0, r:g.r*1.15, a:Math.min(.85,g.a*1.3), hi:g.hi, ph:g.ph, sp:g.sp+.3, life:0 });
                            else { trail.push(g); if(trail.length>TRAIL_CAP) trail.shift(); }
                        }
                    }
                    if((w.dir>0&&w.x>W+FIG)||(w.dir<0&&w.x<-FIG)) w.dead=true;
                    if(w.fading && w.alpha<=0) w.dead=true;
                }
                walkers=walkers.filter(w=>!w.dead);
            }

            /* ── La carte du passant : le vrai cadre de l'application (Cadre_carte.png), réduit, avec un intérieur vide et sombre ── */
            const FRAME_B64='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';
            let cardSprite=null;
            const frameImg=new Image();
            frameImg.onload=()=>{
                const SW=232, SH=300, c=document.createElement('canvas'); c.width=SW; c.height=SH;
                const g=c.getContext('2d');
                const x0=29, y0=28, w0=SW-2*x0, h0=SH-2*y0;                      // la fenêtre du cadre, légèrement rentrée sous les bords
                const gr=g.createLinearGradient(0,y0,0,y0+h0);                    // la matière sombre des plaques du cadre
                gr.addColorStop(0,'#2b2147'); gr.addColorStop(.5,'#1a1430'); gr.addColorStop(1,'#120e22');
                g.fillStyle=gr; g.fillRect(x0,y0,w0,h0);
                const gl=g.createRadialGradient(SW/2,SH*.52,0,SW/2,SH*.52,w0*.75);
                gl.addColorStop(0,'rgba(167,139,250,.34)'); gl.addColorStop(1,'rgba(167,139,250,0)');
                g.fillStyle=gl; g.fillRect(x0,y0,w0,h0);                          // une lueur diffuse au centre : la carte attend d'être remplie
                const R=mulberry(7);
                for(let i=0;i<14;i++){                                            // quelques étoiles
                    g.fillStyle='rgba(226,218,255,'+(.35+R()*.5).toFixed(2)+')';
                    g.beginPath(); g.arc(x0+6+R()*(w0-12),y0+6+R()*(h0-12),.9+R()*1.2,0,TAU); g.fill();
                }
                g.drawImage(frameImg,0,0,SW,SH);                                  // le cadre par-dessus
                const c2=document.createElement('canvas'); c2.width=116; c2.height=150;   // réduction en deux temps : moins de grain à petite taille
                const g2=c2.getContext('2d'); g2.imageSmoothingEnabled=true; g2.imageSmoothingQuality='high';
                g2.drawImage(c,0,0,116,150);
                cardSprite=c2;
            };
            frameImg.src='data:image/png;base64,'+FRAME_B64;
            function drawCard(){
                if(!cardAt||!cardSprite) return;
                const w=walkers.find(v=>v.chosen); if(!w) return;
                const k=smooth(0,.9,t-cardAt);
                if(k<=0) return;
                const h=FIG*w.sc, side=w.dir||1;
                const ch=h*.22, cw=ch*232/300;                                    // très petite : deux fois moins qu'avant
                const x=w.x+side*h*.06, y=(w.lane-h*.57)+(1-k)*h*.20;           // devant le sternum et le ventre, et plus sur le côté
                ctx.save();
                ctx.globalAlpha=k*w.alpha*introA;
                ctx.translate(x,y); ctx.rotate(side*(.14-.12*k));
                ctx.shadowColor='rgba(190,170,255,.6)'; ctx.shadowBlur=4;
                ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high';
                ctx.drawImage(cardSprite,-cw/2,-ch/2,cw,ch);
                ctx.restore();
            }

            /* ── L'anneau : la tête du passant devient le « o » du titre ── */
            function launchRing(){
                const w=walkers.find(v=>v.chosen); if(!w) return;
                const rect=gapEl.getBoundingClientRect(), box=cv.getBoundingClientRect();
                const cs=getComputedStyle(oEl);
                let rx=rect.width*.42, ry=rx, cx=rect.left-box.left+rect.width/2, cy=rect.top-box.top+rect.height*.55, lw=rx*.26;
                try{                                                               // on mesure le « o » réel de la police
                    ctx.save();
                    ctx.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
                    const m=ctx.measureText('o');
                    const fAsc=m.fontBoundingBoxAscent, fDesc=m.fontBoundingBoxDescent;
                    const iAsc=m.actualBoundingBoxAscent, iDesc=m.actualBoundingBoxDescent;
                    const iL=m.actualBoundingBoxLeft, iR=m.actualBoundingBoxRight;
                    if(iAsc && fAsc){
                        const baseline=rect.top-box.top+(rect.height-(fAsc+fDesc))/2+fAsc;
                        ry=(iAsc+iDesc)/2; cy=baseline-(iAsc-iDesc)/2;
                        rx=(iL+iR)/2 || rect.width*.42;
                        cx=rect.left-box.left+(iR-iL)/2+(rect.width-(iL+iR))/2;
                        lw=Math.max(2,ry*.24);
                    }
                    ctx.restore();
                }catch(e){}
                ring={ fx:w.headX, fy:w.headY, fr:w.headR, tx:cx, ty:cy, trx:rx, tr_y:ry, tlw:lw,
                              k:0, dur:reduce?.4:1.9, x:w.headX, y:w.headY, rx:w.headR, ry:w.headR, lw:Math.max(1.4,w.headR*.3),
                              a:.8, glow:0, col:'224,174,40', relay:false };
                w.fading=true;
                titleOn=true;
                after(reduce?.2:1.15,()=>brandEl.classList.add('on'));
                after(reduce?.4:2.7,()=>startEl.classList.add('on'));
            }
            function stepRing(){
                if(!ring) return;
                if(!ring.relay){
                    ring.k=Math.min(1,ring.k+dt/ring.dur);
                    const e=ring.k*ring.k*(3-2*ring.k), c0=[224,174,40], c1=[214,163,23];
                    ring.x=ring.fx+(ring.tx-ring.fx)*e;
                    ring.y=ring.fy+(ring.ty-ring.fy)*e-Math.sin(e*Math.PI)*H*.06;
                    ring.rx=ring.fr+(ring.trx-ring.fr)*e; ring.ry=ring.fr+(ring.tr_y-ring.fr)*e;
                    ring.lw=Math.max(1.4,ring.fr*.30+(ring.tlw-ring.fr*.30)*e);
                    ring.a=.8+.2*e; ring.glow=smooth(.25,.75,ring.k);
                    ring.col=c0.map((v,i)=>Math.round(v+(c1[i]-v)*smooth(.2,.8,ring.k))).join(',');
                    if(ring.k>=1){ ring.relay=true; oEl.classList.add('on'); }          // le vrai « o » prend la place de l'anneau
                } else {
                    ring.a-=dt*3.5; ring.glow=Math.max(0,ring.glow-dt*3);
                    if(ring.a<=0) ring=null;
                }
            }
            function drawRing(){
                if(!ring) return;
                ctx.save();
                ctx.lineWidth=ring.lw; ctx.strokeStyle='rgba('+ring.col+','+Math.max(0,ring.a).toFixed(3)+')';
                if(ring.glow>0){ ctx.shadowColor='rgba(214,163,23,'+(ring.glow*.7).toFixed(3)+')'; ctx.shadowBlur=24*ring.glow; }
                ctx.beginPath(); ctx.ellipse(ring.x,ring.y,Math.max(.5,ring.rx-ring.lw/2),Math.max(.5,ring.ry-ring.lw/2),0,0,TAU); ctx.stroke();
                ctx.restore();
            }

            /* ═══════════ Boucle ═══════════ */
            let rafId=0;
            function frame(now){
                if(!running) return;
                now=now||performance.now();
                dt=Math.min(.05,Math.max(.001,(now-(lastT||now-16))/1000)); lastT=now; t+=dt;
                elapsed=(performance.now()-startedAt)/1000;
                introA=smooth(0,reduce?.3:D.fade,elapsed);

                // L'ouverture : un temps après l'autre (plans 1 à 6)
                if(!ev.a && elapsed>=D.enterA){ ev.a=true; spawnEntry(0); }
                if(!ev.t && elapsed>=D.text){ ev.t=true; spawnEntry(1); nSpawned=2; popOn=true; lastSpawnT=t; showLine(PHRASES[0]); }
                if(!ev.s && elapsed>=D.suite){ ev.s=true; showSuite(); }

                // Les événements planifiés du scénario
                const due=sched.filter(s=>s.at<=t); sched=sched.filter(s=>s.at>t); due.forEach(s=>s.fn());

                nebForm+=(nebTarget-nebForm)*(1-Math.exp(-dt*.9));
                if(dissolveOn) dissolve=Math.min(1,dissolve+dt/2.2);
                if(nebMoveOn){
                    nebMove=Math.min(1,nebMove+dt/2.6); nebE=nebMove*nebMove*(3-2*nebMove);
                    NEB.x=NEB0.x+(W/2-NEB0.x)*nebE; NEB.y=NEB0.y+(H*.31-NEB0.y)*nebE;
                }
                stepWindows();

                ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H);
                ctx.globalAlpha=introA;
                if(dissolve>.001) ctx.drawImage(plainL,0,0,W,H);
                ctx.globalAlpha=introA*(1-dissolve);
                if(dissolve<.999){ ctx.drawImage(skyL,0,0,W,H); drawClouds(); ctx.drawImage(cityL,0,0,W,H); drawWindows(); }
                ctx.globalAlpha=1;
                drawNebula();
                for(const g of ambient) drawGrain(g,introA);
                for(const g of trail) drawGrain(g,Math.min(1,(t-g.born)/.8));
                stepMotes();
                stepPopulation();
                stepWalkers();
                for(const w of walkers) drawWalker(w);
                drawCard();
                stepRing(); drawRing();
                rafId=requestAnimationFrame(frame);
            }

            /* ═══════════ Phrases et « Suite » ═══════════ */
            function showSuite(){ nextEl.classList.add('on'); canAdvance=true; busy=false; }
            function hideSuite(){ nextEl.classList.remove('on'); canAdvance=false; }
            function showLine(txt,done){
                const el=document.createElement('span'); el.className='i2-line'; el.textContent=T(txt);
                textEl.appendChild(el);
                after(.2,()=>el.classList.add('on'));
                after(1.3,()=>done&&done());
            }
            function clearText(ms){
                const olds=[...textEl.children];
                olds.forEach(el=>{ el.style.transitionDuration=(reduce?.3:ms/1000)+'s'; el.classList.remove('on'); el.classList.add('out'); });
                after((reduce?.3:ms/1000),()=>olds.forEach(el=>el.remove()));
            }

            /* ═══════════ Le scénario, un temps par tap ═══════════ */
            const ENTER={
                // plans 7 à 11, fusionnés : la première phrase s'efface lentement, la poussière quitte la tête des silhouettes,
                // puis la deuxième phrase vient d'elle-même, sans nouveau tap ; « Suite » n'apparaît qu'ensuite
                trail(){
                    clearText(OUT_MS);
                    emitting=true; for(const w of walkers) if(!w.chosen){ w.emit=true; w.next=0; }
                    after(T_PHRASE_B,()=>showLine(PHRASES[1],()=>after(.5,showSuite)));
                },
                // plans 12 à 15, fusionnés : la phrase et « Suite » disparaissent ensemble, toute la poussière se rassemble en un point, abstraite ;
                // puis la troisième phrase vient d'elle-même, les silhouettes sortent du cadre et ne reviennent pas ; « Suite » n'apparaît qu'ensuite
                accretion(){
                    clearText(OUT_NORMAL);
                    emitting=false; popOn=false;
                    gather(); nebTarget=.30;
                    for(const w of walkers) if(!w.chosen) w.leaving=true;          // elles s'en vont dès maintenant, de plus en plus vite : elles sortent pendant la lecture
                    after(T_PHRASE_C,()=>{
                        let textDone=false; const t0=t;
                        nebTarget=.45;
                        showLine(PHRASES[2],()=>{ textDone=true; });
                        (function poll(){
                            if((textDone && !walkers.some(w=>!w.chosen)) || t-t0>10) after(.7,showSuite);
                            else after(.2,poll);
                        })();
                    });
                },
                // plans 16 et 17, fusionnés : l'accrétion devient nébuleuse ; un passant à la tête jaune entre par la gauche, s'arrête en symétrie
                // et sort sa carte ; « Hé toi, tu la vois aussi ? » se lance alors toute seule ; « Suite » n'apparaît qu'ensuite
                nebula(){
                    clearText(OUT_NORMAL);
                    nebTarget=1;
                    after(.6,()=>spawnPassant());
                    (function poll(){
                        if(cardAt && t-cardAt>.2){
                            after(.2,()=>says[0].classList.add('on'));
                            after(1.2,()=>says[1].classList.add('on'));
                            after(2.1,showSuite);
                        } else after(.15,poll);
                    })();
                },
                // plan 18 : la fin, jusqu'à l'écran titre
                title(){
                    says.forEach(el=>el.classList.remove('on'));
                    after(.2,()=>{ dissolveOn=true; nebMoveOn=true; });              // la ville, les nuages et tout le reste s'effacent ; la nébuleuse glisse sous le titre
                    after(.9,launchRing);                                            // la tête du passant devient le « o », son corps s'efface en fondu
                }
            };
            function advance(){
                if(!canAdvance||busy||beat>=BEATS.length-1) return;
                busy=true; hideSuite();
                beat++;
                ENTER[BEATS[beat]]();
            }

            /* ═══════════ API : Intro2.start() / Intro2.stop() ═══════════
                  Remplace le démarrage de l'artefact (sélecteur de plans retiré).
                  « Commencer » et « passer » appellent finishIntroBD() / skipIntroBD(),
                  qui font le fondu de l'overlay puis Intro2.stop().                     */
            let overlay=null, running=false, onTap=null, onNext=null, onKey=null, onResize=null, rz=0;
            function start(){
                overlay=$('intro2Overlay');
                textEl=$('intro2Text'); nextEl=$('intro2Next'); startEl=$('intro2Start'); brandEl=$('intro2Brand');
                gapEl=$('intro2BrandGap'); oEl=$('intro2BrandO'); says=[$('intro2Say1'),$('intro2Say2')];
                cv=$('intro2Canvas'); ctx=cv.getContext('2d');
                reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
                if(!SPR) makeSprites();

                stop(true);                                                       // remise à zéro propre
                overlay.classList.remove('hidden');
                overlay.style.opacity=''; overlay.style.transition='';
                sched=[]; textEl.innerHTML=''; nextEl.classList.remove('on'); startEl.classList.remove('on');
                brandEl.classList.remove('on'); oEl.classList.remove('on'); says.forEach(el=>el.classList.remove('on'));
                canAdvance=false; busy=false; emitting=false; ev={}; walkers=[]; trail=[]; motes=[]; docked=[]; deposit=0;
                popOn=false; nSpawned=0; lastSpawnT=0;
                nebForm=0; nebTarget=0; gathered=false; cardAt=0; ring=null; titleOn=false; titleA=0; beat=0; t=0;
                dissolve=0; dissolveOn=false; nebMove=0; nebMoveOn=false; nebE=0;
                resize();
                startedAt=performance.now(); lastT=0;

                onTap=e=>{ if(e.target.closest('#intro2Start,#intro2Skip')) return; advance(); };
                onNext=e=>{ e.stopPropagation(); advance(); };
                onKey=e=>{ if(e.key===' '||e.key==='Enter'||e.key==='ArrowRight'){ e.preventDefault(); advance(); } };
                onResize=()=>{ clearTimeout(rz); rz=setTimeout(resize,150); };
                overlay.addEventListener('click',onTap);
                nextEl.addEventListener('click',onNext);
                addEventListener('keydown',onKey);
                addEventListener('resize',onResize);
                running=true;
                rafId=requestAnimationFrame(frame);
            }
            function stop(silent){
                running=false;
                if(rafId){ cancelAnimationFrame(rafId); rafId=0; }
                clearTimeout(rz); sched=[];
                if(overlay){
                    if(onTap) overlay.removeEventListener('click',onTap);
                    if(!silent) overlay.classList.add('hidden');
                }
                if(nextEl && onNext) nextEl.removeEventListener('click',onNext);
                if(onKey) removeEventListener('keydown',onKey);
                if(onResize) removeEventListener('resize',onResize);
                onTap=onNext=onKey=onResize=null;
                walkers=[]; trail=[]; motes=[]; docked=[]; ambient=[]; ring=null;
            }

            return { start, stop };
        })();

