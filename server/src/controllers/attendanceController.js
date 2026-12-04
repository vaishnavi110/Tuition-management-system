const prisma = require('../prisma');
const { isSessionOwnerOrAdmin } = require('../middleware/authMiddleware');
const { SESSIONS } = require('./scheduleController');

// In-memory cache for fast UI response
let ATTENDANCE_RECORDS = {};

const authorizeAttendanceSession = async (reqUser, sessionId) => {
  try {
    const dbSession = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { teacher: true, student: true }
    });
    if (dbSession) {
      return isSessionOwnerOrAdmin(reqUser, dbSession)
        ? { allowed: true, dbSession }
        : { allowed: false, status: 403, error: 'Access forbidden: session belongs to another user.' };
    }
  } catch (err) {
    console.warn('Prisma authorizeAttendanceSession notice:', err.message);
  }

  const memSession = SESSIONS.find(s => s.id === sessionId);
  if (memSession && !isSessionOwnerOrAdmin(reqUser, memSession)) {
    return { allowed: false, status: 403, error: 'Access forbidden: session belongs to another user.' };
  }
  return { allowed: true };
};

// POST /api/attendance/join
// Records telemetry directly on Session when student or teacher clicks "Join Google Meet"
const recordJoin = async (req, res) => {
  const { sessionId } = req.body;
  const user = req.user;

  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required to record meeting link access.' });
  }

  const authCheck = await authorizeAttendanceSession(user, sessionId);
  if (!authCheck.allowed) {
    return res.status(authCheck.status).json({ error: authCheck.error });
  }

  const now = new Date();
  const timeFormatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const record = {
    sessionId,
    userId: user.id,
    userName: user.name,
    userRole: user.role,
    status: 'LINK_OPENED',
    linkOpenedAt: now.toISOString(),
    linkOpenedDisplay: timeFormatted,
    note: `Meeting link opened at ${timeFormatted}`
  };

  ATTENDANCE_RECORDS[sessionId] = record;

  // Persist directly to Session table in Render PostgreSQL
  try {
    const updateData = {};
    if (user.role === 'STUDENT') {
      updateData.studentLinkOpenedAt = now;
    } else {
      updateData.teacherLinkOpenedAt = now;
    }

    await prisma.session.update({
      where: { id: sessionId },
      data: updateData
    });
  } catch (err) {
    // If sessionId was an in-memory ID or session not found in DB, log cleanly
    console.warn('Prisma Session link-opened update notice:', err.message);
  }

  res.status(200).json({
    message: `Meeting link opened at ${timeFormatted}. Teacher will confirm final attendance in post-class log.`,
    record
  });
};

// GET /api/attendance/session/:sessionId
const getSessionAttendance = async (req, res) => {
  const { sessionId } = req.params;

  const authCheck = await authorizeAttendanceSession(req.user, sessionId);
  if (!authCheck.allowed) {
    return res.status(authCheck.status).json({ error: authCheck.error });
  }

  try {
    const session = await prisma.session.findUnique({
      where: { id: sessionId }
    });

    if (session && (session.studentLinkOpenedAt || session.teacherLinkOpenedAt)) {
      const openedAt = session.studentLinkOpenedAt || session.teacherLinkOpenedAt;
      const timeFormatted = new Date(openedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return res.json({
        record: {
          sessionId,
          status: 'LINK_OPENED',
          linkOpenedAt: openedAt.toISOString(),
          linkOpenedDisplay: timeFormatted,
          note: `Meeting link opened at ${timeFormatted}`
        }
      });
    }
  } catch (err) {
    console.warn('Prisma getSessionAttendance notice:', err.message);
  }

  const record = ATTENDANCE_RECORDS[sessionId] || null;
  res.json({ record });
};

// GET /api/attendance/all
const getAllAttendance = async (req, res) => {
  if (req.user?.role === 'ADMIN') {
    return res.json({ attendance: ATTENDANCE_RECORDS });
  }

  const scoped = {};
  try {
    const ownedSessions = await prisma.session.findMany({
      where: req.user?.role === 'TEACHER'
        ? { teacher: { userId: req.user.id } }
        : { student: { userId: req.user.id } },
      select: { id: true }
    });
    const ownedIds = new Set(ownedSessions.map(s => s.id));
    for (const [sid, rec] of Object.entries(ATTENDANCE_RECORDS)) {
      if (ownedIds.has(sid) || rec?.userId === req.user.id) {
        scoped[sid] = rec;
      }
    }
    return res.json({ attendance: scoped });
  } catch (err) {
    console.warn('Prisma getAllAttendance scope notice:', err.message);
  }

  for (const [sid, rec] of Object.entries(ATTENDANCE_RECORDS)) {
    const memSess = SESSIONS.find(s => s.id === sid);
    if ((memSess && isSessionOwnerOrAdmin(req.user, memSess)) || rec?.userId === req.user.id) {
      scoped[sid] = rec;
    }
  }
  res.json({ attendance: scoped });
};

module.exports = {
  recordJoin,
  getSessionAttendance,
  getAllAttendance
};
