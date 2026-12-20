// Seeds 2 classes, 15 made-up children each, and 30 school days (weekdays)
// of attendance ending yesterday. Today is left empty so it can be marked.
// Running it twice does nothing the second time.
const { createDatabase, transaction } = require('./index');
const { toDateString } = require('../src/dates');

const CLASSES = {
  // Made-up names: common Indian first names paired with common surnames.
  'Sunflower Room': [
    'Aarav Sharma', 'Ananya Iyer', 'Vihaan Reddy', 'Diya Kulkarni', 'Arjun Nair',
    'Saanvi Patel', 'Kabir Menon', 'Ishita Banerjee', 'Reyansh Gupta', 'Meera Joshi',
    'Advait Rao', 'Kavya Pillai', 'Dhruv Malhotra', 'Aadhya Deshmukh', 'Rohan Chatterjee',
  ],
  'Rainbow Room': [
    'Vivaan Kapoor', 'Myra Hegde', 'Ayaan Siddiqui', 'Navya Bhat', 'Krish Agarwal',
    'Tara Choudhury', 'Atharv Shetty', 'Riya Saxena', 'Shaurya Verma', 'Anika Krishnan',
    'Ishaan Mehta', 'Pari Naidu', 'Aryan Sinha', 'Zoya Khan', 'Yash Kamath',
  ],
};

const SCHOOL_DAYS = 30;

// The last `count` weekdays before today, oldest first.
function pastWeekdays(count) {
  const days = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() - 1); // start from yesterday
  while (days.length < count) {
    const weekday = cursor.getDay(); // 0 = Sunday, 6 = Saturday
    if (weekday !== 0 && weekday !== 6) days.push(toDateString(cursor));
    cursor.setDate(cursor.getDate() - 1);
  }
  return days.reverse();
}

// A fixed pattern instead of Math.random(), so every run produces the same data.
// About 75% present, some absent, some on leave, and a few days left unmarked
// so the summary shows that unmarked days are not counted as absent (rule 5).
function statusFor(childIndex, dayIndex) {
  const n = (childIndex * 7 + dayIndex * 13) % 20;
  if (n < 15) return 'Present';
  if (n < 17) return 'Absent';
  if (n < 19) return 'On leave';
  return null; // not marked
}

function seed(db) {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM classes').get();
  if (count > 0) {
    console.log('Database already has data. Skipping seed.');
    return;
  }

  const insertClass = db.prepare('INSERT INTO classes (name) VALUES (?)');
  const insertChild = db.prepare('INSERT INTO children (name, class_id) VALUES (?, ?)');
  const insertAttendance = db.prepare(
    'INSERT INTO attendance (child_id, date, status) VALUES (?, ?, ?)'
  );
  const days = pastWeekdays(SCHOOL_DAYS);

  transaction(db, () => {
    let childIndex = 0;
    for (const [className, childNames] of Object.entries(CLASSES)) {
      const classId = insertClass.run(className).lastInsertRowid;
      for (const childName of childNames) {
        const childId = insertChild.run(childName, classId).lastInsertRowid;
        days.forEach((day, dayIndex) => {
          const status = statusFor(childIndex, dayIndex);
          if (status) insertAttendance.run(childId, day, status);
        });
        childIndex++;
      }
    }
  });

  console.log(`Seeded 2 classes, 30 children and ${SCHOOL_DAYS} school days (${days[0]} to ${days[days.length - 1]}).`);
}

if (require.main === module) {
  seed(createDatabase());
}

module.exports = { seed };