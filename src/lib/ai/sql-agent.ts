/**
 * SQL Agent for Natural Language to SQL
 *
 * Converts natural language questions to SQL queries using LLM.
 * Executes queries safely with Prisma and returns formatted results.
 *
 * Supports multiple providers: OpenAI, Anthropic, Google, Mistral
 */

import { prisma } from '@/lib/db/prisma';
import { generateText } from 'ai';
import { getLanguageModel, type ProviderConfig } from './providers';

// ============================================================================
// Database Schema Description for LLM
// ============================================================================

const DATABASE_SCHEMA = `
## Database Schema (PostgreSQL - use double quotes for column names!)

### patients (table name: patients)
Columns (USE QUOTES like "columnName"):
- "id" (string), "firstName" (string), "lastName" (string), "email" (string), "phone" (string)
- "dateOfBirth" (date), "gender" (string), "address" (string), "bloodGroup" (string)
- "emergencyContact" (string), "emergencyPhone" (string)
- "medicalHistory" (text), "allergies" (text), "currentMedications" (text), "previousDiagnosis" (text)
- "psychiatristId" (string), "notes" (text), "isActive" (boolean), "createdAt" (timestamp), "updatedAt" (timestamp)

### appointments (table name: appointments)
Columns:
- "id" (string), "patientId" (string), "psychiatristId" (string), "scheduledAt" (timestamp), "duration" (int)
- "type" (enum: 'IN_PERSON', 'VIDEO_CALL', 'PHONE_CALL', 'FOLLOW_UP', 'EMERGENCY')
- "status" (enum: 'SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW')
- "fee" (decimal), "paymentStatus" (string), "reasonForVisit" (text), "notes" (text)
- "createdAt" (timestamp), "updatedAt" (timestamp), "cancelledAt" (timestamp), "cancelReason" (text)

### consultations (table name: consultations)
Columns:
- "id" (string), "appointmentId" (string), "patientId" (string), "psychiatristId" (string)
- "mode" (enum: 'IN_PERSON', 'VIDEO_CALL', 'AUDIO_CALL')
- "status" (enum: 'NOT_STARTED', 'IN_PROGRESS', 'RECORDING', 'PROCESSING', 'COMPLETED', 'FAILED')
- "startedAt" (timestamp), "endedAt" (timestamp), "audioUrl" (string), "audioDuration" (int), "notes" (text)
- "createdAt" (timestamp), "updatedAt" (timestamp)

### consultation_summaries (table name: consultation_summaries)
Columns:
- "id" (string), "consultationId" (string), "chiefComplaint" (text), "summary" (text), "keywords" (array)
- "diagnosis" (text), "treatment" (text), "medications" (text), "followUpNotes" (text), "nextSteps" (text)
- "generatedAt" (timestamp), "editedAt" (timestamp), "createdAt" (timestamp)

### payments (table name: payments)
Columns:
- "id" (string), "appointmentId" (string), "amount" (decimal), "currency" (string)
- "method" (enum: 'RAZORPAY', 'CASH', 'UPI', 'CARD', 'OTHER')
- "status" (enum: 'PENDING', 'PAID', 'WAIVED', 'REFUNDED')
- "paidAt" (timestamp), "createdAt" (timestamp)

## CRITICAL SQL RULES:
1. ALWAYS quote column names with double quotes: "patientId" NOT patientId
2. Example JOIN: patients p JOIN appointments a ON p."id" = a."patientId"
3. Example WHERE: WHERE a."psychiatristId" = 'xxx' AND a."status" = 'NO_SHOW'
4. Example SELECT: SELECT p."firstName" || ' ' || p."lastName" AS name
5. PostgreSQL uses single quotes for strings: 'value' not "value"
`;

// ============================================================================
// SQL Generation Prompt
// ============================================================================

