/**
 * Text-to-SQL Engine
 *
 * Converts natural language questions to SQL queries.
 * Enables the LLM to answer ANY database question dynamically.
 */

import { prisma } from '@/lib/db/prisma';

// ============================================================================
// Database Schema Description for LLM
// ============================================================================

export const DATABASE_SCHEMA = `
## Database Schema (PostgreSQL - use double quotes for column names!)

### patients (table name: patients)
Columns (USE QUOTES like "columnName"):
- "id", "firstName", "lastName", "email", "phone", "dateOfBirth", "gender"
- "address", "bloodGroup", "emergencyContact", "emergencyPhone"
- "medicalHistory", "allergies", "currentMedications", "previousDiagnosis"
- "psychiatristId", "notes", "isActive", "createdAt", "updatedAt"

### appointments (table name: appointments)
Columns:
- "id", "patientId", "psychiatristId", "scheduledAt", "duration"
- "type" (values: 'IN_PERSON', 'TELEMEDICINE')
- "status" (values: 'SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW')
- "fee", "paymentStatus", "reasonForVisit", "notes"
- "createdAt", "updatedAt", "cancelledAt", "cancelReason"

### consultations (table name: consultations)
Columns:
- "id", "appointmentId", "patientId", "psychiatristId"
- "mode" (values: 'IN_PERSON', 'VIDEO_CALL', 'AUDIO_CALL')
- "status" (values: 'NOT_STARTED', 'IN_PROGRESS', 'RECORDING', 'PROCESSING', 'COMPLETED', 'FAILED')
- "startedAt", "endedAt", "audioUrl", "audioDuration", "notes", "createdAt", "updatedAt"

### consultation_summaries (table name: consultation_summaries)
Columns:
- "id", "consultationId", "chiefComplaint", "summary", "keywords"
- "diagnosis", "treatment", "medications", "followUpNotes", "nextSteps"
- "generatedAt", "editedAt", "createdAt"

### payments (table name: payments)
Columns:
- "id", "appointmentId", "amount", "currency"
- "method" (values: 'RAZORPAY', 'CASH', 'UPI', 'CARD', 'OTHER')
- "status" (values: 'PENDING', 'PAID', 'WAIVED', 'REFUNDED')
- "paidAt", "createdAt"

## CRITICAL SQL RULES:
1. ALWAYS quote column names with double quotes: "patientId" NOT patientId
2. Example JOIN: patients p JOIN appointments a ON p."id" = a."patientId"
3. Example WHERE: WHERE a."psychiatristId" = 'xxx' AND a."status" = 'NO_SHOW'
4. Example SELECT: SELECT p."firstName" || ' ' || p."lastName" AS name
`;

// ============================================================================
// SQL Generation Prompt
// ============================================================================

export function buildSqlPrompt(question: string, psychiatristId: string): string {
  return `You are a PostgreSQL expert. Generate a SQL query for a psychiatry practice database.

${DATABASE_SCHEMA}

EXAMPLES OF CORRECT QUERIES:

1. Count all patients:
SELECT COUNT(*) as count FROM patients WHERE "psychiatristId" = '${psychiatristId}'

2. List patients who didn't show up:
SELECT p."firstName" || ' ' || p."lastName" as name, a."scheduledAt"
FROM patients p
JOIN appointments a ON p."id" = a."patientId"
WHERE a."psychiatristId" = '${psychiatristId}' AND a."status" = 'NO_SHOW'

3. Appointments on a specific date:
SELECT p."firstName" || ' ' || p."lastName" as name, a."scheduledAt", a."status"
FROM appointments a
JOIN patients p ON a."patientId" = p."id"
WHERE a."psychiatristId" = '${psychiatristId}' AND DATE(a."scheduledAt") = '2026-07-10'

4. Total revenue:
SELECT SUM(amount) as total FROM payments WHERE "status" = 'PAID'

RULES:
1. ALWAYS use double quotes for column names: "patientId" not patientId
2. ALWAYS filter by "psychiatristId" = '${psychiatristId}'
3. Return ONLY the SQL, no markdown, no explanation
4. Status values: 'NO_SHOW', 'CANCELLED', 'COMPLETED', 'SCHEDULED', 'CONFIRMED'

If not a database question, respond: NOT_A_DATABASE_QUERY

QUESTION: ${question}

SQL:`;
}

// ============================================================================
// SQL Validation & Safety
// ============================================================================

const FORBIDDEN_KEYWORDS = [
  'DROP', 'DELETE', 'TRUNCATE', 'UPDATE', 'INSERT', 'ALTER', 'CREATE',
  'GRANT', 'REVOKE', 'EXEC', 'EXECUTE', 'UNION', '--', ';--', '/*',
  'xp_', 'sp_', 'INTO OUTFILE', 'INTO DUMPFILE', 'LOAD_FILE'
];

