/**
 * Academy Invitation Code Service
 * Persists authorized onboarding tokens for Teachers and Staff in PostgreSQL,
 * with in-memory fallback strictly outside production.
 */
const prisma = require('../prisma');

// Default pre-seeded system authorization keys (enabled outside production for dev/tests)
const STATIC_TEACHER_CODES = ['TUTOR-2026-INVITE', 'ACADEMY-TUTOR-2026', 'TUTOR-DEMO'];
const STATIC_ADMIN_CODES = ['ADMIN-SUPER-2026', 'DIRECTOR-2026', 'ADMIN-DEMO'];

// Non-production fallback memory store if PostgreSQL is unreachable locally
let dynamicInvites = [];

const formatDbInvite = (inv) => ({
  id: inv.id,
  code: inv.code,
  role: inv.role,
  subject: inv.subject || 'General Studies',
  createdBy: inv.createdBy || 'Academy Director',
  status: inv.status,
  createdAt: inv.createdAt instanceof Date ? inv.createdAt.toISOString() : inv.createdAt,
  usedBy: inv.usedBy || null,
  usedAt: inv.usedAt instanceof Date ? inv.usedAt.toISOString() : (inv.usedAt || null)
});

/**
 * List all invitation codes (newest first)
 */
const listInvites = async () => {
  try {
    const dbInvites = await prisma.withDbRetry(() =>
      prisma.inviteCode.findMany({
        orderBy: { createdAt: 'desc' }
      })
    );
    return dbInvites.map(formatDbInvite);
  } catch (err) {
    console.warn('Prisma listInvites notice:', err.message);
    if (process.env.NODE_ENV === 'production') {
      throw err;
    }
    return dynamicInvites;
  }
};

/**
 * Generate and persist a new invite code
 */
