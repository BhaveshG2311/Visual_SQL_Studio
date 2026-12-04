const tables = {
  students: [
    { student_id: 1, full_name: 'Rahul Sharma', email: 'rahul@example.com', city: 'Mumbai', admission_year: 2024 },
    { student_id: 2, full_name: 'Priya Shah', email: 'priya@example.com', city: 'Pune', admission_year: 2023 },
    { student_id: 3, full_name: 'Aman Verma', email: 'aman@example.com', city: 'Mumbai', admission_year: 2024 },
    { student_id: 4, full_name: 'Sara Khan', email: 'sara@example.com', city: 'Thane', admission_year: 2022 }
  ],
  subjects: [
    { subject_id: 1, subject_name: 'Computer Science', department: 'Technology', credits: 4 },
    { subject_id: 2, subject_name: 'Mathematics', department: 'Science', credits: 3 },
    { subject_id: 3, subject_name: 'Database Systems', department: 'Technology', credits: 4 },
    { subject_id: 4, subject_name: 'Physics', department: 'Science', credits: 3 }
  ],
  enrollments: [
    { enrollment_id: 1, student_id: 1, subject_id: 1, enrolled_on: '2026-06-01', marks: 88 },
    { enrollment_id: 2, student_id: 2, subject_id: 2, enrolled_on: '2026-06-02', marks: 91 },
    { enrollment_id: 3, student_id: 3, subject_id: 1, enrolled_on: '2026-06-03', marks: 76 },
    { enrollment_id: 4, student_id: 1, subject_id: 3, enrolled_on: '2026-06-04', marks: 93 },
    { enrollment_id: 5, student_id: 4, subject_id: 3, enrolled_on: '2026-06-05', marks: 84 }
  ]
};
const schema = [
  { name: 'students', columns: [{name:'student_id',type:'int',key:'PRI'},{name:'full_name',type:'varchar(100)'},{name:'email',type:'varchar(150)'},{name:'city',type:'varchar(80)'},{name:'admission_year',type:'int'}] },
  { name: 'subjects', columns: [{name:'subject_id',type:'int',key:'PRI'},{name:'subject_name',type:'varchar(100)'},{name:'department',type:'varchar(80)'},{name:'credits',type:'int'}] },
  { name: 'enrollments', columns: [{name:'enrollment_id',type:'int',key:'PRI'},{name:'student_id',type:'int',key:'MUL'},{name:'subject_id',type:'int',key:'MUL'},{name:'enrolled_on',type:'date'},{name:'marks',type:'decimal(5,2)'}] }
];
const relations = [
  { fromTable:'enrollments', fromColumn:'student_id', toTable:'students', toColumn:'student_id' },
  { fromTable:'enrollments', fromColumn:'subject_id', toTable:'subjects', toColumn:'subject_id' }
];
function compare(a, op, b) {
  switch(op) {
    case '=': return String(a) === String(b); case '!=': case '<>': return String(a) !== String(b);
    case '>': return Number(a) > Number(b); case '>=': return Number(a) >= Number(b);
    case '<': return Number(a) < Number(b); case '<=': return Number(a) <= Number(b);
    case 'LIKE': return String(a ?? '').toLowerCase().includes(String(b).replaceAll('%','').toLowerCase());
    case 'NOT LIKE': return !String(a ?? '').toLowerCase().includes(String(b).replaceAll('%','').toLowerCase());
    case 'IS NULL': return a == null; case 'IS NOT NULL': return a != null;
    case 'IN': return (Array.isArray(b) ? b : String(b).split(',').map(x=>x.trim())).map(String).includes(String(a));
    case 'NOT IN': return !(Array.isArray(b) ? b : String(b).split(',').map(x=>x.trim())).map(String).includes(String(a));
    case 'BETWEEN': return Number(a) >= Number(b?.[0]) && Number(a) <= Number(b?.[1]);
    case 'NOT BETWEEN': return !(Number(a) >= Number(b?.[0]) && Number(a) <= Number(b?.[1]));
    default: return true;
  }
}
export function getDemoSchema() { return { tables: schema, relations }; }
function evalTree(node, record, base) {
  if (!node) return true;
  if (node.type === 'group') {
    const values = (node.children || []).map(child => evalTree(child, record, base));
    return node.logic === 'OR' ? values.some(Boolean) : values.every(Boolean);
  }
  const [table, col] = String(node.field || '').includes('.') ? node.field.split('.') : [base, node.field];
  return compare(record[table]?.[col], node.operator, node.value);
}
export function runDemoQuery(spec) {
  const base = spec.tables?.[0] || spec.table || 'students';
  if (!tables[base]) throw new Error(`Unknown demo table: ${base}`);
  let records = tables[base].map(row => ({ [base]: row }));
  const joinedTables = new Set([base]);
  for (const join of spec.joins || []) {
    if (!tables[join.table]) throw new Error(`Unknown demo table: ${join.table}`);
    if (join.type === 'CROSS') { records = records.flatMap(record => tables[join.table].map(row => ({...record,[join.table]:row}))); continue; }
    joinedTables.add(join.table);
    records = records.map(record => {
      const leftTable = join.fromTable || base;
      const left = record[leftTable]?.[join.fromColumn];
      const matches = tables[join.table].filter(row => String(row[join.column]) === String(left));
      if (!matches.length && ['LEFT','FULL'].includes(join.type)) return { ...record, [join.table]: null };
      return matches.map(row => ({ ...record, [join.table]: row }));
    }).flat();
  }
  for (const table of (spec.tables || []).slice(1)) if (!joinedTables.has(table) && tables[table]) records = records.flatMap(record => tables[table].map(row => ({...record,[table]:row})));
  const legacy = spec.filters?.length ? {type:'group',logic:spec.filterLogic||'AND',children:spec.filters.map(f=>({type:'condition',...f}))} : null;
  const tree = spec.where && legacy ? {type:'group',logic:'AND',children:[spec.where,legacy]} : (spec.where || legacy);
  if (tree) records = records.filter(record => evalTree(tree, record, base));
  const groupFields = spec.groupBy || [];
  let rows;
  if (groupFields.length || (spec.selections || []).some(x => typeof x === 'object')) {
    const groups = new Map();
    for (const record of records) {
      const key = JSON.stringify(groupFields.map(f => { const [t,c]=f.includes('.')?f.split('.'): [base,f]; return record[t]?.[c]; }));
      if (!groups.has(key)) groups.set(key, []); groups.get(key).push(record);
    }
    rows = [...groups.values()].map(group => {
      const out = {};
      for (const f of groupFields) { const [t,c]=f.includes('.')?f.split('.'): [base,f]; out[f]=group[0][t]?.[c] ?? null; }
      for (const sel of spec.selections || []) if (typeof sel === 'object') {
        const values = group.map(r => { if(sel.field==='*') return 1; const [t,c]=sel.field.includes('.')?sel.field.split('.'): [base,sel.field]; return r[t]?.[c]; }).filter(v=>v!=null);
        let value = sel.fn==='COUNT'?values.length:sel.fn==='SUM'?values.reduce((a,b)=>a+Number(b||0),0):sel.fn==='AVG'?(values.reduce((a,b)=>a+Number(b||0),0)/(values.length||1)):sel.fn==='MIN'?Math.min(...values.map(Number)):Math.max(...values.map(Number));
        out[sel.alias || `${sel.fn}(${sel.field})`] = value;
      }
      return out;
    });
    if (spec.having?.length) rows = rows.filter(row => (spec.havingLogic==='OR' ? spec.having.some(h=>testHaving(h,row)) : spec.having.every(h=>testHaving(h,row))));
  } else {
    const selected = spec.selections?.length ? spec.selections : (spec.columns?.length ? spec.columns : [`${base}.*`]);
    rows = records.map(record => { const out={}; for(const item of selected){ if(typeof item==='object')continue; const [table,col]=item.includes('.')?item.split('.'): [base,item]; if(col==='*')Object.assign(out,record[table]||{});else out[item]=record[table]?.[col]??null;} return out; });
  }
  if (spec.distinct) rows=rows.filter((r,i,a)=>a.findIndex(x=>JSON.stringify(x)===JSON.stringify(r))===i);
  const sorts=spec.orderBys?.length?spec.orderBys:(spec.orderBy?[{field:spec.orderBy,direction:spec.order}]:[]);
  if(sorts.length) rows.sort((a,b)=>{for(const o of sorts){const key=o.field;const result=String(a[key]??'').localeCompare(String(b[key]??''),undefined,{numeric:true});if(result)return result*(o.direction==='DESC'?-1:1);}return 0;});
  const offset=Math.max(0,Number(spec.offset||0));return rows.slice(offset,offset+Math.min(Number(spec.limit||100),10000));
}
function testHaving(h,row){const key=h.alias||`${h.fn}(${h.field})`;const a=Number(row[key]);const b=Number(h.value);switch(h.operator){case '=':return a===b;case '!=':case '<>':return a!==b;case '>':return a>b;case '>=':return a>=b;case '<':return a<b;case '<=':return a<=b;default:return false;}}
