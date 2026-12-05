const escapeText = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function welcomeHtml({ fullName, service, reference }, logoUrl = 'https://foru.services/assets/foru/images/foru-welcome-reveal.gif') {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Welcome to FORU</title>
<style>
  @media (prefers-reduced-motion: no-preference) {
    .welcome-title { animation: welcome-in 700ms ease-out both; }
    @keyframes welcome-in { from { transform: translateY(6px); } to { transform: translateY(0); } }
  }
  @media (prefers-reduced-motion: reduce) { .animated-logo { display:none !important; } }
  @media (max-width:480px) {
    .panel { padding:28px 22px !important; }
    .welcome-title { font-size:42px !important; }
  }
</style>
</head>
<body style="margin:0;background:#f1f3ed;color:#172318;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f3ed;">
<tr><td align="center" style="padding:28px 10px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #d9dfd4;border-radius:16px;">
<tr><td style="padding:0;">
<img class="animated-logo" src="${logoUrl}" width="560" alt="FORU welcomes you. We received your consultation request." style="display:block;width:100%;height:auto;border:0;border-radius:16px 16px 0 0;">
</td></tr>
<tr><td class="panel" style="padding:32px 40px 36px;font-size:16px;line-height:1.55;">
<h1 class="welcome-title" style="margin:0 0 20px;font-size:36px;line-height:1.1;letter-spacing:-1px;color:#142518;">Your inquiry is in.</h1>
<p style="margin:0 0 14px;">Hi ${escapeText(fullName)},</p>
<p style="margin:0 0 22px;">Thanks for telling us about your project. We’ve received your request for <strong>${escapeText(service)}</strong>. Our team will review the details you shared.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f6f1;border-left:3px solid #57773b;">
<tr><td style="padding:14px 18px;">
<p style="margin:0 0 4px;font-size:13px;color:#455441;">Your consultation reference</p>
<p style="margin:0;font-family:Consolas,monospace;font-size:15px;font-weight:bold;">${escapeText(reference)}</p>
</td></tr></table>
<p style="margin:22px 0;">Have a deadline, a link, or another detail to share? Just reply to this email.</p>
<p style="margin:0;">Thanks,<br><strong>The FORU team</strong></p>
</td></tr></table>
</td></tr></table>
</body></html>`;
}
