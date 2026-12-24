/**
 * BAIL OUT — staging-only Google Apps Script.
 * Bind this project to the private Rental Form Settings Google Sheet.
 * Explicitly restricted to synthetic tests: never saves customer contact details.
 * Do not change the existing response sheets, triggers, emails or calendar.
 */
const ZONE = 'America/Chicago';
const CONFIG_SHEETS = {'Rental Pricing':9,'Promotions':9,'Equipment':5,'Locations':8,'Form Questions':8,'Rental Terms':2};
const CORE = {
  Both:{name:'text',email:'email',phone:'tel',equipment:'equipment',location:'location',period:'period',start:'date',end:'date',address:'text',city:'text',state:'text',zip:'text',access:'textarea',agreement_ack:'checkbox'},
  Dumpster:{placement:'textarea',materials:'textarea',site_ack:'checkbox',weight_ack:'checkbox',materials_ack:'checkbox'},
  Trailer:{trailer_use:'textarea'}
};
function setup_() {
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  if (!ss || ss.getName()!=='BAIL OUT Rental Form Settings') throw new Error('Open the private BAIL OUT Rental Form Settings workbook first.');
  PropertiesService.getScriptProperties().setProperty('SETTINGS_ID',ss.getId());
  loadConfig_(); // Fail early on unexpected schemas or settings.
}
function settings_(){
  const id=PropertiesService.getScriptProperties().getProperty('SETTINGS_ID');
  if(!id)throw new Error('Run setup_ from the bound project first.');
  return SpreadsheetApp.openById(id);
}
function today_(){return Utilities.formatDate(new Date(),ZONE,'yyyy-MM-dd');}
function ymd_(x){if(x instanceof Date)return Utilities.formatDate(x,ZONE,'yyyy-MM-dd');const s=String(x||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw new Error('Invalid date setting');const d=new Date(s+'T00:00:00Z');if(isNaN(d.getTime())||d.toISOString().slice(0,10)!==s)throw new Error('Invalid date setting');return s;}
function yes_(x){return String(x).toLowerCase()==='yes';}
function number_(v,field,optional){if(v===''||v===null){if(optional)return null;throw new Error('Missing '+field);}const x=Number(v);if(!Number.isFinite(x)||x<0)throw new Error('Invalid '+field);return x;}
function rows_(ss,tab,width){const sh=ss.getSheetByName(tab);if(!sh)throw new Error('Missing settings tab: '+tab);const n=sh.getLastRow()-5;if(n<1||n>500)throw new Error('Missing or too many settings rows: '+tab);return sh.getRange(6,2,n,width).getValues().filter(r=>String(r[0]).trim()!=='');}
function loadConfig_(){
  const ss=settings_(),c={};
  Object.keys(CONFIG_SHEETS).forEach(k=>c[k]=rows_(ss,k,CONFIG_SHEETS[k]));
  const terms=Object.fromEntries(c['Rental Terms'].map(r=>r.slice(0,2)));
  if(terms.mode!=='TEST')throw new Error('This version supports TEST only.');
  c['Rental Terms']=c['Rental Terms'].filter(r=>['mode','agreement_url','request_notice','weight_limit','overweight_surcharge','terms_version','phone','timezone'].includes(r[0]));
  c['Rental Pricing'].forEach(r=>{r[3]=number_(r[3],'rental duration',r[1]==='month');r[4]=number_(r[4],'rate');for(let i=5;i<9;i++)r[i]=number_(r[i],'fee',true);});
  c.Promotions.forEach(r=>{r[2]=ymd_(r[2]);r[3]=ymd_(r[3]);if(r[3]<r[2])throw new Error('Promotion end before start');for(let i=5;i<=8;i++)r[i]=number_(r[i],'promotion price/duration');});
  const knownTypes=['text','email','tel','date','time','textarea','select','checkbox','equipment','location','period'];
  const allKeys=new Set();c['Form Questions'].forEach(r=>{const key=String(r[0]);if(!/^[a-z][a-z0-9_]{0,49}$/.test(key)||allKeys.has(key)||!knownTypes.includes(r[3])||!['Both','Dumpster','Trailer'].includes(r[1]))throw new Error('Invalid or duplicate question setting');allKeys.add(key);});
  for(const scope of Object.keys(CORE))Object.entries(CORE[scope]).forEach(([key,kind])=>{const r=c['Form Questions'].find(x=>x[0]===key);if(!r||r[1]!==scope||r[3]!==kind||!yes_(r[4])||!yes_(r[5]))throw new Error('Required core field changed: '+key);});
  c.today=today_();
  return c;
}
function doGet(){return HtmlService.createHtmlOutputFromFile('Index').setTitle('BAIL OUT Rental Request — TEST');}
function getFormConfig(){
  const config=loadConfig_(),token=Utilities.getUuid();
  CacheService.getScriptCache().put('test:'+token,'1',900);
  return {config,token};
}
function safeCell_(v){const s=String(v==null?'':v);return /^[=+@-]/.test(s)?"'"+s:s;}
function saveSyntheticTest(input){
  // Only the non-personal selection payload from the test form is accepted.
  if(!input||typeof input!=='object'||Object.keys(input).some(k=>!['token','equipment','location','period','start','end'].includes(k)))throw new Error('Unexpected test fields.');
  if(!/^[0-9a-f-]{36}$/i.test(String(input.token)))throw new Error('Invalid test token.');
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const cache=CacheService.getScriptCache(),key='test:'+input.token;
    if(!cache.get(key))throw new Error('Test expired; refresh for another test.');
    cache.remove(key);
    const c=loadConfig_(),equipment=c.Equipment.find(r=>r[0]===input.equipment&&yes_(r[3])),location=c.Locations.find(r=>r[0]===input.location&&yes_(r[7]));
    if(!equipment||!location)throw new Error('Equipment or location unavailable.');
    let pricing;
    if(String(input.period).startsWith('promo:')){
      const p=c.Promotions.filter(r=>r[0]===String(input.period).slice(6)&&r[1]===input.equipment&&yes_(r[4])&&r[2]<=c.today&&c.today<=r[3]);
      if(p.length!==1)throw new Error('Offer unavailable or ambiguous; refresh.');
      pricing={label:p[0][0],days:p[0][5],rate:p[0][6],tons:p[0][7],extra:p[0][8]};
    }else{
      const p=c['Rental Pricing'].filter(r=>r[0]===input.equipment&&r[1]===input.period);
      if(p.length!==1)throw new Error('Rate unavailable or ambiguous.');
      pricing={label:p[0][2],days:p[0][3],rate:p[0][4],tons:p[0][5],extra:p[0][6]};
    }
    const start=ymd_(input.start),end=ymd_(input.end),days=(Date.parse(end)-Date.parse(start))/86400000;
    if(start<c.today||end<start||(pricing.days!==null&&days>pricing.days))throw new Error('Invalid rental dates.');
    const id='TEST-'+Utilities.getUuid(),sh=settings_().getSheetByName('Test Requests');
    if(!sh)throw new Error('Missing Test Requests tab.');
    sh.getRange(Math.max(sh.getLastRow()+1,6),2,1,11).setValues([[id,Utilities.formatDate(new Date(),ZONE,'yyyy-MM-dd HH:mm:ss'),safeCell_(equipment[2]),safeCell_(equipment[1]),safeCell_(location[1]),safeCell_(pricing.label),pricing.rate,pricing.tons===null?'':pricing.tons,pricing.extra===null?'':pricing.extra,'TEST ONLY','Validated '+start+' to '+end+'; no real booking, email or calendar event.']]);
    return {message:'Synthetic request recorded: '+id+'. No reservation or customer data saved.'};
  }finally{lock.releaseLock();}
}
