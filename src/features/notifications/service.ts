import { format } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { Resend } from "resend";
import twilio from "twilio";
import { createAdminClient } from "@/lib/supabase/admin";

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

function getTwilio() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) return null;
  return twilio(sid, token);
}

async function sendEmailSms(params: {
  toEmail?: string | null;
  toPhone?: string | null;
  subject: string;
  text: string;
  studioId?: string | null;
  profileId?: string | null;
}) {
  const admin = createAdminClient();
  const resend = getResend();
  const from = process.env.RESEND_FROM_EMAIL;

  if (resend && from && params.toEmail) {
    try {
      const result = await resend.emails.send({
        from,
        to: params.toEmail,
        subject: params.subject,
        text: params.text,
      });
      await admin.from("email_logs").insert({
        studio_id: params.studioId ?? null,
        profile_id: params.profileId ?? null,
        to_email: params.toEmail,
        subject: params.subject,
        provider_message_id:
          typeof result.data?.id === "string" ? result.data.id : null,
        status: "sent",
        metadata: { body: params.text },
      });
    } catch (err) {
      console.error("email send failed", err);
      if (params.toEmail) {
        await admin.from("email_logs").insert({
          studio_id: params.studioId ?? null,
          profile_id: params.profileId ?? null,
          to_email: params.toEmail,
          subject: params.subject,
          status: "failed",
          metadata: { error: String(err) },
        });
      }
    }
  }

  const client = getTwilio();
  const fromNumber =
    process.env.TWILIO_PHONE_NUMBER || process.env.TWILIO_FROM_NUMBER;
  if (client && fromNumber && params.toPhone) {
    try {
      const msg = await client.messages.create({
        from: fromNumber,
        to: params.toPhone,
        body: params.text,
      });
      await admin.from("sms_logs").insert({
        studio_id: params.studioId ?? null,
        profile_id: params.profileId ?? null,
        to_phone: params.toPhone,
        body: params.text,
        provider_message_id: msg.sid,
        status: "sent",
      });
    } catch (err) {
      console.error("sms send failed", err);
    }
  }
}

function whenLabel(startsAt: string, timezone: string) {
  try {
    return formatInTimeZone(startsAt, timezone, "EEE, MMM d · h:mm a zzz");
  } catch {
    return format(new Date(startsAt), "EEE, MMM d · h:mm a");
  }
}

export async function notifyBookingCreated(params: {
  toEmail: string;
  toPhone?: string | null;
  studioName: string;
  serviceName: string;
  startsAt: string;
  timezone?: string;
  studioId?: string;
}) {
  const when = whenLabel(params.startsAt, params.timezone ?? "UTC");
  await sendEmailSms({
    toEmail: params.toEmail,
    toPhone: params.toPhone,
    subject: `Booking hold at ${params.studioName}`,
    text: `Your ${params.serviceName} at ${params.studioName} is held for ${when}. Complete payment within 10 minutes to confirm.`,
    studioId: params.studioId,
  });
}

export async function notifyBookingConfirmed(params: {
  toEmail: string;
  toPhone?: string | null;
  studioName: string;
  serviceName: string;
  startsAt: string;
  timezone?: string;
  studioId?: string;
  businessEmail?: string | null;
}) {
  const when = whenLabel(params.startsAt, params.timezone ?? "UTC");
  const text = `Confirmed: ${params.serviceName} at ${params.studioName} on ${when}.`;
  await sendEmailSms({
    toEmail: params.toEmail,
    toPhone: params.toPhone,
    subject: `Confirmed — ${params.studioName}`,
    text,
    studioId: params.studioId,
  });
  if (params.businessEmail) {
    await sendEmailSms({
      toEmail: params.businessEmail,
      subject: `New booking — ${params.studioName}`,
      text: `New appointment: ${params.serviceName} with ${params.toEmail} on ${when}.`,
      studioId: params.studioId,
    });
  }
}

export async function notifyBookingCancelled(params: {
  toEmail: string;
  toPhone?: string | null;
  studioName: string;
  serviceName: string;
  startsAt: string;
  timezone?: string;
  studioId?: string;
  businessEmail?: string | null;
  feeCents?: number;
  refundCents?: number;
  reason?: string;
}) {
  const when = whenLabel(params.startsAt, params.timezone ?? "UTC");
  const fee =
    params.feeCents && params.feeCents > 0
      ? ` Cancellation fee: $${(params.feeCents / 100).toFixed(2)}.`
      : "";
  const refund =
    params.refundCents && params.refundCents > 0
      ? ` Refund: $${(params.refundCents / 100).toFixed(2)}.`
      : "";
  const text = `Cancelled: ${params.serviceName} at ${params.studioName} on ${when}.${fee}${refund}${
    params.reason ? ` Reason: ${params.reason}` : ""
  }`;

  await sendEmailSms({
    toEmail: params.toEmail,
    toPhone: params.toPhone,
    subject: `Cancelled — ${params.studioName}`,
    text,
    studioId: params.studioId,
  });
  if (params.businessEmail) {
    await sendEmailSms({
      toEmail: params.businessEmail,
      subject: `Cancellation — ${params.studioName}`,
      text,
      studioId: params.studioId,
    });
  }
}

export async function notifyBookingRescheduled(params: {
  toEmail: string;
  toPhone?: string | null;
  studioName: string;
  serviceName: string;
  startsAt: string;
  timezone?: string;
  studioId?: string;
  businessEmail?: string | null;
}) {
  const when = whenLabel(params.startsAt, params.timezone ?? "UTC");
  const text = `Rescheduled: ${params.serviceName} at ${params.studioName} is now ${when}.`;
  await sendEmailSms({
    toEmail: params.toEmail,
    toPhone: params.toPhone,
    subject: `Rescheduled — ${params.studioName}`,
    text,
    studioId: params.studioId,
  });
  if (params.businessEmail) {
    await sendEmailSms({
      toEmail: params.businessEmail,
      subject: `Reschedule — ${params.studioName}`,
      text,
      studioId: params.studioId,
    });
  }
}