export function validateSql(sql: string, psychiatristId: string): { valid: boolean; error?: string; fixedSql?: string } {
  const upperSql = sql.toUpperCase();

  // Check for forbidden keywords
  for (const keyword of FORBIDDEN_KEYWORDS) {
    if (upperSql.includes(keyword.toUpperCase())) {
      return { valid: false, error: `Forbidden operation: ${keyword}` };
    }
  }

  // Must be a SELECT query
  if (!upperSql.trim().startsWith('SELECT')) {
    return { valid: false, error: 'Only SELECT queries are allowed' };
  }

  // Check for multiple statements
  const statements = sql.split(';').filter(s => s.trim().length > 0);
  if (statements.length > 1) {
    return { valid: false, error: 'Multiple statements not allowed' };
  }

  // If psychiatristId is missing, try to inject it
  // This handles cases where LLM forgot to add the filter
  let fixedSql = sql;
  if (!sql.includes(psychiatristId)) {
    console.warn('[validateSql] psychiatristId missing, attempting to inject');
    // Try to add WHERE clause or AND clause
    if (upperSql.includes('WHERE')) {
      // Add as AND condition
      fixedSql = sql.replace(/WHERE/i, `WHERE a."psychiatristId" = '${psychiatristId}' AND `);
    } else if (upperSql.includes('FROM')) {
      // Add WHERE clause before any ORDER BY, GROUP BY, or LIMIT
      const insertPoint = sql.search(/\s+(ORDER|GROUP|LIMIT|$)/i);
      if (insertPoint > 0) {
        fixedSql = sql.slice(0, insertPoint) + ` WHERE a."psychiatristId" = '${psychiatristId}'` + sql.slice(insertPoint);
      }
    }
  }

  return { valid: true, fixedSql: fixedSql !== sql ? fixedSql : undefined };
}

// ============================================================================
// SQL Execution
// ============================================================================

export async function executeSql(sql: string): Promise<{
  success: boolean;
  data?: Record<string, unknown>[];
  error?: string;
  rowCount?: number;
}> {
  try {
    const results = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(sql);

    return {
      success: true,
      data: results,
      rowCount: results.length,
    };
  } catch (error) {
    console.error('SQL execution error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Query execution failed',
    };
  }
}

// ============================================================================
// Result Formatting
// ============================================================================

export function formatResultsForLLM(
  results: Record<string, unknown>[],
  question: string
): string {
  if (results.length === 0) {
    return 'No results found for this query.';
  }

  // For count queries
  if (results.length === 1 && Object.keys(results[0]).length === 1) {
    const key = Object.keys(results[0])[0];
    const value = results[0][key];
    if (key.toLowerCase().includes('count') || typeof value === 'bigint' || typeof value === 'number') {
      return `Count: ${value}`;
    }
  }

  // Format as a readable table/list
  const columns = Object.keys(results[0]);

  let output = `Found ${results.length} result(s):\n\n`;

  results.forEach((row, index) => {
    output += `${index + 1}. `;
    const parts = columns.map(col => {
      let value = row[col];

      // Format dates
      if (value instanceof Date) {
        value = value.toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      }

      // Format column name
      const colName = col
        .replace(/_/g, ' ')
        .replace(/([A-Z])/g, ' $1')
        .trim();

      return `${colName}: ${value}`;
    });
    output += parts.join(' | ') + '\n';
  });

  return output;
}

// ============================================================================
// Main Query Function
// ============================================================================

export interface QueryResult {
  success: boolean;
  answer?: string;
  sql?: string;
  data?: Record<string, unknown>[];
  error?: string;
}

export async function queryDatabase(
  question: string,
  psychiatristId: string,
  generateSql: (prompt: string) => Promise<string>
): Promise<QueryResult> {
  try {
    // 1. Generate SQL from question
    const prompt = buildSqlPrompt(question, psychiatristId);
    let sql = await generateSql(prompt);

    // Clean up the SQL (remove markdown code blocks if present)
    sql = sql.replace(/```sql\n?/gi, '').replace(/```\n?/g, '').trim();

    // 2. Validate SQL
    const validation = validateSql(sql, psychiatristId);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error,
        sql,
      };
    }

    // 3. Execute SQL
    const result = await executeSql(sql);
    if (!result.success) {
      return {
        success: false,
        error: result.error,
        sql,
      };
    }

    // 4. Format results
    const formattedAnswer = formatResultsForLLM(result.data || [], question);

    return {
      success: true,
      answer: formattedAnswer,
      sql,
      data: result.data,
    };
  } catch (error) {
    console.error('Query database error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to process query',
    };
  }
}

// ============================================================================
// Check if LLM response is a valid SQL query
// ============================================================================

export function isValidSqlResponse(response: string): boolean {
  const cleaned = response
    .replace(/```sql\n?/gi, '')
    .replace(/```\n?/g, '')
    .trim()
    .toUpperCase();

  // Check if it starts with SELECT (a valid query)
  if (cleaned.startsWith('SELECT')) {
    return true;
  }

  // Check if LLM said it can't generate SQL (common responses)
  const cantDoPatterns = [
    /I cannot/i,
    /I can't/i,
    /I'm not able/i,
    /not a database/i,
    /doesn't require/i,
    /no sql needed/i,
    /NOT_A_QUERY/i,
  ];

  return !cantDoPatterns.some(p => p.test(response));
}
