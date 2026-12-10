/* Browser test (Playwright): npm run test:e2e   (kailangan ng playwright: npm i -D playwright) */
process.env.DEV_DB='memory';process.env.SEED_DEMO='1';process.env.SESSION_SECRET='e2e-secret-e2e-secret-1';
const { chromium } = require('playwright');
const { createServer } = require('../dev-server');
const OUT = process.argv[2] || '/tmp/shots'; require('fs').mkdirSync(OUT,{recursive:true});
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64');
(async()=>{
  const srv=createServer(); await new Promise(r=>srv.listen(0,r)); const base='http://localhost:'+srv.address().port;
  const mails=[]; global.__CAL_MAIL__=async m=>{mails.push(m)};
  const br=await chromium.launch(); const errs=[]; const fails=[];
  const chk=(n,c)=>{ if(!c) fails.push(n); console.log((c?'  ok  ':' FAIL ')+n); };
  async function pg(w,h,theme='light'){const c=await br.newContext({viewport:{width:w,height:h}});await c.addInitScript(t=>localStorage.setItem('cal_theme',t),theme);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&!/Failed to load resource/.test(m.text())&&errs.push(m.text()));return p;}
  const wait=p=>p.waitForTimeout(550);
  async function login(p,role,u,pw){await p.goto(base);await p.waitForSelector('.lg');await p.fill('input[name=username]',u);await p.fill('input[name=password]',pw);await p.click('.lg-card form [type=submit]');await p.waitForSelector('#view,.adm');}
  const shot=(p,n,o)=>p.screenshot({path:OUT+'/'+n+'.png',...(o||{})});

  // ---------- LOGIN PAGE ----------
  let p=await pg(1366,675); await p.goto(base); await p.waitForSelector('.lg'); await wait(p);
  const fit=await p.evaluate(()=>({sh:document.querySelector('.lg-form').scrollHeight,ch:document.querySelector('.lg-form').clientHeight,ph:document.querySelector('.lg-pic').scrollHeight,pch:document.querySelector('.lg-pic').clientHeight,rightTitle:!!document.querySelector('.lg-form .lg-card h1')}));
  chk('login fits without scroll (form)',fit.sh<=fit.ch); chk('picture panel fits',fit.ph<=fit.pch);
  chk('meaning of CALAUAN is on the picture',(await p.getAttribute('.lg-pic .acro','aria-label')).includes('Community Alerts for Litter, Area Updates, And Neighborhood')&&(await p.$$eval('.lg-pic .acro small',e=>e.map(x=>x.textContent.replace(/\s*for$/,'')).join(',')))==='Community,Alerts,Litter,Area,Updates,And,Neighborhood');
  chk('title is NOT on the right side on desktop',await p.evaluate(()=>getComputedStyle(document.querySelector('.lg-mobhead')).display==='none'));
  chk('no demo accounts shown',!(await p.content()).includes('Demo accounts'));
  chk('one login for everyone (no role tabs)',(await p.$$('.role')).length===0);
  chk('login heading',(await p.textContent('.lg-card h3')).includes('Magandang araw, Calaueño'));
  chk('no Google button',!(await p.$('.gfake'))&&!(await p.$('#gbtn'))&&!(await p.content()).includes('Continue with Google'));
  chk('register link is there',!!(await p.$('[data-t=register]')));
  await shot(p,'01-login');
  await p.click('[data-t=forgot]'); await wait(p); chk('forgot password tells to go to the Barangay Admin',(await p.textContent('.lg-card')).includes('Barangay Admin')&&!(await p.$('input[name=email]'))); await shot(p,'02-forgot'); await p.click('[data-t=login]'); await wait(p);
  await p.fill('input[name=username]','maria');await p.fill('input[name=password]','wrongpass');await p.click('.lg-card form [type=submit]'); await p.waitForSelector('.err');
  chk('wrong password is refused',(await p.textContent('.err')).length>5);
  await p.click('[data-t=register]'); await wait(p); const rf=await p.evaluate(()=>[document.querySelector('.lg-form').scrollHeight,document.querySelector('.lg-form').clientHeight]); chk('register fits ('+rf+')',rf[0]<=rf[1]+4); await shot(p,'04-register');
  await p.fill('input[name=firstName]','Test');await p.fill('input[name=surname]','Resident');await p.fill('input[name=username]','testres');await p.fill('input[name=password]','secret12');await p.selectOption('select[name=brgy]','dayap');await p.fill('input[name=phone]','09171112222');
  await p.click('.lg-card form [type=submit]'); await p.waitForSelector('.ok-banner'); await wait(p);
  chk('after register: NOT logged in, back to log in with message',!(await p.$('#view'))&&(await p.textContent('.ok-banner')).includes('Account created')&&(await p.inputValue('input[name=username]'))==='testres'); await shot(p,'05-after-register');
  await p.fill('input[name=password]','secret12'); await p.click('.lg-card form [type=submit]'); await p.waitForSelector('#view'); chk('can log in after register',true);
  await p.click('.nav [data-v=profile]'); await wait(p); await shot(p,'06-res-profile',{fullPage:true}); await p.click('[data-a=logout]'); await p.waitForSelector('.confirm'); chk('logout asks first',(await p.textContent('.confirm h2')).includes('Are you sure you want to log out?')); await p.click('[data-r="1"]'); await p.waitForSelector('.lg');
  await p.fill('input[name=username]','testres');await p.fill('input[name=password]','secret12');await p.click('.lg-card form [type=submit]');await p.waitForSelector('#view'); chk('can log in again',true);
  await p.context().close();
  p=await pg(1366,675,'dark'); await p.goto(base); await wait(p); await shot(p,'08-login-dark');
  chk('theme button has no circle/border',await p.evaluate(()=>{const b=getComputedStyle(document.querySelector('.theme-btn'));return b.borderTopWidth==='0px'&&b.backgroundColor==='rgba(0, 0, 0, 0)';}));
  await p.context().close();
  p=await pg(390,800); await p.goto(base); await wait(p); chk('mobile login shows title+meaning',(await p.isVisible('.lg-mobhead h1'))); await shot(p,'09-login-mobile'); await p.context().close();

  // ---------- RESIDENT ----------
  p=await pg(400,860); await login(p,'resident','maria','maria123'); await wait(p);
  chk('resident nav has Home, Schedule, Report, My reports, Rate, Profile',(await p.$$eval('.nav button',e=>e.filter(x=>!x.classList.contains('side-me')).map(x=>x.textContent.trim()))).join('|')==='Home|Schedule|Report|My reports|Rate|Profile');
  chk('no "Report a problem" button on Home',!(await p.content()).includes('Report a problem'));
  chk('collection days show dates',(await p.$$('.day strong')).length===7&&!!(await p.$('.wrange'))); await shot(p,'10-res-home');
  await p.click('.nav [data-v=report]'); await wait(p); chk('report form: no "optional" text',!(await p.textContent('form[data-form=report]')).toLowerCase().includes('optional')); 
  await p.click('form[data-form=report] [type=submit]'); await p.waitForSelector('#rperr:not(.hide)'); chk('exact location is required',(await p.textContent('#rperr')).includes('required')); await shot(p,'11-res-report');
  await p.fill('input[name=location]','Purok 1 test'); await p.setInputFiles('input[type=file]',{name:'a.png',mimeType:'image/png',buffer:png}); await p.waitForSelector('.preview'); await p.click('form[data-form=report] [type=submit]'); await p.waitForSelector('.thumb'); await wait(p); await shot(p,'12-res-mine');
  await p.click('.nav [data-v=feedback]'); await p.waitForSelector('[data-a=rate]'); await wait(p); await shot(p,'13-res-rate'); await p.context().close();

  // ---------- COLLECTOR ----------
  p=await pg(400,860,'dark'); await login(p,'collector','jun','jun123'); await wait(p); await shot(p,'14-col-today-dark');
  chk('collector has Reports tab (forwarded reports)',!!(await p.$('.nav [data-v=reports]'))); await p.click('.nav [data-v=schedule]'); await wait(p); await shot(p,'15-col-schedule-dark'); await p.context().close();

  // ---------- ADMIN ----------
  p=await pg(1366,768); await login(p,'admin','municipal','admin123'); await wait(p);
  chk('no user search in topbar/dashboard',!(await p.$('#gsearch'))); await shot(p,'16-adm-dash');
  await p.click('.hamb'); await wait(p); chk('hamburger closes menu',(await p.getAttribute('#adm','class')).includes('side-closed')); await p.click('.hamb');
  await p.click('.side [data-v=reports]'); await wait(p);
  chk('reports are color-coded',await p.evaluate(()=>['s-sent','s-check','s-fixed'].every(c=>document.querySelector('tr.rrow.'+c))||document.querySelectorAll('tr.rrow[class*=s-]').length>0)); await shot(p,'17-adm-reports');
  await p.click('tr.rrow >> nth=0'); await p.waitForSelector('.rview'); await wait(p); chk('clicking a report opens full details',!!(await p.$('.rv-grid'))); await shot(p,'18-adm-report-view');
  await p.selectOption('.rview select.st','Fixed'); await p.waitForSelector('.toast'); await wait(p); chk('status can be changed inside the view',(await p.$$eval('.rview .chip',e=>e[0].textContent)).includes('Fixed')); await p.keyboard.press('Escape');
  await p.click('.side [data-v=schedules]'); await p.waitForSelector('#ssearch'); await p.type('#ssearch','lam',{delay:40}); await wait(p);
  chk('schedule search finds barangays (Lamot 1, Lamot 2)',(await p.$$eval('#srows tr',e=>e.map(x=>x.textContent))).filter(t=>/Lamot/.test(t)).length===2); await shot(p,'19-adm-sched');
  await p.click('.side [data-v=users]'); await p.waitForSelector('#urows tr'); await p.type('#usearch','ma',{delay:40}); await p.waitForSelector('#ubox .it'); await wait(p);
  chk('user search shows suggestions while typing',(await p.$$('#ubox .it')).length>0); chk('no reset-password button in Users',!(await p.content()).includes('Reset password')); await shot(p,'20-adm-users');
  await p.click('.side [data-v=profile]'); await wait(p); chk('no user search in profile',!(await p.$('#usearch'))); await shot(p,'21-adm-profile');
  await p.click('.theme-btn'); await wait(p); chk('dark mode applied from topbar button',(await p.evaluate(()=>document.documentElement.getAttribute('data-theme')))==='dark'); await p.click('.side [data-v=dash]'); await wait(p); await shot(p,'22-adm-dash-dark'); await p.context().close();

  console.log('JS errors:',errs); console.log(fails.length?('FAILED: '+fails.join(' | ')):'ALL BROWSER CHECKS PASSED');
  await br.close(); srv.close(); process.exit(fails.length||errs.length?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