const createInvite = async ({
  role = 'TEACHER',
  subject = 'General Studies',
  customCode = '',
  createdBy = 'Admin'
}) => {
  const normalizedRole = String(role || 'TEACHER').toUpperCase() === 'ADMIN' ? 'ADMIN' : 'TEACHER';
  let code = '';

  if (customCode && customCode.trim()) {
    code = customCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  } else {
    const rolePrefix = normalizedRole === 'TEACHER' ? 'TUTOR' : 'ADMIN';
    const subPrefix = subject
      ? subject.replace(/[^a-zA-Z]/g, '').substring(0, 4).toUpperCase() || 'FAC'
      : 'FAC';
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    code = `${rolePrefix}-${subPrefix}-${randomDigits}`;
  }

  try {
    const existing = await prisma.withDbRetry(() =>
      prisma.inviteCode.findUnique({ where: { code } })
    );
    if (existing) {
      code = `${code}-${Math.floor(10 + Math.random() * 90)}`;
    }

    const created = await prisma.withDbRetry(() =>
      prisma.inviteCode.create({
        data: {
          code,
          role: normalizedRole,
          subject: subject || (normalizedRole === 'TEACHER' ? 'General Studies' : 'Operations'),
          createdBy: createdBy || 'Admin',
          status: 'ACTIVE'
        }
      })
    );

    return formatDbInvite(created);
  } catch (err) {
    console.warn('Prisma createInvite notice:', err.message);
    if (process.env.NODE_ENV === 'production') {
      throw err;
    }

    const memExists = dynamicInvites.some((inv) => inv.code === code && inv.status === 'ACTIVE');
    if (memExists) {
      code = `${code}-${Math.floor(10 + Math.random() * 90)}`;
    }
    const newInvite = {
      id: `inv-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      code,
      role: normalizedRole,
      subject: subject || (normalizedRole === 'TEACHER' ? 'General Studies' : 'Operations'),
      createdBy: createdBy || 'Admin',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      usedBy: null,
      usedAt: null
    };
    dynamicInvites.unshift(newInvite);
    return newInvite;
  }
};

/**
 * Validate and atomically redeem an invite code during Teacher/Admin registration
 */
const validateAndRedeemInvite = async (code, role, userIdentifier, userName) => {
  if (!code || typeof code !== 'string' || !code.trim()) {
    return { valid: false, error: 'Invitation code is required for this role.' };
  }

  const cleanCode = code.trim().toUpperCase();
  const cleanRole = String(role || '').toUpperCase();
  const allowStaticDemoCodes = process.env.NODE_ENV !== 'production';

  if (allowStaticDemoCodes && cleanRole === 'TEACHER' && STATIC_TEACHER_CODES.includes(cleanCode)) {
    return { valid: true, subject: null, isStatic: true };
  }
  if (allowStaticDemoCodes && cleanRole === 'ADMIN' && STATIC_ADMIN_CODES.includes(cleanCode)) {
    return { valid: true, subject: null, isStatic: true };
  }

  try {
    const foundInvite = await prisma.withDbRetry(() =>
      prisma.inviteCode.findUnique({ where: { code: cleanCode } })
    );

    if (!foundInvite) {
      return {
        valid: false,
        error: `Invalid ${cleanRole === 'TEACHER' ? 'Tutor' : 'Staff'} invitation code. Please check with your Academy Administrator.`
      };
    }

    if (foundInvite.role !== cleanRole) {
      return {
        valid: false,
        error: `This invitation code is for role ${foundInvite.role}, but registration is for ${cleanRole}.`
      };
    }

    if (foundInvite.status === 'REVOKED') {
      return { valid: false, error: 'This invitation code has been revoked by the Academy Administrator.' };
    }

    if (foundInvite.status === 'USED') {
      return {
        valid: false,
        error: `This invitation code has already been redeemed by ${foundInvite.usedBy || 'another user'}.`
      };
    }

    const redeemedBy = userName || userIdentifier || 'Registered User';
    const now = new Date();
    const updated = await prisma.withDbRetry(() =>
      prisma.inviteCode.updateMany({
        where: { id: foundInvite.id, status: 'ACTIVE' },
        data: { status: 'USED', usedBy: redeemedBy, usedAt: now }
      })
    );

    if (updated.count === 0) {
      return { valid: false, error: 'This invitation code has already been redeemed.' };
    }

    return {
      valid: true,
      subject: foundInvite.subject,
      invite: formatDbInvite({ ...foundInvite, status: 'USED', usedBy: redeemedBy, usedAt: now }),
      isStatic: false
    };
  } catch (err) {
    console.warn('Prisma validateAndRedeemInvite notice:', err.message);
    if (process.env.NODE_ENV === 'production') {
      return { valid: false, error: 'Unable to verify invitation code right now. Please try again.' };
    }

    const foundMem = dynamicInvites.find((inv) => inv.code === cleanCode);
    if (!foundMem) {
      return {
        valid: false,
        error: `Invalid ${cleanRole === 'TEACHER' ? 'Tutor' : 'Staff'} invitation code. Please check with your Academy Administrator.`
      };
    }
    if (foundMem.role !== cleanRole) {
      return { valid: false, error: `This invitation code is for role ${foundMem.role}, but registration is for ${cleanRole}.` };
    }
    if (foundMem.status === 'REVOKED') {
      return { valid: false, error: 'This invitation code has been revoked by the Academy Administrator.' };
    }
    if (foundMem.status === 'USED') {
      return { valid: false, error: `This invitation code has already been redeemed by ${foundMem.usedBy || 'another user'}.` };
    }
    foundMem.status = 'USED';
    foundMem.usedBy = userName || userIdentifier || 'Registered User';
    foundMem.usedAt = new Date().toISOString();
    return { valid: true, subject: foundMem.subject, invite: foundMem, isStatic: false };
  }
};

/**
 * Revoke (or purge during test teardown) an invite code
 */
const revokeInvite = async (code, { purge = false } = {}) => {
  const cleanCode = (code || '').trim().toUpperCase();
  if (!cleanCode) return false;

  try {
    const existing = await prisma.withDbRetry(() =>
      prisma.inviteCode.findUnique({ where: { code: cleanCode } })
    );
    if (!existing) return false;

    if (purge) {
      await prisma.withDbRetry(() => prisma.inviteCode.delete({ where: { code: cleanCode } }));
    } else {
      await prisma.withDbRetry(() =>
        prisma.inviteCode.update({ where: { code: cleanCode }, data: { status: 'REVOKED' } })
      );
    }
    return true;
  } catch (err) {
    console.warn('Prisma revokeInvite notice:', err.message);
    if (process.env.NODE_ENV === 'production') {
      throw err;
    }
    const invite = dynamicInvites.find((inv) => inv.code === cleanCode);
    if (!invite) return false;
    invite.status = 'REVOKED';
    return true;
  }
};

module.exports = {
  STATIC_TEACHER_CODES,
  STATIC_ADMIN_CODES,
  listInvites,
  createInvite,
  validateAndRedeemInvite,
  revokeInvite
};
