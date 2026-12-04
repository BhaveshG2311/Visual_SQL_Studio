# Visual SQL Studio

A full-stack visual SQL learning and query-building workspace. Build parameterized MySQL SELECT queries from tables, fields, nested filters, joins, aggregates and sorting rules, then inspect the generated SQL and run it against a demo dataset or a connected MySQL database.

## Current feature set

### Visual query designer
- Select multiple tables and columns; unjoined selected tables are represented as CROSS JOINs.
- INNER, LEFT, RIGHT and CROSS JOIN support. Join conditions are schema-validated.
- WHERE filters with `=`, comparisons, `LIKE` / `NOT LIKE`, `IN` / `NOT IN`, `BETWEEN` / `NOT BETWEEN`, `IS NULL` and `IS NOT NULL`.
- Recursive nested AND/OR condition groups (for example `(city = 'Mumbai' OR city = 'Pune') AND admission_year >= 2024`).
- DISTINCT, multiple GROUP BY fields, COUNT/SUM/AVG/MIN/MAX projections with aliases, HAVING conditions and AND/OR HAVING logic.
- Multiple ORDER BY rules, LIMIT and OFFSET.
- Generated, formatted SQL preview, copy action and plain-English query summary.
- Query execution plan endpoint (real MySQL EXPLAIN when connected; illustrative plan in demo mode).

### Database and results
- MySQL connection form and schema introspection using INFORMATION_SCHEMA.
- Demo college database with students, subjects and enrollments.
- Schema explorer showing columns, types, primary/foreign-key metadata and relationships.
- Result grid, execution duration, row count, CSV/JSON export.
- Browser-local query history.
- Natural-language starter interpreter for a small set of demo-style requests. It is intentionally labelled as a starter, not a general-purpose AI model.
- Responsive dark/light interface.

### Safety design
- Table and column identifiers are validated against the connected schema and quoted.
- Filter values use prepared-statement placeholders.
- The visual execution path only compiles SELECT queries; it does not expose arbitrary SQL execution or schema mutation.
- Use a dedicated least-privilege, read-only MySQL account. Do not expose a database directly to the public internet.

## Requirements
- Node.js 18+
- MySQL 8+ (optional if using Demo Mode)

## Run locally

Terminal 1:
```bash
cd server
cp .env.example .env
npm install
npm run dev
```

Terminal 2:
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

## Demo database
Import `server/database/demo.sql` into MySQL if you want to connect the sample schema, or simply use Demo Mode in the app. Demo Mode does not require a MySQL server.

## Tests
```bash
cd server
npm test
```

The compiler tests cover nested AND/OR, prepared parameters, JOIN, GROUP BY, HAVING, multiple sorting rules, pagination, aggregates and invalid identifiers/operators.

## Environment
The server reads optional settings from `server/.env`. See `.env.example`. The connection dialog uses the credentials for the active in-memory connection; credentials are not persisted in browser local storage.

## Important scope notes
- This release targets MySQL. PostgreSQL/SQLite dialect adapters are not included yet.
- MySQL does not implement `FULL OUTER JOIN` natively; use a UNION-based pattern if you need that behavior.
- Recursive nested filters, aggregates, HAVING and multi-column sorting are supported. The current visual interface does not yet provide visual builders for CTEs, window functions, correlated subqueries, UNION/INTERSECT/EXCEPT, CASE expressions, DML or DDL. Those are intentionally outside the read-only visual query execution scope.
- Query history is stored in the current browser only. It is not cloud-synced or user-account based.
- The natural-language helper is a lightweight rule-based starter, not an LLM integration.
- Before production deployment, add authentication, authorization, TLS, connection secret management, rate limits, audit logs, query timeouts, per-user connection isolation, and security review. Do not deploy the local development configuration as-is.
