import { Router } from 'express';
import { connectDatabase, getConnectionStatus, query, useDemo } from '../services/db.js';
import { getDemoSchema, runDemoQuery } from '../services/demo.js';
import { compileQuery, explainQuery } from '../services/compiler.js';
const router = Router();
useDemo();
let demoMode = true;
let cachedSchema = getDemoSchema();

router.get('/status', (_req,res) => res.json({ ...getConnectionStatus(), demo: demoMode }));
router.post('/connect', async (req,res) => {
  try {
    const { host, port, database, user, password } = req.body;
    if (![host,database,user].every(v => typeof v === 'string' && v.trim())) return res.status(400).json({error:'Host, database and username are required.'});
    const result = await connectDatabase({host,port,database,user,password});
    demoMode = false;
    cachedSchema = await loadSchema();
    res.json({ ...result, demo:false, schema:cachedSchema });
  } catch (e) { res.status(400).json({error:e.message}); }
});
router.post('/demo', (_req,res) => { useDemo(); demoMode=true; cachedSchema=getDemoSchema(); res.json({demo:true,database:'college_demo',schema:cachedSchema}); });
async function loadSchema() {
  const [tables] = await query('SELECT TABLE_NAME AS name FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = \'BASE TABLE\' ORDER BY TABLE_NAME');
  const output=[];
  for (const row of tables) {
    const [columns]=await query('SELECT COLUMN_NAME AS name, COLUMN_TYPE AS type, COLUMN_KEY AS `key`, IS_NULLABLE AS nullable FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? ORDER BY ORDINAL_POSITION',[row.name]);
    output.push({name:row.name,columns});
  }
  const [fk]=await query(`SELECT TABLE_NAME AS fromTable,COLUMN_NAME AS fromColumn,REFERENCED_TABLE_NAME AS toTable,REFERENCED_COLUMN_NAME AS toColumn FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL`);
  return {tables:output,relations:fk};
}
router.get('/schema', async (_req,res) => {
  try { if (!demoMode) cachedSchema=await loadSchema(); res.json(cachedSchema); }
  catch(e){res.status(500).json({error:e.message});}
});
router.post('/compile', (req,res) => {
  try { const compiled=compileQuery(req.body,cachedSchema); res.json({...compiled, explanation:explainQuery(req.body)}); }
  catch(e){res.status(400).json({error:e.message});}
});
router.post('/explain', async (req,res) => {
  try {
    const compiled = compileQuery(req.body, cachedSchema);
    if (demoMode) return res.json({ plan: [{ id: 1, select_type: 'SIMPLE', table: req.body.tables?.[0] || req.body.table || 'students', type: 'ALL', note: 'Demo mode: connect MySQL to view the real optimizer execution plan.' }] });
    const [plan] = await query(`EXPLAIN ${compiled.sql.replace(/;$/, '')}`, compiled.params);
    res.json({ plan });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
router.get('/health', (_req,res) => res.json({ ok: true, service: 'visual-sql-studio-api', version: '1.1.0' }));
router.post('/execute', async (req,res) => {
  const started=Date.now();
  try {
    const {sql,params=[]}=compileQuery(req.body,cachedSchema);
    let rows;
    if (demoMode) rows=runDemoQuery(req.body);
    else {
      const result=await query(sql,params); rows=result[0];
    }
    res.json({rows,fields:rows.length?Object.keys(rows[0]):[],rowCount:rows.length,durationMs:Date.now()-started,sql,params});
  } catch(e){res.status(400).json({error:e.message});}
});
router.post('/natural-language', (req,res) => {
  const text=String(req.body.prompt||'').toLowerCase();
  const schema=cachedSchema;
  const all=schema.tables.flatMap(t=>t.columns.map(c=>`${t.name}.${c.name}`));
  let table=schema.tables.find(t=>text.includes(t.name))?.name || (text.includes('subject')?'subjects':text.includes('enroll')?'enrollments':'students');
  let columns=all.filter(c=>text.includes(c.split('.')[1].replaceAll('_',' ')) || text.includes(c.split('.')[1]));
  if(!columns.length) columns=[`${table}.*`];
  const filters=[];
  const city=text.match(/(?:from|in)\s+(mumbai|pune|thane|delhi)/i);
  if(city && schema.tables.find(t=>t.name==='students')?.columns.some(c=>c.name==='city')) { table='students'; columns=columns.includes('students.full_name')?columns:['students.full_name','students.city']; filters.push({field:'students.city',operator:'=',value:city[1]}); }
  let joins=[];
  const subjectMatch=text.match(/(?:enrolled in|taking|studying)\s+(?:the\s+)?(computer science|mathematics|database systems|physics)/i);
  if(subjectMatch && schema.tables.some(t=>t.name==='students') && schema.tables.some(t=>t.name==='enrollments') && schema.tables.some(t=>t.name==='subjects')) {
    table='students';
    const subjectName=subjectMatch[1];
    columns=['students.full_name','subjects.subject_name'];
    joins=[
      {table:'enrollments',fromTable:'students',fromColumn:'student_id',column:'student_id',type:'INNER'},
      {table:'subjects',fromTable:'enrollments',fromColumn:'subject_id',column:'subject_id',type:'INNER'}
    ];
    filters.push({field:'subjects.subject_name',operator:'=',value:subjectName.replace(/\b\w/g,c=>c.toUpperCase())});
    table='students';
  }
  const usedTables=[table,...joins.map(j=>j.table)];
  const spec={tables:usedTables,columns,joins,filters,filterLogic:'AND',limit:100};
  res.json({spec,notice:'Starter interpretation only. Review tables, columns and filters before executing.'});
});
export default router;