function buildSqlPrompt(question: string, psychiatristId: string): string {
  return `You are a PostgreSQL expert. Generate a SQL query for a psychiatry practice database.

${DATABASE_SCHEMA}

COMMON QUERY PATTERNS:

1. Count patients:
SELECT COUNT(*) as count FROM patients WHERE "psychiatristId" = '${psychiatristId}'

2. List patients who didn't show up (NO_SHOW):
SELECT p."firstName" || ' ' || p."lastName" as name, a."scheduledAt"
FROM patients p
JOIN appointments a ON p."id" = a."patientId"
WHERE a."psychiatristId" = '${psychiatristId}' AND a."status" = 'NO_SHOW'

3. Appointments on a specific date:
SELECT p."firstName" || ' ' || p."lastName" as name, a."scheduledAt", a."status"
FROM appointments a
JOIN patients p ON a."patientId" = p."id"
WHERE a."psychiatristId" = '${psychiatristId}' AND DATE(a."scheduledAt") = '2026-01-17'

4. Total revenue:
SELECT SUM(amount) as total FROM payments pay
JOIN appointments a ON pay."appointmentId" = a."id"
WHERE a."psychiatristId" = '${psychiatristId}' AND pay."status" = 'PAID'

5. Recent consultations:
SELECT p."firstName" || ' ' || p."lastName" as name, c."startedAt", cs."chiefComplaint"
FROM consultations c
JOIN patients p ON c."patientId" = p."id"
LEFT JOIN consultation_summaries cs ON cs."consultationId" = c."id"
WHERE c."psychiatristId" = '${psychiatristId}'
ORDER BY c."startedAt" DESC LIMIT 10

RULES:
1. ALWAYS use double quotes for column names: "patientId" not patientId
2. ALWAYS filter by "psychiatristId" = '${psychiatristId}' for data isolation
3. Return ONLY the SQL query, no markdown, no explanation
4. Status values: 'NO_SHOW', 'CANCELLED', 'COMPLETED', 'SCHEDULED', 'CONFIRMED'
5. LIMIT results to 100 unless counting/aggregating

NATURAL LANGUAGE MAPPINGS:
- "didn't show up" / "no show" / "missed" → "status" = 'NO_SHOW'
- "cancelled" → "status" = 'CANCELLED'
- "completed" / "visited" / "came" / "attended" → "status" = 'COMPLETED'
- "upcoming" / "scheduled" / "future" → "status" IN ('SCHEDULED', 'CONFIRMED')
- "how many" / "count" / "total number" → Use COUNT(*)
- "revenue" / "earned" / "income" → SUM of payments with status = 'PAID'

If the question is NOT about database data (e.g., general questions, greetings), respond with exactly: NOT_A_DATABASE_QUERY

QUESTION: ${question}

SQL:`;
}

// ============================================================================
// SQL Validation & Safety
// ============================================================================

const FORBIDDEN_KEYWORDS = [
  'DROP', 'DELETE', 'TRUNCATE', 'UPDATE', 'INSERT', 'ALTER', 'CREATE',
  'GRANT', 'REVOKE', 'EXEC', 'EXECUTE', '--', ';--', '/*',
  'xp_', 'sp_', 'INTO OUTFILE', 'INTO DUMPFILE', 'LOAD_FILE'
];

function validateSql(sql: string, psychiatristId: string): { valid: boolean; error?: string; fixedSql?: string } {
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

  // Check if psychiatristId is present for data isolation
  let fixedSql = sql;
  if (!sql.includes(psychiatristId)) {
    console.warn('[SQL Agent] psychiatristId missing, attempting to inject');

    // Try to add WHERE clause or AND clause
    if (upperSql.includes('WHERE')) {
      // Find the position after WHERE and add as first condition
      fixedSql = sql.replace(/WHERE\s+/i, `WHERE "psychiatristId" = '${psychiatristId}' AND `);
    } else {
      // Add WHERE clause before ORDER BY, GROUP BY, LIMIT, or end
      const insertPoint = sql.search(/\s+(ORDER|GROUP|LIMIT|$)/i);
      if (insertPoint > 0) {
        fixedSql = sql.slice(0, insertPoint) + ` WHERE "psychiatristId" = '${psychiatristId}'` + sql.slice(insertPoint);
      }
    }
  }

  return { valid: true, fixedSql: fixedSql !== sql ? fixedSql : undefined };
}

// ============================================================================
// SQL Execution
// ============================================================================

async function executeSql(sql: string): Promise<{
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
    console.error('[SQL Agent] Execution error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Query execution failed',
    };
  }
}

// ============================================================================
// Result Formatting
// ============================================================================

