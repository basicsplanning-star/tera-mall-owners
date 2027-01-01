// محرك الحسابات: دوال نقية بلا واجهة
const num=v=>{const x=parseFloat(v);return isFinite(x)?x:0},r2=x=>Math.round(x*100)/100;
const p2=n=>String(n).padStart(2,'0');
const fd=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return fd(d)};
const addM=(s,n)=>{const d=pd(s),x=new Date(d.getFullYear(),d.getMonth()+n,1),L=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(d.getDate(),L));return fd(x)};
const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const okD=s=>{if(!/^\d{4}-\d\d-\d\d$/.test(s||''))return false;return fd(pd(s))===s};
const EV={'شهر':1,'3 شهور':3,'6 شهور':6,'سنة':12};
const leaseEnd=l=>okD(l.start)&&num(l.months)>0?addD(addM(l.start,num(l.months)),-1):'';
const rentAt=(l,i)=>i<num(l.free)?0:num(l.rent)*Math.pow(1+num(l.inc)/100,Math.floor(i/12));
function parseCustom(t){const ok=[],bad=[];for(const x of String(t||'').split('\n')){if(!x.trim())continue;const m=x.trim().match(/^(\d{4}-\d\d-\d\d)[\s,|\t]+([\d,.]+)$/);const a=m?num(m[2].replace(/,/g,'')):0;if(m&&okD(m[1])&&a>0)ok.push([m[1],a]);else bad.push(x.trim())}return{ok,bad}}
function leaseDues(l){
  const o=[];if(l.status==='مسودة'||!okD(l.start)||num(l.months)<=0)return o;
  const ev=EV[l.every]||1,N=Math.floor(num(l.months));
  const own=l.owner==='مالك الوحدة مباشرة';
  if(num(l.dep)&&!own)o.push(['تأمين',l.start,num(l.dep)]);
  const stop=l.status==='مفسوخ'&&okD(l.term)?l.term:null;
  for(let g=0;g<N;g+=ev){let R=0,C=0;const at=addM(l.start,g);
    for(let i=g;i<Math.min(g+ev,N);i++){if(stop&&addM(l.start,i)>=stop)break;if(!own)R+=rentAt(l,i);C+=num(l.cam)*Math.pow(1+num(l.camInc)/100,Math.floor(i/12))}
    if(R>0)o.push(['إيجار',at,r2(R)]);if(C>0)o.push(['خدمات',at,r2(C)]);
    if(R>0&&num(l.tax))o.push(['ضريبة',at,r2(R*num(l.tax)/100)])}
  return o}
const UND='بدون تاريخ',sa=u=>num(u.gross)||num(u.area);
function saleDues(s){
  const o=[];if(s.status!=='ساري')return o;const dt=okD(s.date)?s.date:'',op=num(s.op),opD=okD(s.opD)?s.opD:dt;
  if(!dt&&!opD&&!okD(s.first))return o;
  const at=dt||opD||s.first,net=num(s.price)-num(s.disc),cu=parseCustom(s.custom).ok,dl=num(s.dlvAmt);
  if(op)o.push(['أقساط',opD||at,op,'محصل قبل التشغيل',op]);
  if(cu.length)cu.forEach(([d,a],i)=>o.push(['أقساط',d,a,'قسط '+(i+1)+' من '+cu.length]));
  else{const dn=num(s.down),n=Math.floor(num(s.n)),ev=EV[s.every]||1;let left=r2(net-dn-dl-op);
    if(dn)o.push(['أقساط',at,dn,'مقدم']);
    if(n>0&&left>0){const f=okD(s.first)?s.first:addM(at,ev),q=num(s.inst)&&num(s.inst)*(n-1)<left?num(s.inst):r2(left/n);for(let i=0;i<n;i++)o.push(['أقساط',addM(f,i*ev),i===n-1?r2(left-q*(n-1)):q,'قسط '+(i+1)+' من '+n]);left=0}
    if(left>0.5)o.push(['أقساط',at,left,'باقي السعر'])}
  if(dl)o.push(['أقساط',okD(s.dlv)?s.dlv:UND,dl,'دفعة استلام']);
  const mt=num(s.maint);if(mt){let mp=num(s.maintP);const d1=okD(s.maintD)?s.maintD:okD(s.dlv)?s.dlv:UND,h=s.maintS==='نصفين'?[[d1,r2(mt/2),'النصف الأول'],[okD(s.maintD2)?s.maintD2:UND,r2(mt-r2(mt/2)),'النصف الثاني']]:[[d1,mt,'']];for(const[d,a,n]of h){const x=r2(Math.min(mp,a));mp=r2(mp-x);o.push(['وديعة صيانة',d,a,n,x])}}
  if(num(s.tax))o.push(['ضريبة',at,r2(net*num(s.tax)/100)]);
  return o}
