const {DatabaseSync}=require('node:sqlite')
const reference={'COVE':'SYD-01','PIER':'SYD-02','LOFT':'SYD-03','QUAY':'SYD-04'}
function open(path=':memory:'){
 const db=new DatabaseSync(path)
 db.exec(`CREATE TABLE IF NOT EXISTS worker(id TEXT PRIMARY KEY, site TEXT, active INTEGER, target TEXT, enabled INTEGER);
 CREATE TABLE IF NOT EXISTS mapping(site TEXT PRIMARY KEY, code TEXT);
 CREATE TABLE IF NOT EXISTS change_request(id INTEGER PRIMARY KEY, author TEXT, code TEXT, status TEXT);
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, stamp TEXT DEFAULT CURRENT_TIMESTAMP, actor TEXT, detail TEXT)`)
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 const rows=sql=>db.prepare(sql).all()
 const log=(actor,msg)=>run('INSERT INTO audit(actor,detail) VALUES (?,?)',actor,msg)
 function seed(){
 db.exec('DELETE FROM worker; DELETE FROM mapping; DELETE FROM change_request; DELETE FROM audit')
 for(const [site,code] of Object.entries(reference))if(site!='QUAY')run('INSERT INTO mapping VALUES (?,?)',site,code)
 for(let i=0;i<320;i++){
 const site=i<12?'QUAY':Object.keys(reference)[i%3]
 run('INSERT INTO worker VALUES (?,?,?, ?,1)','W'+(1040+i),site,+(i!==12),i<12?'SYD-01':reference[site])
 }
 log('Scheduler','Snapshot loaded · 320 workers · 12 transfers blocked · 1 access exception')
 }
 function transaction(fn){
 db.exec('BEGIN IMMEDIATE')
 try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 }
 if(!rows('SELECT 1 FROM worker').length)transaction(seed)
 const issues=()=>rows(`SELECT w.*,m.code,CASE WHEN active=0 THEN 'Access retained' WHEN code IS NULL THEN 'Missing mapping' ELSE 'Location mismatch' END reason FROM worker w LEFT JOIN mapping m USING(site)
 WHERE (active=0 AND enabled=1) OR (active=1 AND target IS NOT code) OR (active=1 AND code IS NULL) ORDER BY active,id`)
 function tests(code){
 const map=Object.fromEntries(rows('SELECT * FROM mapping').map(r=>[r.site,r.code]))
 map.QUAY=code
 return [...Object.entries(reference),['UNKNOWN',null]].map(([site,expected])=>{
 const actual=map[site]??null
 return {site,expected,actual,pass:actual===expected}
 })
 }
 const latest=()=>rows('SELECT * FROM change_request ORDER BY id DESC LIMIT 1')[0]
 function state(){
 const change=latest()
 return {issues:issues(),change,tests:change&&change.status!='Draft'?tests(change.code):[],audit:rows('SELECT * FROM audit ORDER BY id DESC'),mapping:rows('SELECT * FROM mapping'),reference,total:rows('SELECT count(*) n FROM worker')[0].n}
 }
 function act({actor,action,code,id}){
 transaction(()=>{
 const c=latest()
 const check=(ok,msg='Action unavailable for this role or release stage')=>{if(!ok)throw Error(msg)}
 const analyst=actor==='Analyst'
 check(analyst||actor==='Payroll'||actor==='Access admin')
 if(action==='reset'){check(analyst);seed();return}
 if(action==='disable'){
 check(actor==='Access admin')
 check(run('UPDATE worker SET enabled=0 WHERE id=? AND active=0 AND enabled=1',id).changes===1)
 log(actor,id+' · UKG access enabled → disabled · inactive in HR');return
 }
 if(action==='draft'){
 check(analyst&&(!c||['Draft','Failed','Tested','Rolled back'].includes(c.status)))
 check(Object.values(reference).includes(code),'Unknown target location')
 const key=run("INSERT INTO change_request(author,code,status) VALUES (?,?,'Draft')",actor,code).lastInsertRowid
 log(actor,'CR-'+key+' · proposed QUAY → '+code);return
 }
 check(c&&c.id===id,'Refresh to load the latest request')
 let status,detail
 if(action==='test'){
 check(analyst&&c.status==='Draft')
 const results=tests(c.code)
 status=results.every(t=>t.pass)?'Tested':'Failed'
 detail=results.map(t=>t.site+' '+(t.pass?'✓':'expected '+t.expected+', got '+t.actual)).join(' / ')
 }else if(action==='approve'){
 check(actor==='Payroll'&&actor!==c.author&&c.status==='Tested')
 status='Approved';detail='Payroll accepted transfer preview and regression results'
 }else if(action==='deploy'){
 check(analyst&&c.status==='Approved'&&tests(c.code).every(t=>t.pass))
 run("INSERT INTO mapping VALUES ('QUAY',?)",c.code)
 const n=run("UPDATE worker SET target=? WHERE active=1 AND site='QUAY' AND target IS NOT ?",c.code,c.code).changes
 status='Released';detail=n+' active transfers replayed · SYD-01 → '+c.code
 }else if(action==='rollback'){
 check(analyst&&c.status==='Released')
 run("DELETE FROM mapping WHERE site='QUAY'")
 run("UPDATE worker SET target='SYD-01' WHERE site='QUAY' AND active=1")
 status='Rolled back';detail='Restored fixture locations and removed QUAY rule'
 }else throw Error('Unknown action')
 run('UPDATE change_request SET status=? WHERE id=?',status,id)
 log(actor,'CR-'+id+' · '+status+' · '+detail)
 })
 return state()
 }
 return {state,act,close:()=>db.close()}
}
module.exports=open

