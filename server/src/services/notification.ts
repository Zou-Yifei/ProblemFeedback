import nodemailer from 'nodemailer';
import prisma from '../db';

const SMTP_HOST = process.env.SMTP_HOST || 'host.docker.internal';
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '6000', 10);
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_FROM = process.env.SMTP_FROM || 'testpoint@acae.com';
const MAIL_DOMAIN = process.env.MAIL_DOMAIN || 'acae.com';

export interface NotificationRecipient {
  username: string;
}

function usernameToEmail(username: string): string {
  if (username.includes('@')) return username;
  return `${username}@${MAIL_DOMAIN}`;
}

function createTransporter() {
  const auth = SMTP_USER && SMTP_PASS ? { user: SMTP_USER, pass: SMTP_PASS } : undefined;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: false,
    tls: { rejectUnauthorized: false },
    auth,
  });
}

interface EmailContent {
  subject: string;
  html: string;
}

function buildEmailContent(action: string, issueId: number, title: string, extra?: string): EmailContent {
  const link = `http://testpoint.acae.com/pf/`;
  const baseStyles = 'font-family: "Microsoft YaHei", Arial, sans-serif; color: #333; line-height: 1.6;';

  const actionLabels: Record<string, string> = {
    created: '新问题待审核',
    assigned: '有新问题分配给您',
    processed: '问题已处理完成，待审核',
    confirmed: '您的问题已确认解决',
    rejected: '您处理的问题已被退回',
    progress: '问题有新的进展反馈',
    remark: '领导对您负责的问题补充了意见',
  };

  const header = actionLabels[action] || '问题状态更新';
  const subject = `[试验回声台] ${header}: ${title}`;

  const html = `
<div style="${baseStyles}">
  <h3 style="color: #1a73e8; border-bottom: 1px solid #eee; padding-bottom: 8px;">${header}</h3>
  <p><b>问题编号:</b> #${issueId}</p>
  <p><b>问题标题:</b> ${title}</p>
  ${extra ? `<p><b>备注:</b> ${extra}</p>` : ''}
  <hr style="border: none; border-top: 1px solid #eee; margin: 16px 0;">
  <p>请登录<a href="${link}" style="color: #1a73e8;">试验回声台</a>查看详情。</p>
  <p style="color: #999; font-size: 12px; margin-top: 24px;">此邮件由系统自动发送，请勿回复。</p>
</div>`;

  return { subject, html };
}

async function sendEmail(recipients: string[], email: EmailContent): Promise<void> {
  if (recipients.length === 0) return;

  const to = recipients.map(usernameToEmail).join(', ');

  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: SMTP_FROM,
      to,
      subject: email.subject,
      html: email.html,
    });
    console.log(`Notification email sent to ${to}: ${info.messageId}`);
  } catch (error) {
    console.error('Notification email error:', error);
  }
}

async function getLeaders(): Promise<string[]> {
  const leaders = await prisma.user.findMany({
    where: { role: 'leader' },
    select: { username: true },
  });
  return leaders.map((u) => u.username);
}

export async function notifyIssueCreated(issueId: number, title: string, operator: string): Promise<void> {
  const leaders = await getLeaders();
  const recipients = leaders.filter((u) => u !== operator);
  const email = buildEmailContent('created', issueId, title);
  await sendEmail(recipients, email);
}

export async function notifyAssigned(issueId: number, title: string, assignee: string, operator: string): Promise<void> {
  const recipients = assignee !== operator ? [assignee] : [];
  const email = buildEmailContent('assigned', issueId, title);
  await sendEmail(recipients, email);
}

export async function notifyProcessed(issueId: number, title: string, operator: string): Promise<void> {
  const leaders = await getLeaders();
  const recipients = leaders.filter((u) => u !== operator);
  const email = buildEmailContent('processed', issueId, title);
  await sendEmail(recipients, email);
}

export async function notifyConfirmed(issueId: number, title: string, applicant: string, assignee: string | null, operator: string): Promise<void> {
  const set = new Set<string>();
  if (applicant && applicant !== operator) set.add(applicant);
  if (assignee && assignee !== operator) set.add(assignee);
  const email = buildEmailContent('confirmed', issueId, title);
  await sendEmail(Array.from(set), email);
}

export async function notifyRejected(issueId: number, title: string, assignee: string | null, operator: string): Promise<void> {
  const recipients = assignee && assignee !== operator ? [assignee] : [];
  const email = buildEmailContent('rejected', issueId, title);
  await sendEmail(recipients, email);
}

// 责任人反馈进展 -> 通知领导
export async function notifyProgress(issueId: number, title: string, operator: string, comment: string): Promise<void> {
  const leaders = await getLeaders();
  const recipients = leaders.filter((u) => u !== operator);
  const email = buildEmailContent('progress', issueId, title, comment);
  await sendEmail(recipients, email);
}

// 领导补充意见 -> 通知责任人
export async function notifyRemark(issueId: number, title: string, assignee: string | null, operator: string, comment: string): Promise<void> {
  const recipients = assignee && assignee !== operator ? [assignee] : [];
  const email = buildEmailContent('remark', issueId, title, comment);
  await sendEmail(recipients, email);
}