function formatResultsForLLM(results: Record<string, unknown>[], question: string): string {
  if (results.length === 0) {
    return 'No results found for this query.';
  }

  // For count queries
  if (results.length === 1 && Object.keys(results[0]).length === 1) {
    const key = Object.keys(results[0])[0];
    const value = results[0][key];
    if (key.toLowerCase().includes('count') || key.toLowerCase() === 'total' || typeof value === 'bigint' || typeof value === 'number') {
      return `Result: ${value}`;
    }
  }

  // For sum/aggregate queries
  if (results.length === 1) {
    const row = results[0];
    const keys = Object.keys(row);
    if (keys.every(k => k.toLowerCase().includes('sum') || k.toLowerCase().includes('total') || k.toLowerCase().includes('avg') || k.toLowerCase().includes('count'))) {
      return keys.map(k => `${k}: ${row[k]}`).join('\n');
    }
  }

  // Format as a readable list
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
          hour: '2-digit',
          minute: '2-digit',
        });
      }

      // Format BigInt
      if (typeof value === 'bigint') {
        value = value.toString();
      }

      // Format column name for display
      const colName = col
        .replace(/_/g, ' ')
        .replace(/([A-Z])/g, ' $1')
        .trim();

      return `${colName}: ${value ?? 'N/A'}`;
    });
    output += parts.join(' | ') + '\n';
  });

  return output;
}

// ============================================================================
// Main Query Function
// ============================================================================

export interface SqlAgentResult {
  success: boolean;
  answer: string;
  sql?: string;
  error?: string;
}

export async function queryWithSqlAgent(
  question: string,
  psychiatristId: string,
  providerConfig: ProviderConfig
): Promise<SqlAgentResult> {
  try {
    // 1. Generate SQL from the question using LLM
    const model = getLanguageModel(providerConfig);
    const prompt = buildSqlPrompt(question, psychiatristId);

    console.log('[SQL Agent] Generating SQL for:', question);

    const result = await generateText({
      model,
      prompt,
      temperature: 0,
    });

    const rawResponse = result.text.trim();
    console.log('[SQL Agent] LLM response:', rawResponse.substring(0, 200));

    // Check if LLM determined this is not a database query
    if (rawResponse.includes('NOT_A_DATABASE_QUERY')) {
      return {
        success: false,
        answer: '',
        error: 'Not a database query',
      };
    }

    // 2. Clean up the SQL
    let sql = rawResponse
      .replace(/```sql\n?/gi, '')
      .replace(/```\n?/g, '')
      .trim();

    // Remove any leading explanation text if present
    if (sql.toLowerCase().includes('select') && !sql.toLowerCase().startsWith('select')) {
      const selectIndex = sql.toLowerCase().indexOf('select');
      sql = sql.substring(selectIndex);
    }

    console.log('[SQL Agent] Cleaned SQL:', sql);

    // 3. Validate SQL for security
    const validation = validateSql(sql, psychiatristId);

    if (!validation.valid) {
      console.warn('[SQL Agent] Validation failed:', validation.error);
      return {
        success: false,
        answer: '',
        sql,
        error: validation.error,
      };
    }

    // Use fixed SQL if psychiatristId was injected
    const finalSql = validation.fixedSql || sql;
    if (validation.fixedSql) {
      console.log('[SQL Agent] Fixed SQL:', finalSql);
    }

    // 4. Execute the query
    const execResult = await executeSql(finalSql);

    if (!execResult.success) {
      console.warn('[SQL Agent] Execution failed:', execResult.error);

      // Try to self-correct once
      const correctionPrompt = `The following SQL query failed with error: ${execResult.error}

Original SQL: ${finalSql}

Please fix the SQL query. Common issues:
- Column names must be in double quotes: "columnName"
- String values must be in single quotes: 'value'
- Make sure all referenced columns exist in the schema

Return ONLY the corrected SQL query, nothing else.`;

      const correctionResult = await generateText({
        model,
        prompt: correctionPrompt,
        temperature: 0,
      });

      const correctedSql = correctionResult.text
        .replace(/```sql\n?/gi, '')
        .replace(/```\n?/g, '')
        .trim();

      console.log('[SQL Agent] Attempting corrected SQL:', correctedSql);

      const retryResult = await executeSql(correctedSql);

      if (!retryResult.success) {
        return {
          success: false,
          answer: '',
          sql: correctedSql,
          error: retryResult.error,
        };
      }

      // Format the retry results
      const answer = formatResultsForLLM(retryResult.data || [], question);
      return {
        success: true,
        answer,
        sql: correctedSql,
      };
    }

    // 5. Format the results
    const answer = formatResultsForLLM(execResult.data || [], question);

    console.log('[SQL Agent] Success, rows:', execResult.rowCount);

    return {
      success: true,
      answer,
      sql: finalSql,
    };
  } catch (error) {
    console.error('[SQL Agent] Error:', error);
    return {
      success: false,
      answer: '',
      error: error instanceof Error ? error.message : 'SQL Agent failed',
    };
  }
}

// Alias for backward compatibility
export const simpleQuery = queryWithSqlAgent;