const turnPct=(l,sales)=>{const p=num(l.toPct)/100;if(!p)return 0;const b=num(l.toBase)||num(l.rent)/p;return r2(Math.max(0,sales-b)*p)};
function compute(D,T){
  const by=k=>Object.fromEntries((D[k]||[]).map(x=>[x.id,x])),U=by('units'),P=by('parties'),C={},st=D.settings||{},grace=num(st.grace);
  const mk=(kind,x)=>{const u=U[x.unit],p=P[x.party];C[kind+':'+x.id]={id:kind+':'+x.id,kind,rec:x,unit:u,party:p,col:kind==='L'?'leases':'sales',name:(x.no||'بلا رقم')+' · '+(u?u.code:'؟')+' · '+(p?p.name:'؟'),start:kind==='L'?x.start:x.date||'',end:kind==='L'?(x.status==='مفسوخ'&&x.term?x.term:leaseEnd(x)):'',dues:[],rec$:[],due:0,paid:0,got:0,over:0,credit:0}};
  (D.leases||[]).forEach(x=>mk('L',x));(D.sales||[]).forEach(x=>mk('S',x));
  const add=(c,t,d,a,n,pre)=>{if(c&&a>0&&(okD(d)||d===UND)){c.dues.push({c,type:t,date:d,amount:a,note:n||'',paid:pre||0,pre:!!pre});if(pre)c.got=r2(c.got+pre)}};
  for(const c of Object.values(C))(c.kind==='L'?leaseDues:saleDues)(c.rec).forEach(x=>add(c,...x));
  (D.charges||[]).forEach(x=>add(C[x.contract],x.type,x.date,num(x.amount),x.desc));
  (D.meters||[]).forEach(x=>add(C[x.contract],'كهرباء ومياه',x.date,r2(Math.max(0,num(x.cur)-num(x.prev))*num(x.rate)+num(x.fix)),x.type+' '+r2(num(x.cur)-num(x.prev))+' وحدة'));
  (D.turnover||[]).forEach(x=>{const c=C['L:'+x.lease];if(c&&/^\d{4}-\d\d$/.test(x.month||''))add(c,'نسبة مبيعات',addM(x.month+'-10',1),turnPct(c.rec,num(x.sales)),'مبيعات '+x.month)});
  const alloc=[];
  for(const c of Object.values(C))c.dues.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
  const R=(D.receipts||[]).filter(x=>x.status!=='ملغي'&&C[x.contract]&&num(x.amount)>0).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:num(a.no)-num(b.no));
  const eat=(r,left,list)=>{const c=C[r.contract];for(const d of list){if(left<=0.004)break;const x=Math.min(left,d.amount-d.paid);if(x>0.004){d.paid=r2(d.paid+x);left=r2(left-x);alloc.push({date:r.date,type:d.type,kind:c.kind,amount:x,c})}}return left};
  const rest=[];
  for(const r of R){const c=C[r.contract];c.rec$.push(r);c.got+=num(r.amount);let l=num(r.amount);if(r.for)l=eat(r,l,c.dues.filter(d=>d.type===r.for));rest.push([r,l])}
  for(const[r,l]of rest){const left=eat(r,l,C[r.contract].dues);if(left>0.004){C[r.contract].credit=r2(C[r.contract].credit+left);alloc.push({date:r.date,type:'رصيد دائن',kind:C[r.contract].kind,amount:left,c:C[r.contract]})}}
  const dues=[];
  for(const c of Object.values(C)){for(const d of c.dues){d.rem=r2(d.amount-d.paid);d.late=d.rem>0.004&&okD(d.date)?diff(d.date,T)-grace:0;c.due+=d.amount;c.paid+=d.paid;if(d.late>0)c.over=r2(c.over+d.rem);dues.push(d)}c.due=r2(c.due);c.paid=r2(c.paid)}
  dues.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
  const US={};
  for(const u of D.units||[]){const L=Object.values(C).find(c=>c.kind==='L'&&c.rec.unit===u.id&&c.rec.status==='ساري'&&c.start<=T),Sx=Object.values(C).find(c=>c.kind==='S'&&c.rec.unit===u.id&&c.rec.status==='ساري'),ld=(D.leads||[]).find(x=>x.unit===u.id&&x.stage==='محجوز'&&(!x.resEnd||x.resEnd>=T));
    US[u.id]={L,S:Sx,ld,s:u._s?u._s:L&&Sx?'مباعة ومؤجرة':L?'مؤجرة':Sx?'مباعة':u.block?u.block:ld?'محجوزة':u.plan==='للبيع'?'معروضة للبيع':'شاغرة'}}
  const area=(D.units||[]).reduce((a,u)=>a+num(u.area),0),occ=(D.units||[]).filter(u=>US[u.id].L||US[u.id].S).reduce((a,u)=>a+num(u.area),0);
  return{T,D,U,P,C,CL:Object.values(C),dues,alloc,US,area,gla:num(st.gla)||area,occ,st,grace}}
