// Seeds 2 classes, 15 made-up children each, and 30 school days (weekdays)
// of attendance ending yesterday. Today is left empty so it can be marked.
// Running it twice does nothing the second time.
const { createDatabase } = require('./index');
const { attendance, children, classes } = require('./schema');
const { toDateString } = require('../src/utils/dates');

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

// Made-up teacher for each class.
const TEACHERS = {
  'Sunflower Room': 'Priya Desai',
  'Rainbow Room': 'Sunita Rao',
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
  if (db.$count(classes).sync() > 0) {
    console.log('Database already has data. Skipping seed.');
    return;
  }

  const days = pastWeekdays(SCHOOL_DAYS);

  // One transaction: either all the sample data is added, or none of it.
  db.transaction((tx) => {
    let childIndex = 0;
    for (const [className, childNames] of Object.entries(CLASSES)) {
      const cls = tx
        .insert(classes)
        .values({ name: className, teacherName: TEACHERS[className] })
        .returning()
        .get();

      for (const childName of childNames) {
        const child = tx.insert(children).values({ name: childName, classId: cls.id }).returning().get();
        const marked = days
          .map((date, dayIndex) => ({ childId: child.id, date, status: statusFor(childIndex, dayIndex) }))
          .filter((row) => row.status !== null);
        tx.insert(attendance).values(marked).run();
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