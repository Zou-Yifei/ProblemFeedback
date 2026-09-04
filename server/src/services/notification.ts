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

// 标题/内容/备注都是用户自由输入，直接拼进 HTML 会破坏版面（甚至注入标签），
// 转义后再把换行还原成 <br>，问题内容的分段才能在邮件里保持原样。
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toHtmlText(text: string): string {
  return escapeHtml(text).replace(/\n/g, '<br>');
}

function buildEmailContent(action: string, title: string, description: string, extra?: string): EmailContent {
  const link = `http://testpoint.acae.com/pf/`;
  const baseStyles = 'font-family: "Microsoft YaHei", Arial, sans-serif; color: #333; line-height: 1.6;';

  const actionLabels: Record<string, string> = {
    created: '新问题待审核',
    assigned: '问题已分配处理人',
    processed: '问题已处理完成，待审核',
    confirmed: '您的问题已确认解决',
    rejected: '您处理的问题已被退回',
    progress: '问题有新的进展反馈',
    remark: '问题被补充了领导意见',
  };

  const header = actionLabels[action] || '问题状态更新';
  const subject = `[试验回声台] ${header}: ${title}`;

  const html = `
<div style="${baseStyles}">
  <h3 style="color: #1a73e8; border-bottom: 1px solid #eee; padding-bottom: 8px;">${header}</h3>
  <p><b>问题标题:</b> ${escapeHtml(title)}</p>
  ${description ? `<p><b>问题内容:</b> ${toHtmlText(description)}</p>` : ''}
  ${extra ? `<p><b>备注:</b> ${toHtmlText(extra)}</p>` : ''}
  <hr style="border: none; border-top: 1px solid #eee; margin: 16px 0;">
  <p>请登录<a href="${link}" style="color: #1a73e8;">试验回声台</a>查看详情。</p>
  <p style="color: #999; font-size: 12px; margin-top: 24px;">此邮件由系统自动发送，请勿回复。</p>
</div>`;

  return { subject, html };
}

// 各处 notify 只拿得到 issueId 和标题，问题内容在这里补齐，
// 这样调用方不用为了发邮件多传一份正文。
async function buildEmail(action: string, issueId: number, title: string, extra?: string): Promise<EmailContent> {
  let description = '';
  try {
    const issue = await prisma.issue.findUnique({
      where: { id: issueId },
      select: { description: true },
    });
    description = issue?.description || '';
  } catch (error) {
    console.error('Load issue description for email failed:', error);
  }
  return buildEmailContent(action, title, description, extra);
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

// 收件人一律按角色算，不再把「操作人自己」剔掉：
// 领导给自己指派、或自己就是责任人时，原来会一封都收不到，测试时看不见效果。
// operator 参数保留只是为了不动各处调用方。

export async function notifyIssueCreated(issueId: number, title: string, _operator: string): Promise<void> {
  const recipients = await getLeaders();
  const email = await buildEmail('created', issueId, title);
  await sendEmail(recipients, email);
}

// 除 created 外，所有流程变更都额外通知问题提出人（applicant）。
// applicant 可能为空（历史数据），也可能与指派人/领导重复，统一用 Set 去重。

export async function notifyAssigned(issueId: number, title: string, assignee: string, applicant: string | null, _operator: string): Promise<void> {
  const set = new Set<string>();
  if (assignee) set.add(assignee);
  if (applicant) set.add(applicant);
  const email = await buildEmail('assigned', issueId, title);
  await sendEmail(Array.from(set), email);
}

export async function notifyProcessed(issueId: number, title: string, applicant: string | null, _operator: string): Promise<void> {
  const set = new Set<string>(await getLeaders());
  if (applicant) set.add(applicant);
  const email = await buildEmail('processed', issueId, title);
  await sendEmail(Array.from(set), email);
}

export async function notifyConfirmed(issueId: number, title: string, applicant: string, assignee: string | null, _operator: string): Promise<void> {
  const set = new Set<string>();
  if (applicant) set.add(applicant);
  if (assignee) set.add(assignee);
  const email = await buildEmail('confirmed', issueId, title);
  await sendEmail(Array.from(set), email);
}

export async function notifyRejected(issueId: number, title: string, assignee: string | null, applicant: string | null, _operator: string): Promise<void> {
  const set = new Set<string>();
  if (assignee) set.add(assignee);
  if (applicant) set.add(applicant);
  const email = await buildEmail('rejected', issueId, title);
  await sendEmail(Array.from(set), email);
}

// 责任人反馈进展 -> 通知领导 + 提出人
export async function notifyProgress(issueId: number, title: string, applicant: string | null, _operator: string, comment: string): Promise<void> {
  const set = new Set<string>(await getLeaders());
  if (applicant) set.add(applicant);
  const email = await buildEmail('progress', issueId, title, comment);
  await sendEmail(Array.from(set), email);
}

// 领导补充意见 -> 通知责任人 + 提出人
export async function notifyRemark(issueId: number, title: string, assignee: string | null, applicant: string | null, _operator: string, comment: string): Promise<void> {
  const set = new Set<string>();
  if (assignee) set.add(assignee);
  if (applicant) set.add(applicant);
  const email = await buildEmail('remark', issueId, title, comment);
  await sendEmail(Array.from(set), email);
}