// تداخل عقود نفس الوحدة
function clash(D,l,id){if(!okD(l.start)||l.status==='مسودة')return null;const e=x=>x.status==='مفسوخ'&&x.term?x.term:leaseEnd(x);return(D.leases||[]).find(x=>x.id!==id&&x.unit===l.unit&&x.status!=='مسودة'&&okD(x.start)&&x.start<=e(l)&&l.start<=e(x))}
// الفحص قبل الحفظ: يمنع الخطأ من الأصل
function check(D,col,x,id){
  const e=[],U=Object.fromEntries((D.units||[]).map(u=>[u.id,u])),u=U[x.unit],dup=(k,n)=>{if(x[k]&&(D[col]||[]).some(y=>y.id!==id&&String(y[k]).trim()===String(x[k]).trim()))e.push(n+' مكرر: '+x[k])};
  if(col==='units'){dup('code','كود الوحدة');if(num(x.area)<=0)e.push('المساحة لازم تكون أكبر من صفر')}
  if(col==='leases'){dup('no','رقم العقد');if(num(x.months)<=0)e.push('اكتب مدة العقد بالشهور');const c=clash(D,x,id);if(c)e.push('الوحدة عليها عقد إيجار متداخل في نفس المدة: '+c.no);
    if(u&&num(u.rentMin)&&num(x.rent)<num(u.rentMin)*num(u.area)&&!x.appr)e.push('الإيجار أقل من الحد الأدنى للوحدة ('+r2(num(u.rentMin)*num(u.area))+'). اكتب اعتماد الإدارة وسببه');
    if(x.status==='مفسوخ'&&!x.term)e.push('اكتب تاريخ الفسخ');
    const s=(D.sales||[]).find(y=>y.unit===x.unit&&y.status==='ساري');if(s&&x.owner==='المول'&&x.status!=='مسودة'&&(D.parties||[]).find(p=>p.id===s.party)?.kind!=='مطور')e.push('الوحدة مباعة بعقد '+s.no+'. المؤجر لازم يكون مالك الوحدة، بتفويض إدارة أو مباشرة');
    if(x.status==='ساري'){const k=(D.leases||[]).find(y=>y.id!==id&&y.status==='ساري'&&y.excl==='نعم'&&y.act===x.act&&y.unit!==x.unit&&(!leaseEnd(y)||leaseEnd(y)>=x.start));if(k)e.push('نشاط «'+x.act+'» حصري لعقد '+k.no)}}
  if(col==='sales'){dup('no','رقم العقد');const net=num(x.price)-num(x.disc);if(x.status==='ساري'){const s=(D.sales||[]).find(y=>y.id!==id&&y.unit===x.unit&&y.status==='ساري');if(s)e.push('الوحدة مباعة بالفعل بعقد '+s.no)}
    if(u&&num(u.saleMin)&&net<num(u.saleMin)*sa(u)&&!x.appr)e.push('السعر أقل من الحد الأدنى للوحدة ('+r2(num(u.saleMin)*sa(u))+'). اكتب اعتماد الإدارة وسببه');
    const c=parseCustom(x.custom);if(c.bad.length)e.push('سطر غير مفهوم في جدول الأقساط: '+c.bad[0]);else if(c.ok.length){const t=r2(c.ok.reduce((a,y)=>a+y[1],0));const w=r2(net-num(x.op)-num(x.dlvAmt));if(Math.abs(t-w)>1)e.push('مجموع الجدول الخاص '+t+' لا يساوي الباقي من السعر '+w)}
    if(num(x.down)+num(x.dlvAmt)+num(x.op)>net+1)e.push('المحصل والمقدم ودفعة الاستلام أكبر من صافي السعر')}
  if(col==='receipts'){dup('no','رقم السند');if(num(x.amount)<=0)e.push('المبلغ لازم يكون أكبر من صفر');if(x.status==='ملغي'&&!x.why)e.push('اكتب سبب إلغاء السند');if(x.ref&&x.status!=='ملغي'){const r=(D.receipts||[]).find(y=>y.id!==id&&y.status!=='ملغي'&&y.ref===x.ref&&y.method===x.method);if(r)e.push('رقم التحويل / الشيك مسجل قبل كده في سند '+r.no)}}
  if(col==='cheques'&&(D.cheques||[]).some(y=>y.id!==id&&y.no===x.no&&y.bank===x.bank))e.push('الشيك مسجل قبل كده');
  if(col==='meters'&&num(x.cur)<num(x.prev))e.push('القراءة الحالية أقل من السابقة');
  if(col==='turnover'&&(D.turnover||[]).some(y=>y.id!==id&&y.month===x.month&&y.lease===x.lease))e.push('إقرار الشهر ده مسجل بالفعل لنفس العقد');
  if(col==='expenses'){const lim=num((D.settings||{}).limit);if(lim&&num(x.amount)>lim&&!x.appr)e.push('المصروف فوق حد الاعتماد. اكتب اسم من اعتمده')}
  if(col==='leads'&&x.stage==='محجوز'&&(!x.unit||!x.resEnd))e.push('الحجز محتاج وحدة وتاريخ نهاية');
  if(col==='partners'){const t=(D.partners||[]).filter(y=>y.id!==id).reduce((a,y)=>a+num(y.pct),0)+num(x.pct);if(t>100.001)e.push('مجموع نسب الشركاء هيبقى '+r2(t)+'%')}
  if(col==='events'&&x.end<x.start)e.push('تاريخ النهاية قبل البداية');
  return e}
