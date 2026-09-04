import { Router, Request, Response } from 'express';
import prisma from '../db';
import upload from '../middleware/upload';
import { AuthRequest } from '../middleware/auth';
import { notifyAssigned, notifyProcessed, notifyConfirmed, notifyRejected, notifyProgress, notifyRemark } from '../services/notification';

const router = Router();

// progress = 责任人反馈进展，remark = 领导补充意见
// 两者都只是流程留痕，不参与状态流转（见下方 statusMap）
const VALID_ACTIONS = ['created', 'assigned', 'processed', 'confirmed', 'rejected', 'progress', 'remark'];

// 必须填写文字说明的动作
const COMMENT_REQUIRED_ACTIONS = ['assigned', 'progress', 'remark', 'processed', 'rejected'];

router.get('/:issueId', async (req: Request, res: Response) => {
  try {
    const issueId = parseInt(req.params.issueId, 10);
    if (isNaN(issueId)) {
      res.status(400).json({ error: 'Invalid issueId' });
      return;
    }

    const activities = await prisma.activity.findMany({
      where: { issueId },
      orderBy: { createdAt: 'asc' },
    });

    res.json(activities.map((a) => ({ ...a, attachments: JSON.parse(a.attachments) })));
  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:issueId', upload.array('attachments', 5), async (req: AuthRequest, res: Response) => {
  try {
    const issueId = parseInt(req.params.issueId, 10);
    if (isNaN(issueId)) {
      res.status(400).json({ error: 'Invalid issueId' });
      return;
    }

    const { action, comment } = req.body;
    if (!action || !VALID_ACTIONS.includes(action)) {
      res.status(400).json({ error: `Invalid action. Must be one of: ${VALID_ACTIONS.join(', ')}` });
      return;
    }

    // 指派意见、进展反馈、领导意见均须填写文字
    if (COMMENT_REQUIRED_ACTIONS.includes(action) && (typeof comment !== 'string' || comment.trim() === '')) {
      res.status(400).json({ error: `A comment is required for action "${action}"` });
      return;
    }

    const issue = await prisma.issue.findUnique({ where: { id: issueId } });
    if (!issue) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    const operator = req.user!.username;
    const role = req.user!.role;

    // 进展反馈只能由该问题的责任人提交
    if (action === 'progress' && issue.assignee !== operator) {
      res.status(403).json({ error: 'Only the assignee can report progress' });
      return;
    }

    // 补充意见只能由领导或管理员提交
    if (action === 'remark' && role !== 'leader' && role !== 'admin') {
      res.status(403).json({ error: 'Only a leader can add a remark' });
      return;
    }

    const files = req.files as Express.Multer.File[];
    let attachments = files ? files.map((f) => f.filename) : [];

    // 过程进展反馈是一份不断生长的文档，同一问题只保留一条记录。
    // 新提交覆盖旧的（时间随之刷新），历史附件累积保留，不因覆盖而丢失。
    let existingProgressId: number | null = null;
    if (action === 'progress') {
      const prev = await prisma.activity.findFirst({
        where: { issueId, action: 'progress' },
        orderBy: { createdAt: 'desc' },
      });
      if (prev) {
        existingProgressId = prev.id;
        try {
          const old = JSON.parse(prev.attachments) as string[];
          attachments = [...old, ...attachments];
        } catch {
          // 附件字段异常时按新附件处理，不阻断提交
        }
      }
    }

    const statusMap: Record<string, string> = {
      processed: 'reviewing',
      confirmed: 'confirmed',
      rejected: 'pending',
    };

    const updateData: Record<string, unknown> = {};
    if (statusMap[action]) {
      updateData.status = statusMap[action];
    }
    if (action === 'assigned' && req.body.assignee) {
      updateData.assignee = req.body.assignee;
    }

    if (Object.keys(updateData).length > 0) {
      await prisma.issue.update({ where: { id: issueId }, data: updateData });
    }

    if (existingProgressId !== null) {
      await prisma.activity.delete({ where: { id: existingProgressId } });
    }

    const activity = await prisma.activity.create({
      data: {
        issueId,
        action,
        operator,
        comment: typeof comment === 'string' && comment.trim() !== '' ? comment.trim() : null,
        attachments: JSON.stringify(attachments),
      },
    });

    if (action === 'assigned' && req.body.assignee) {
      notifyAssigned(issueId, issue.title, req.body.assignee, issue.applicant, operator).catch(console.error);
    }
    if (action === 'processed') {
      notifyProcessed(issueId, issue.title, issue.applicant, operator).catch(console.error);
    }
    if (action === 'confirmed') {
      notifyConfirmed(issueId, issue.title, issue.applicant, issue.assignee, operator).catch(console.error);
    }
    if (action === 'rejected') {
      notifyRejected(issueId, issue.title, issue.assignee, issue.applicant, operator).catch(console.error);
    }
    if (action === 'progress') {
      notifyProgress(issueId, issue.title, issue.applicant, operator, comment.trim()).catch(console.error);
    }
    if (action === 'remark') {
      notifyRemark(issueId, issue.title, issue.assignee, issue.applicant, operator, comment.trim()).catch(console.error);
    }

    res.status(201).json({ ...activity, attachments: JSON.parse(activity.attachments) });
  } catch (error) {
    console.error('Create activity error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;