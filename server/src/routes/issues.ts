import { Router, Request, Response } from 'express';
import prisma from '../db';
import upload from '../middleware/upload';
import { AuthRequest } from '../middleware/auth';
import { notifyIssueCreated, notifyAssigned } from '../services/notification';

const router = Router();

const VALID_CATEGORIES = ['research', 'equipment', 'tooling', 'safety', 'quality', 'personnel', 'other'];
const VALID_STATUSES = ['pending', 'reviewing', 'confirmed'];

router.post('/', upload.array('attachments', 5), async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, category, applicant, foundAt, location, assignee } = req.body;

    if (!title || !description || !category || !applicant) {
      res.status(400).json({ error: 'title, description, category, applicant are required' });
      return;
    }

    if (!VALID_CATEGORIES.includes(category)) {
      res.status(400).json({ error: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}` });
      return;
    }

    const files = req.files as Express.Multer.File[];
    const attachments = files ? files.map((f) => f.filename) : [];

    const operator = req.user!.username;

    const issue = await prisma.issue.create({
      data: {
        title,
        description,
        category,
        applicant,
        foundAt: foundAt || null,
        location: location || null,
        assignee: assignee || null,
        attachments: JSON.stringify(attachments),
        activities: {
          create: {
            action: 'created',
            operator,
            attachments: JSON.stringify(attachments),
          },
        },
      },
      include: { activities: true },
    });

    if (assignee) {
      await prisma.activity.create({
        data: {
          issueId: issue.id,
          action: 'assigned',
          operator,
          comment: `Assigned to ${assignee}`,
        },
      });
    }

    notifyIssueCreated(issue.id, title, operator).catch(console.error);
    if (assignee) {
      notifyAssigned(issue.id, title, assignee, applicant, operator).catch(console.error);
    }

    res.status(201).json({ ...issue, attachments: JSON.parse(issue.attachments) });
  } catch (error) {
    console.error('Create issue error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, category, assignee, applicant, search, page = '1', pageSize = '10', assigneeIsNull } = req.query;

    const where: Record<string, unknown> = {};
    if (status && VALID_STATUSES.includes(status as string)) where.status = status;
    if (category && VALID_CATEGORIES.includes(category as string)) where.category = category;
    if (assignee) {
      if (assignee === '__null__') {
        where.assignee = null;
      } else {
        where.assignee = assignee as string;
      }
    }
    if (assigneeIsNull === 'true') where.assignee = null;
    if (applicant) where.applicant = applicant as string;
    if (search) {
      where.OR = [
        { title: { contains: search as string } },
        { applicant: { contains: search as string } },
      ];
    }

    const p = Math.max(1, parseInt(page as string, 10));
    const ps = Math.min(100, Math.max(1, parseInt(pageSize as string, 10)));
    const skip = (p - 1) * ps;

    const [total, data] = await Promise.all([
      prisma.issue.count({ where }),
      prisma.issue.findMany({
        where,
        skip,
        take: ps,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    // 「最新反馈时间」：只取真实存在的进展反馈时间。
    // 没反馈过就是没有，不拿指派时间充数 —— 那会让人误以为已经反馈过。
    const pageIds = data.map((i) => i.id);
    const lastProgressMap = new Map<number, Date>();
    if (pageIds.length > 0) {
      const marks = await prisma.activity.findMany({
        where: { issueId: { in: pageIds }, action: 'progress' },
        select: { issueId: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      });
      for (const m of marks) {
        if (!lastProgressMap.has(m.issueId)) lastProgressMap.set(m.issueId, m.createdAt);
      }
    }

    const dataWithParsedAttachments = data.map((issue) => ({
      ...issue,
      attachments: JSON.parse(issue.attachments),
      lastProgressAt: lastProgressMap.get(issue.id) ?? null,
    }));

    res.json({
      data: dataWithParsedAttachments,
      pagination: {
        total,
        page: p,
        pageSize: ps,
        totalPages: Math.ceil(total / ps),
      },
    });
  } catch (error) {
    console.error('Get issues error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/export/csv', async (req: Request, res: Response) => {
  try {
    const { status, category, assignee, applicant, search, lang = 'zh', assigneeIsNull } = req.query;

    const where: Record<string, unknown> = {};
    if (status && VALID_STATUSES.includes(status as string)) where.status = status;
    if (category && VALID_CATEGORIES.includes(category as string)) where.category = category;
    if (assignee) {
      if (assignee === '__null__') {
        where.assignee = null;
      } else {
        where.assignee = assignee as string;
      }
    }
    if (assigneeIsNull === 'true') where.assignee = null;
    if (applicant) where.applicant = applicant as string;
    if (search) {
      where.OR = [
        { title: { contains: search as string } },
        { applicant: { contains: search as string } },
      ];
    }

    const issues = await prisma.issue.findMany({
      where,
      include: { activities: true },
      orderBy: { createdAt: 'desc' },
      take: 10000,
    });

    const zhLabels: Record<string, string> = {
      research: '型号任务', equipment: '设备', tooling: '工装', safety: '安全',
      quality: '质量', personnel: '人文关怀', other: '其他',
      pending: '待处理', reviewing: '待审核', confirmed: '已完成',
    };
    const enLabels: Record<string, string> = {
      research: 'Research', equipment: 'Equipment', tooling: 'Tooling', safety: 'Safety',
      quality: 'Quality', personnel: 'Personnel', other: 'Other',
      pending: 'Pending', reviewing: 'Reviewing', confirmed: 'Confirmed',
    };
    const labels = lang === 'en' ? enLabels : zhLabels;

    const isZh = lang !== 'en';
    const headers = isZh
      ? ['编号', '标题', '类别', '提交人', '发现时间', '发现地点', '状态', '指派人', '问题描述', '过程进展反馈', '最终处理结果', '完成时间']
      : ['ID', 'Title', 'Category', 'Applicant', 'FoundAt', 'Location', 'Status', 'Assignee', 'Description', 'ProgressUpdates', 'FinalResult', 'CompletedAt'];

    const escapeCsvField = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const confirmedActs: Record<number, string | null> = {};
    const processActs: Record<number, string | null> = {};
    const progressActs: Record<number, string | null> = {};
    issues.forEach((issue) => {
      const activities = issue.activities || [];
      for (const a of activities) {
        if (a.action === 'confirmed' || a.action === 'completed') {
          confirmedActs[issue.id] = a.createdAt.toISOString();
        }
        if (a.action === 'processed' || a.action === 'completed') {
          processActs[issue.id] = a.comment;
        }
        // 进展反馈每个问题只有一条，正文即完整的历次记录
        if (a.action === 'progress') {
          progressActs[issue.id] = a.comment;
        }
      }
    });

    const rows = issues.map((issue, idx) => [
      idx + 1,
      escapeCsvField(issue.title),
      escapeCsvField(labels[issue.category] || issue.category),
      escapeCsvField(issue.applicant),
      issue.foundAt ? escapeCsvField(issue.foundAt) : '',
      issue.location ? escapeCsvField(issue.location) : '',
      escapeCsvField(labels[issue.status] || issue.status),
      issue.assignee ? escapeCsvField(issue.assignee) : '',
      escapeCsvField(issue.description || ''),
      progressActs[issue.id] ? escapeCsvField(progressActs[issue.id]!) : '',
      processActs[issue.id] ? escapeCsvField(processActs[issue.id]!) : '',
      confirmedActs[issue.id] ? escapeCsvField(new Date(confirmedActs[issue.id]!).toLocaleString(isZh ? 'zh-CN' : 'en-US')) : '',
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const bom = '\uFEFF';

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="issues_${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(bom + csv);
  } catch (error) {
    console.error('Export CSV error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid id' });
      return;
    }

    const issue = await prisma.issue.findUnique({ where: { id } });
    if (!issue) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    res.json({ ...issue, attachments: JSON.parse(issue.attachments) });
  } catch (error) {
    console.error('Get issue error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid id' });
      return;
    }

    const { title, description, category, status, assignee, foundAt, location } = req.body;
    const data: Record<string, unknown> = {};

    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    // 修改问题类型：仅提出人、领导、被指派人有权限
    if (category !== undefined) {
      if (!VALID_CATEGORIES.includes(category)) {
        res.status(400).json({ error: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}` });
        return;
      }
      const existing = await prisma.issue.findUnique({
        where: { id },
        select: { applicant: true, assignee: true },
      });
      if (!existing) {
        res.status(404).json({ error: 'Issue not found' });
        return;
      }
      const operator = req.user!.username;
      const role = req.user!.role;
      const allowed =
        role === 'leader' || role === 'admin' ||
        operator === existing.applicant || operator === existing.assignee;
      if (!allowed) {
        res.status(403).json({ error: 'No permission to change category' });
        return;
      }
      data.category = category;
    }
    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
        return;
      }
      data.status = status;
    }
    if (assignee !== undefined) data.assignee = assignee;
    if (foundAt !== undefined) data.foundAt = foundAt;
    if (location !== undefined) data.location = location;

    const issue = await prisma.issue.update({
      where: { id },
      data,
    });

    res.json({ ...issue, attachments: JSON.parse(issue.attachments) });
  } catch (error: unknown) {
    const err = error as { code?: string };
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }
    console.error('Update issue error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid id' });
      return;
    }

    await prisma.issue.delete({ where: { id } });
    res.json({ message: 'Issue deleted' });
  } catch (error: unknown) {
    const err = error as { code?: string };
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }
    console.error('Delete issue error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;