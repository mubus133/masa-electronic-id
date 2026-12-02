import { database } from "@/lib/db";
import { hashPassword } from "@/lib/crypto";
import { DomainError, isUniqueViolation } from "@/lib/errors";
import { logAudit } from "@/lib/audit";
import { badRequest, notFound, requireGrant } from "@/lib/access";
import { takeAttempt } from "@/lib/rate-limit";
import { generateNextRegistrationNumber, getStudentById } from "@/lib/services/students";
import { getSystemSettings } from "@/lib/services/sessions";
import type { Actor } from "@/lib/permissions";
import type { Student } from "@/lib/types";

export type SelfRegistrationInput = {
  fullName: string;
  email: string;
  password: string;
  hostelId?: string | null;
  classGroup?: string | null;
  phone?: string | null;
  emergencyContact?: string | null;
  photographUrl?: string | null;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PHOTO_LENGTH = 600_000;

const optional = (value: string | null | undefined, max: number, label: string) => {
  const trimmed = value?.trim() ?? "";
  if (trimmed.length > max) throw badRequest(`${label} is too long.`);
  return trimmed || null;
};

// A student signs herself up. The account can sign in straight away, but the ID
// stays "awaiting approval" until administration checks it, so it can't be used
// to check in, get a pass or enter a hostel before then.
export async function selfRegisterStudent(input: SelfRegistrationInput, clientKey: string) {
  const settings = await getSystemSettings();
  if (!settings.self_registration_enabled) {
    throw new DomainError("Sign-up is closed. Ask IMASA administration to register you.", 403);
  }
  if (!takeAttempt(`register:${clientKey}`, 5, 60 * 60_000)) {
    throw new DomainError("Too many sign-ups from this device. Try again in an hour.", 429);
  }

  const fullName = input.fullName?.trim().replace(/\s+/g, " ") ?? "";
  const email = input.email?.trim().toLowerCase() ?? "";
  if (fullName.length < 3) throw badRequest("Enter your full name.");
  if (fullName.length > 120) throw badRequest("That name is too long.");
  if (!EMAIL_PATTERN.test(email)) throw badRequest("Enter a valid email address.");
  if ((input.password ?? "").length < 8) throw badRequest("Use at least 8 characters for your password.");
  if ((input.password ?? "").length > 200) throw badRequest("That password is too long.");

  const photo = input.photographUrl?.trim() || null;
  if (photo && (!photo.startsWith("data:image/") || photo.length > MAX_PHOTO_LENGTH)) {
    throw badRequest("That photo couldn't be used. Try a different picture.");
  }

  const hostelId = input.hostelId || null;
  if (hostelId) {
    const hostel = await database().query("SELECT 1 FROM hostels WHERE id = $1 AND hostel_status = 'active'", [hostelId]);
    if (!hostel.length) throw badRequest("Pick a hostel from the list.");
  }

  const classGroup = optional(input.classGroup, 60, "Class");
  const phone = optional(input.phone, 30, "Phone number");
  const emergencyContact = optional(input.emergencyContact, 120, "Emergency contact");
  const passwordHash = await hashPassword(input.password);
  const registrationNumber = await generateNextRegistrationNumber();

  try {
    return await database().transaction(async (tx) => {
      const users = await tx.query<{ id: string }>(
        `INSERT INTO users (email, password_hash, role, account_status, full_name, must_change_password)
         VALUES ($1, $2, 'student', 'active', $3, false) RETURNING id`,
        [email, passwordHash, fullName],
      );
      const userId = users[0].id;
      const students = await tx.query<Student>(
        `INSERT INTO students (user_id, registration_number, full_name, photograph_url, hostel_id, class_group, phone, emergency_contact, student_status, status_reason)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending_approval', 'Signed up online; waiting for administration to check the details')
         RETURNING *`,
        [userId, registrationNumber, fullName, photo, hostelId, classGroup, phone, emergencyContact],
      );
      await logAudit({
        actorUserId: userId,
        actorRole: "student",
        action: "student.self_register",
        affectedRecordType: "student",
        affectedRecordId: students[0].id,
        reason: "Student signed up online",
        newValue: { registrationNumber, email, hostelId, classGroup },
      });
      return { userId, email, student: students[0] };
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new DomainError("An account with this email already exists. Sign in, or reset your password.", 409);
    throw err;
  }
}

export async function approveStudent(studentId: string, actor: Actor) {
  requireGrant(actor, "students.register");
  const current = await getStudentById(studentId);
  if (!current) throw notFound("Student not found.");
  if (current.student_status !== "pending_approval") throw badRequest("This student isn't waiting for approval.");

  return database().transaction(async (tx) => {
    const rows = await tx.query<Student>(
      `UPDATE students SET student_status = 'active', status_reason = NULL, created_by = COALESCE(created_by, $2), updated_at = now()
       WHERE id = $1 AND student_status = 'pending_approval' RETURNING *`,
      [studentId, actor.id],
    );
    if (!rows.length) throw badRequest("This student changed while you were approving. Refresh and try again.");
    await logAudit({
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "student.approve",
      affectedRecordType: "student",
      affectedRecordId: studentId,
      reason: "Online sign-up approved",
      previousValue: { status: "pending_approval" },
      newValue: { status: "active" },
    });
    return rows[0];
  });
}
