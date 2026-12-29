// Every zod schema for what comes in from outside: params, queries and bodies.
// Every check has its own plain-English message (zod's defaults are too technical).
const { z } = require('zod');
const { BadRequestError } = require('../errors');
const { isRealDate } = require('../utils/dates');

const STATUSES = ['Present', 'Absent', 'On leave'];

const CLASS_ID_MESSAGE = 'classId must be a positive whole number';
const DATE_MESSAGE = 'date must be a real date in YYYY-MM-DD format';
const MONTH_MESSAGE = 'month must be in YYYY-MM format';

const classIdSchema = z.coerce
  .number({ message: CLASS_ID_MESSAGE })
  .int(CLASS_ID_MESSAGE)
  .positive(CLASS_ID_MESSAGE);

const dateSchema = z.string({ message: DATE_MESSAGE }).refine(isRealDate, DATE_MESSAGE);

const monthSchema = z
  .string({ message: MONTH_MESSAGE })
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, MONTH_MESSAGE);

// Body of PUT /api/classes/:classId/attendance
const saveAttendanceSchema = z.object({
  date: z
    .string({ message: 'date is required, in YYYY-MM-DD format' })
    .refine(isRealDate, DATE_MESSAGE),
  records: z
    .array(
      z.object(
        {
          childId: z
            .number({ message: 'childId must be a number' })
            .int('childId must be a whole number')
            .positive('childId must be a positive whole number'),
          status: z.enum(STATUSES, { message: `status must be one of: ${STATUSES.join(', ')}` }),
        },
        { message: 'each record must look like { childId, status }' }
      ),
      { message: 'records must be a list of { childId, status }' }
    )
    .min(1, 'records must contain at least one child'),
});

// Returns the checked value, or throws a 400 with the first problem.
function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestError(result.error.issues[0].message);
  return result.data;
}

// Turns an issue from saveAttendanceSchema into a message naming the child.
function describeSaveIssue(issue, body) {
  const [field, index] = issue.path;
  if (field === 'records' && typeof index === 'number') {
    const childId = body.records[index]?.childId;
    const who = childId !== undefined ? `child ${childId}` : `record ${index + 1}`;
    return `${who}: ${issue.message}`;
  }
  return issue.message;
}

module.exports = {
  classIdSchema,
  dateSchema,
  monthSchema,
  saveAttendanceSchema,
  parse,
  describeSaveIssue,
};
