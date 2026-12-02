
async function createStudent(req, res, next) {
 try {
  const b = req.body || {};

  if (!b.studentId || !b.firstName || !b.lastName || !b.department || !b.yearLevel) {
   return res.status(400).json({
    status: "error",
    message: "Student ID, first name, last name, department, and year level are required."
   });
  }

  const studentId = String(b.studentId).trim();

  if (!/^\d{2}-\d{3}$/.test(studentId)) {
   return res.status(400).json({
    status: "error",
    message: "Invalid Student ID format. Use YY-NNN (example: 24-001)."
   });
  }

  if (b.enrollmentStatus && !allowedStatus.includes(b.enrollmentStatus)) {
   return res.status(400).json({
    status: "error",
    message: "Invalid enrollment status."
   });
  }

  const course = clean(b.course);

  const c = course
   ? await db.query("SELECT id FROM courses WHERE course_code=$1", [course])
   : { rows: [] };

  if (course && !c.rowCount) {
   return res.status(400).json({
    status: "error",
    message: "Course code does not exist. Create the course first."
   });
  }

  const r = await db.query(
   `INSERT INTO students
    (student_id,first_name,middle_name,last_name,email,contact_number,gender,course_id,year_level,year_block,department,enrollment_status)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    RETURNING student_id`,
   [
    studentId,
    b.firstName.trim(),
    clean(b.middleName),
    b.lastName.trim(),
    clean(b.email),
    clean(b.contactNumber),
    clean(b.gender),
    c.rows[0]?.id || null,
    Number(b.yearLevel),
    clean(b.yearBlock),
    b.department.trim(),
    b.enrollmentStatus || "Enrolled"
   ]
  );

  const detail = await db.query(
   `SELECT student_id,first_name,middle_name,last_name,year_level,department,enrollment_status
    FROM students WHERE student_id=$1`,
   [r.rows[0].student_id]
  );

  const x = detail.rows[0];

  res.status(201).json({
   status: "success",
   message: "Student created successfully.",
   data: {
    studentId: x.student_id,
    firstName: x.first_name,
    middleName: x.middle_name,
    lastName: x.last_name,
    name: fullName(x),
    yearLevel: x.year_level,
    department: x.department,
    enrollmentStatus: x.enrollment_status
   }
  });
 } catch (e) {
  if (e.code === "23505") {
   return res.status(409).json({
    status: "error",
    message: "Student ID or another unique field already exists."
   });
  }

  next(e);
 }
}
