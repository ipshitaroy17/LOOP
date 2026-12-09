function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildWelcomeEmail(params: {
  displayName?: string | null;
  appUrl: string;
}) {
  const cleanName = params.displayName?.trim() || '';
  const greetingName = cleanName ? `, ${cleanName}` : '';
  const safeHtmlName = cleanName ? `, ${escapeHtml(cleanName)}` : '';
  const dashboardUrl = `${params.appUrl.replace(/\/$/, '')}/dashboard`;

  return {
    subject: 'Welcome to Knots — Crochet that finally makes sense',
    text: `Welcome to Knots${greetingName}!\n\nWe're so glad you're here. Knots is your crochet companion for discovering projects, learning new techniques with guided video & written steps, tracking your stitch progress, and connecting with the crochet community.\n\nOpen your dashboard: ${dashboardUrl}\n\nHappy stitching,\nThe Knots Team`,
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to Knots</title>
</head>
<body style="margin: 0; padding: 16px; background-color: #FFF4DE; font-family: 'DM Sans', Arial, Helvetica, sans-serif; color: #2A2528;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 560px; margin: 0 auto; background-color: #FFFDF6; border: 3px solid #2A2528; border-radius: 18px; overflow: hidden;">
    <tr>
      <td style="background-color: #D9CCF2; padding: 18px 24px; border-bottom: 3px solid #2A2528;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
          <tr>
            <td style="vertical-align: middle;">
              <span style="display: inline-block; background-color: #F7C4D0; color: #2A2528; font-weight: 800; font-size: 18px; letter-spacing: 0.04em; padding: 6px 14px; border: 3px solid #2A2528; border-radius: 999px;">knots</span>
            </td>
            <td align="right" style="vertical-align: middle; font-size: 12px; font-weight: 700; color: #2A2528;">
              Crochet Learning Studio
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding: 28px 24px;">
        <h1 style="margin: 0 0 12px 0; font-size: 26px; line-height: 1.2; color: #2A2528;">
          Welcome to Knots${safeHtmlName}!
        </h1>
        <p style="margin: 0 0 16px 0; font-size: 16px; line-height: 1.55; color: #2A2528;">
          Your crochet studio is ready. Knots helps you discover curated crochet projects, learn new techniques with step-by-step video and written instructions, track your rows and yarn stash, and connect with fellow makers in the community.
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #FBE9A0; border: 2px solid #2A2528; border-radius: 12px; margin: 0 0 22px 0;">
          <tr>
            <td style="padding: 14px 16px; font-size: 14px; line-height: 1.5; color: #2A2528;">
              <strong>What you can do right away:</strong><br />
              • Browse beginner-to-advanced crochet projects<br />
              • Track stitch counters, notes &amp; your yarn stash<br />
              • Share makes and ask questions in the Community
            </td>
          </tr>
        </table>
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 0 20px 0;">
          <tr>
            <td style="background-color: #BDDBB6; border: 3px solid #2A2528; border-radius: 999px;">
              <a href="${escapeHtml(dashboardUrl)}" style="display: inline-block; padding: 13px 26px; font-size: 15px; font-weight: 700; color: #2A2528; text-decoration: none;">
                Go to Your Dashboard →
              </a>
            </td>
          </tr>
        </table>
        <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #5a5256;">
          You received this email because you signed up for a Knots account.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`,
  };
}

export function buildVerificationEmail(params: {
  displayName: string;
  verificationLink: string;
}) {
  const safeName = params.displayName || 'Maker';
  return {
    subject: 'Verify your email for Knots',
    text: `Hi ${safeName},\n\nPlease verify your email address by opening this link:\n${params.verificationLink}\n\nIf you did not create a Knots account, you can ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #2A2528; background: #FFF4DE; padding: 24px; border: 3px solid #2A2528; border-radius: 16px; max-width: 560px;">
        <h1 style="margin-top: 0;">Verify your email</h1>
        <p>Hi ${safeName}, click the button below to verify your email address for Knots.</p>
        <p style="margin: 20px 0;">
          <a href="${params.verificationLink}" style="display: inline-block; background: #FBE9A0; color: #2A2528; font-weight: bold; padding: 12px 20px; border: 3px solid #2A2528; border-radius: 999px; text-decoration: none;">Verify Email Address</a>
        </p>
        <p style="font-size: 12px; color: #5a5256;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  };
}

export function buildActivityNotificationEmail(params: {
  displayName: string;
  title: string;
  message: string;
  actionUrl: string;
  unsubscribeUrl: string;
}) {
  const safeName = params.displayName || 'Maker';
  return {
    subject: `Knots: ${params.title}`,
    text: `Hi ${safeName},\n\n${params.message}\n\nOpen in Knots: ${params.actionUrl}\n\nUnsubscribe from optional notifications: ${params.unsubscribeUrl}`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #2A2528; background: #FFF4DE; padding: 24px; border: 3px solid #2A2528; border-radius: 16px; max-width: 560px;">
        <h2 style="margin-top: 0;">${params.title}</h2>
        <p>Hi ${safeName},</p>
        <p>${params.message}</p>
        <p style="margin: 20px 0;">
          <a href="${params.actionUrl}" style="display: inline-block; background: #D9CCF2; color: #2A2528; font-weight: bold; padding: 10px 18px; border: 3px solid #2A2528; border-radius: 999px; text-decoration: none;">Open Knots</a>
        </p>
        <p style="font-size: 12px; color: #5a5256;">
          <a href="${params.unsubscribeUrl}" style="color: #2A2528;">Unsubscribe from optional notifications</a>
        </p>
      </div>
    `,
  };
}