// كاشف الثغرات
const RULES=[
['حرج','عقود','وحدة عليها نشاط وبدون عقد مسجل',M=>(M.D.units||[]).filter(u=>u.use&&!M.US[u.id].L&&!M.US[u.id].S).map(u=>['units',u.id,u.code+' · '+u.use])],
['حرج','عقود','وحدة عليها عقدين إيجار في نفس المدة',M=>{const o=[],seen={};(M.D.leases||[]).forEach(l=>{const c=clash(M.D,l,l.id);if(c&&!seen[c.id]){seen[l.id]=1;o.push(['leases',l.id,l.no+' متداخل مع '+c.no])}});return o}],
['حرج','عقود','وحدة مباعة لأكثر من مشتري',M=>{const g={};(M.D.sales||[]).filter(s=>s.status==='ساري').forEach(s=>(g[s.unit]??=[]).push(s));return Object.values(g).filter(a=>a.length>1).map(a=>['sales',a[1].id,a.map(x=>x.no).join(' و ')])}],
['حرج','عقود','مستأجر شاغل بعد انتهاء عقده',M=>L(M).filter(c=>c.end&&c.end<M.T).map(c=>['leases',c.rec.id,c.name+' انتهى '+c.end,rentAt(c.rec,num(c.rec.months)-1)])],
['حرج','عقود','وحدة مباعة والمول مؤجرها بدون تفويض',M=>L(M).filter(c=>{const s=M.US[c.rec.unit]?.S;return s&&c.rec.owner!=='مالك الوحدة مباشرة'&&s.party?.kind!=='مطور'&&(c.rec.owner==='المول'||s.rec.mng!=='نعم')}).map(c=>['leases',c.rec.id,c.name])],
['حرج','تحصيل','متأخرات أكثر من 90 يوم',M=>late(M,90,1e9)],
['مهم','تحصيل','متأخرات حتى 90 يوم',M=>late(M,0,90)],
['حرج','تحصيل','شيك مرتد بدون تسوية',M=>(M.D.cheques||[]).filter(x=>x.status==='مرتد').map(x=>['cheques',x.id,'شيك '+x.no+' · '+(M.C[x.contract]?.name||''),num(x.amount)])],
['مهم','تحصيل','شيك استحق ولم يودع أو يتحصل',M=>(M.D.cheques||[]).filter(x=>['في الخزنة','مودع بالبنك'].includes(x.status)&&x.due<M.T).map(x=>['cheques',x.id,'شيك '+x.no+' استحق '+x.due,num(x.amount)])],
['مهم','تحصيل','شيك محصل بدون سند قبض',M=>(M.D.cheques||[]).filter(x=>x.status==='محصل'&&!(M.D.receipts||[]).some(r=>r.id==='chq_'+x.id&&r.status!=='ملغي')).map(x=>['cheques',x.id,'شيك '+x.no,num(x.amount)])],
['مهم','تحصيل','رقم سند ناقص من التسلسل',M=>{const a=(M.D.receipts||[]).map(r=>num(r.no)).filter(x=>x>0).sort((x,y)=>x-y),o=[];for(let i=1;i<a.length&&o.length<50;i++)for(let k=a[i-1]+1;k<a[i]&&o.length<50;k++)o.push(['receipts',null,'سند رقم '+k]);return o}],
['مهم','تحصيل','مبلغ محصل أكبر من المستحق',M=>M.CL.filter(c=>c.credit>1).map(c=>[c.col,c.rec.id,c.name+(c.rec.status==='ملغي'?' (عقد ملغي يحتاج رد)':''),c.credit])],
['مهم','عقود','عقد ينتهي قريبًا بدون تجديد',M=>{const n=num(M.st.renew)||90;return L(M).filter(c=>c.end>=M.T&&diff(M.T,c.end)<=n&&!(M.D.leases||[]).some(y=>y.unit===c.rec.unit&&y.start>c.end)).map(c=>['leases',c.rec.id,c.name+' باقي '+diff(M.T,c.end)+' يوم',num(c.rec.rent)])}],
['مهم','عقود','عقد إيجار بدون تأمين أو تأمينه أقل من المطلوب',M=>Lm(M).filter(c=>!num(c.rec.dep)||num(c.rec.dep)<num(M.st.depM)*num(c.rec.rent)).map(c=>['leases',c.rec.id,c.name,Math.max(0,num(M.st.depM)*num(c.rec.rent)-num(c.rec.dep))])],
['مهم','عقود','التأمين متفق عليه ولم يتحصل',M=>L(M).flatMap(c=>c.dues.filter(d=>d.type==='تأمين'&&d.rem>0&&d.date<=M.T).map(d=>['leases',c.rec.id,c.name,d.rem]))],
['مهم','عقود','عقد إيجار غير موثق أو بدون صيغة تنفيذية',M=>Lm(M).filter(c=>!c.rec.notar||c.rec.notar==='غير موثق'||c.rec.exec!=='نعم').map(c=>['leases',c.rec.id,c.name])],
['مهم','عقود','عقد أطول من سنة بدون زيادة سنوية',M=>Lm(M).filter(c=>num(c.rec.months)>12&&!num(c.rec.inc)).map(c=>['leases',c.rec.id,c.name])],
['تنبيه','عقود','عقد تجديده تلقائي',M=>L(M).filter(c=>c.rec.opt==='تلقائي').map(c=>['leases',c.rec.id,c.name])],
['مهم','عقود','تعارض نشاط حصري',M=>{const a=L(M);return a.filter(c=>c.rec.excl==='نعم').flatMap(c=>a.filter(y=>y!==c&&y.rec.act===c.rec.act).map(y=>['leases',y.rec.id,y.name+' يعارض حصرية '+c.rec.no]))}],
['مهم','تسعير','عقد أقل من الحد الأدنى بدون اعتماد',M=>[...L(M).filter(c=>c.unit&&num(c.unit.rentMin)&&num(c.rec.rent)<num(c.unit.rentMin)*num(c.unit.area)&&!c.rec.appr).map(c=>['leases',c.rec.id,c.name,num(c.unit.rentMin)*num(c.unit.area)-num(c.rec.rent)]),...M.CL.filter(c=>c.kind==='S'&&c.rec.status==='ساري'&&c.unit&&num(c.unit.saleMin)&&num(c.rec.price)-num(c.rec.disc)<num(c.unit.saleMin)*sa(c.unit)&&!c.rec.appr).map(c=>['sales',c.rec.id,c.name])]],
['تنبيه','تسعير','وحدة شاغرة بدون سعر مستهدف أو حد أدنى',M=>(M.D.units||[]).filter(u=>['شاغرة','معروضة للبيع'].includes(M.US[u.id].s)&&!(num(u.rentM)&&num(u.rentMin))&&!(num(u.saleM)&&num(u.saleMin))).map(u=>['units',u.id,u.code])],
['تنبيه','تسعير','وحدة شاغرة بلا أي فرصة مفتوحة',M=>(M.D.units||[]).filter(u=>['شاغرة','معروضة للبيع'].includes(M.US[u.id].s)&&u.plan!=='احتفاظ'&&!(M.D.leads||[]).some(x=>x.unit===u.id&&!['خسارة','تم التعاقد'].includes(x.stage))).map(u=>['units',u.id,u.code+' · '+num(u.area)+' م²',num(u.rentM)*num(u.area)])],
['مهم','مبيعات','متابعة عميل فات ميعادها',M=>(M.D.leads||[]).filter(x=>!['خسارة','تم التعاقد'].includes(x.stage)&&x.next&&x.next<M.T).map(x=>['leads',x.id,x.name+' من '+x.next,num(x.offer)])],
['مهم','مبيعات','حجز انتهت مدته',M=>(M.D.leads||[]).filter(x=>x.stage==='محجوز'&&x.resEnd&&x.resEnd<M.T).map(x=>['leads',x.id,x.name,num(x.resAmt)])],
['مهم','مبيعات','وحدة مباعة فات ميعاد تسليمها بدون محضر',M=>M.CL.filter(c=>c.kind==='S'&&c.rec.status==='ساري'&&c.rec.dlv&&c.rec.dlv<M.T&&!(M.D.handovers||[]).some(h=>h.contract===c.id)).map(c=>['sales',c.rec.id,c.name])],
['تنبيه','مبيعات','مشتري سدد بالكامل ولم تبدأ إجراءات التسجيل',M=>M.CL.filter(c=>c.kind==='S'&&c.rec.status==='ساري'&&c.dues.length&&c.dues.every(d=>d.type!=='أقساط'||d.rem<1)&&(!c.rec.reg||c.rec.reg==='لم يبدأ')).map(c=>['sales',c.rec.id,c.name])],
['مهم','مبيعات','عقد بيع بدون تاريخ',M=>M.CL.filter(c=>c.kind==='S'&&c.rec.status==='ساري'&&!c.rec.date).map(c=>['sales',c.rec.id,c.name])],
['مهم','مبيعات','دفعة استلام بدون تاريخ استلام',M=>M.CL.flatMap(c=>c.dues.filter(d=>d.date===UND&&d.note==='دفعة استلام').map(d=>['sales',c.rec.id,c.name,d.rem]))],
['مهم','مبيعات','باقي على مشتري بدون جدول أقساط',M=>M.CL.flatMap(c=>c.dues.filter(d=>d.note==='باقي السعر'&&d.rem>0).map(d=>['sales',c.rec.id,c.name,d.rem]))],
['تنبيه','تحصيل','عميل متعاقد بدون رقم موبايل',M=>(M.D.parties||[]).filter(p=>!p.phone&&M.CL.some(c=>c.rec.party===p.id)).map(p=>['parties',p.id,p.name])],
['مهم','تحصيل','وديعة الصيانة: النصف الأول لم يكتمل',M=>M.CL.flatMap(c=>c.dues.filter(d=>d.type==='وديعة صيانة'&&d.note==='النصف الأول'&&d.rem>0.5).map(d=>['sales',c.rec.id,c.name,d.rem]))],
['مهم','مبيعات','وحدة مباعة بدون وديعة صيانة',M=>M.CL.filter(c=>c.kind==='S'&&c.rec.status==='ساري'&&!num(c.rec.maint)).map(c=>['sales',c.rec.id,c.name])],
['مهم','تشغيل','مستأجر شاغل بدون محضر تسليم',M=>L(M).filter(c=>!(M.D.handovers||[]).some(h=>h.contract===c.id)).map(c=>['leases',c.rec.id,c.name])],
['مهم','تشغيل','عقد بنسبة مبيعات وإقرار الشهر الماضي ناقص',M=>{const m=addM(M.T.slice(0,8)+'01',-1).slice(0,7);return L(M).filter(c=>num(c.rec.toPct)&&c.start.slice(0,7)<=m&&!(M.D.turnover||[]).some(x=>x.lease===c.rec.id&&x.month===m)).map(c=>['leases',c.rec.id,c.name+' · '+m])}],
['مهم','تشغيل','بلاغ صيانة تعدى المهلة',M=>(M.D.tickets||[]).filter(x=>x.status!=='منتهي'&&diff(x.date,M.T)>num(x.sla)).map(x=>['tickets',x.id,x.type+' · '+(M.U[x.unit]?.code||x.place||'منطقة مشتركة')+' من '+x.date])],
['حرج','تشغيل','صيانة دورية متأخرة',M=>(M.D.assets||[]).filter(x=>!x.last||addD(x.last,num(x.every))<M.T).map(x=>['assets',x.id,x.name])],
['حرج','تشغيل','ترخيص أو تأمين منتهي',M=>(M.D.docs||[]).filter(x=>x.end&&x.end<M.T).map(x=>['docs',x.id,x.name+' انتهى '+x.end])],
['تنبيه','تشغيل','مستند أو عقد مورد ينتهي خلال 60 يوم',M=>['docs','vendors'].flatMap(k=>(M.D[k]||[]).filter(x=>x.end&&x.end>=M.T&&diff(M.T,x.end)<=60).map(x=>[k,x.id,x.name+' · '+x.end]))],
['مهم','تشغيل','عقد مورد منتهي',M=>(M.D.vendors||[]).filter(x=>x.end&&x.end<M.T).map(x=>['vendors',x.id,x.name,num(x.value)])],
['مهم','عقود','وحدة مؤجرة بدون عقد إيجار مسجل',M=>(M.D.units||[]).filter(u=>u.run==='مؤجرة'&&!M.US[u.id].L).map(u=>['units',u.id,u.code+' · '+(u.sign||u.use||'')])],
['مهم','مصروفات','مصروف بدون رقم مستند',M=>(M.D.expenses||[]).filter(x=>!x.ref).map(x=>['expenses',x.id,x.desc+' · '+x.date,num(x.amount)])],
['مهم','مصروفات','مصروف فوق حد الاعتماد بدون اعتماد',M=>num(M.st.limit)?(M.D.expenses||[]).filter(x=>num(x.amount)>num(M.st.limit)&&!x.appr).map(x=>['expenses',x.id,x.desc,num(x.amount)]):[]],
['مهم','مصروفات','احتمال مصروف مكرر',M=>{const s={},o=[];(M.D.expenses||[]).forEach(x=>{const k=x.date+x.cat+num(x.amount)+(x.payee||'');if(s[k])o.push(['expenses',x.id,x.desc+' · '+x.date,num(x.amount)]);s[k]=1});return o}],
['مهم','مصروفات','مصروفات الخدمات أكبر من المحمل على الوحدات هذا العام',M=>{const c=camYear(M,M.T.slice(0,4));return c.actual-c.billed>1&&c.actual>0?[['cam',null,'العجز المحسوب حتى اليوم',r2(c.actual-c.billed)]]:[]}],
['مهم','شركاء','مجموع نسب الشركاء لا يساوي 100%',M=>{const a=M.D.partners||[];const t=r2(a.reduce((s,x)=>s+num(x.pct),0));return a.length&&Math.abs(t-100)>.01?[['partners',null,'المجموع '+t+'%']]:[]}]
];
const L=M=>M.CL.filter(c=>c.kind==='L'&&c.rec.status==='ساري'&&c.start<=M.T);
const Lm=M=>L(M).filter(c=>c.rec.owner!=='مالك الوحدة مباشرة');
const late=(M,a,b)=>M.CL.map(c=>{const x=c.dues.filter(d=>d.late>a&&d.late<=b);return x.length?[c.col,c.rec.id,c.name+' · أقدمها '+x[0].date,r2(x.reduce((s,d)=>s+d.rem,0)),c.id]:null}).filter(Boolean);
function gaps(M){return RULES.map(([sev,area,name,fn],i)=>{let items=[];try{items=fn(M)}catch(e){console.error(name,e)}return{i,sev,area,name,items:items.map(([col,id,text,amount,cid])=>({col,id,text,amount:amount||0,cid}))}})}
function camYear(M,y){
  const ex=(M.D.expenses||[]).filter(x=>x.share==='نعم'&&x.date.startsWith(y)),actual=r2(ex.reduce((a,x)=>a+num(x.amount),0));
  const end=y+'-12-31'<M.T?y+'-12-31':M.T,rows=(M.D.units||[]).map(u=>{const d=M.dues.filter(d=>d.type==='خدمات'&&d.date>=y&&d.date<=end&&d.c.rec.unit===u.id),billed=r2(d.reduce((a,x)=>a+x.amount,0)),share=M.gla?r2(actual*num(u.area)/M.gla):0;return{u,billed,share,diff:r2(share-billed),c:M.US[u.id].L||M.US[u.id].S}});
  return{actual,billed:r2(rows.reduce((a,r)=>a+r.billed,0)),rows,ex}}
