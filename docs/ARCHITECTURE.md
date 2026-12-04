# Architecture

```text
React + Vite client
  ├─ schema explorer and connection UI
  ├─ visual query designer (recursive filter groups)
  ├─ SQL preview / explanation / result grid
  └─ browser-local history
          │ JSON query specification
          ▼
Express API
  ├─ /api/connect, /api/schema, /api/status
  ├─ /api/compile (validated SQL + prepared parameters)
  ├─ /api/execute (visual SELECT execution)
  └─ /api/explain (MySQL EXPLAIN)
          │
          ▼
Query compiler
  ├─ schema-aware identifier validation
  ├─ recursive WHERE condition compiler
  ├─ JOIN and CROSS JOIN generation
  ├─ aggregate projection, GROUP BY and HAVING
  ├─ ORDER BY, LIMIT and OFFSET
  └─ prepared-statement values
          │
          ├─ Demo query engine
          └─ mysql2 connection pool
```

## Query specification

The client sends a structured JSON specification, not SQL text. For example:

```json
{
  "tables": ["students"],
  "columns": ["students.full_name", "students.city"],
  "where": {
    "type": "group",
    "logic": "AND",
    "children": [
      {
        "type": "group",
        "logic": "OR",
        "children": [
          {"type":"condition","field":"students.city","operator":"=","value":"Mumbai"},
          {"type":"condition","field":"students.city","operator":"=","value":"Pune"}
        ]
      },
      {"type":"condition","field":"students.admission_year","operator":">=","value":2024}
    ]
  },
  "limit": 100
}
```

The compiler validates every identifier against the introspected schema, quotes identifiers, and binds values using placeholders. SQL clauses are emitted in SQL grammar order. The API's visual execution route only accepts a generated SELECT specification.
