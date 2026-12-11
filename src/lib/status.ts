import { paypalMissing } from './paypal';
import { repoBranch, repoName } from './github';

function missing(names: string[]): string[] {
  return names.filter(name => !process.env[name]?.trim());
}

export function integrationStatus() {
  const emailMissing = missing(['RESEND_API_KEY', 'FROM_EMAIL']);
  const paypal = paypalMissing();
  const github = missing(['GITHUB_TOKEN']);
  const assistant = missing(['ASSISTANT_API_TOKEN']);
  const memberCheck = missing(['INFIRE_MEMBER_CHECK_SECRET']);
  const admin = missing(['ADMIN_PASSWORD', 'SESSION_SECRET']);
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length < 16) {
    admin.push('SESSION_SECRET (mínimo 16 caracteres)');
  }
  return {
    email: {
      configured: emailMissing.length === 0,
      missing: emailMissing,
      optional: ['REPLY_TO_EMAIL'],
    },
    paypal: {
      configured: paypal.length === 0,
      missing: paypal,
      mode: process.env.PAYPAL_ENV === 'sandbox' ? 'sandbox' : 'live',
    },
    github: {
      configured: github.length === 0,
      missing: github,
      repo: repoName(),
      branch: repoBranch(),
    },
    assistant: { configured: assistant.length === 0, missing: assistant },
    memberCheck: { configured: memberCheck.length === 0, missing: memberCheck },
    admin: { configured: admin.length === 0, missing: admin },
  };
}

export function emailMissing(): string[] {
  return missing(['RESEND_API_KEY', 'FROM_EMAIL']);
}