// حساب كل مالك: وحداته وثمنها والمدفوع والباقي
function owners(M){const g={};M.CL.filter(c=>c.kind==='S'&&c.rec.status==='ساري').forEach(c=>{const o=g[c.rec.party]??={id:c.rec.party,party:c.party,cs:[],price:0,paid:0,left:0,over:0,depLeft:0};const q=c.dues.filter(d=>d.type==='أقساط'),s=(a,f)=>a.reduce((t,d)=>t+f(d),0);o.cs.push(c);o.price=r2(o.price+num(c.rec.price)-num(c.rec.disc));o.paid=r2(o.paid+s(q,d=>d.paid));o.left=r2(o.left+s(q,d=>d.rem));o.over=r2(o.over+c.over);o.depLeft=r2(o.depLeft+s(c.dues.filter(d=>d.type==='وديعة صيانة'),d=>d.rem))});return Object.values(g).sort((a,b)=>b.price-a.price)}
// وديعة الصيانة لكل عقد بيع
const deposits=M=>M.CL.filter(c=>c.kind==='S'&&num(c.rec.maint)&&c.rec.status==='ساري').map(c=>{const d=c.dues.filter(x=>x.type==='وديعة صيانة'),f=d[0],paid=r2(d.reduce((a,x)=>a+x.paid,0));return{c,total:num(c.rec.maint),first:f?f.amount:0,paid,firstLeft:f?f.rem:0,left:r2(num(c.rec.maint)-paid)}});
const DEPOSIT=['تأمين','وديعة صيانة','ضريبة','رصيد دائن'],CAPEX=['إنشائي / رأسمالي','رد تأمين','رد مبالغ بيع'];
function pnl(M,y){
  const inc={},exp={};M.alloc.filter(a=>a.date.startsWith(y)).forEach(a=>{const k=a.kind==='S'&&a.type==='أقساط'?'أقساط بيع':a.type;inc[k]=r2((inc[k]||0)+a.amount)});
  const pk=(M.D.footfall||[]).filter(x=>x.date.startsWith(y)).reduce((a,x)=>a+num(x.park),0);if(pk)inc['إيراد الجراج']=pk;
  const ev=(M.D.events||[]).filter(x=>x.start.startsWith(y)).reduce((a,x)=>a+num(x.inc),0);if(ev)inc['فعاليات وإعلانات']=ev;
  (M.D.expenses||[]).filter(x=>x.date.startsWith(y)&&x.paid!=='مستحق').forEach(x=>exp[x.cat]=r2((exp[x.cat]||0)+num(x.amount)));
  const evc=(M.D.events||[]).filter(x=>x.start.startsWith(y)).reduce((a,x)=>a+num(x.cost),0);if(evc)exp['فعاليات']=evc;
  const op=Object.entries(inc).filter(([k])=>!DEPOSIT.includes(k)&&k!=='أقساط بيع').reduce((a,x)=>a+x[1],0),ox=Object.entries(exp).filter(([k])=>!CAPEX.includes(k)).reduce((a,x)=>a+x[1],0),I=Object.values(inc).reduce((a,x)=>a+x,0),E=Object.values(exp).reduce((a,x)=>a+x,0);
  return{inc,exp,noi:r2(op-ox),op:r2(op),ox:r2(ox),sale:inc['أقساط بيع']||0,net:r2(I-E),held:r2(DEPOSIT.reduce((a,k)=>a+(inc[k]||0),0)-(exp['رد تأمين']||0))}}
if(typeof module!=='undefined')module.exports={owners,deposits,UND,sa,compute,gaps,check,camYear,pnl,leaseDues,saleDues,leaseEnd,addM,addD,diff,RULES,rentAt,turnPct,num};
