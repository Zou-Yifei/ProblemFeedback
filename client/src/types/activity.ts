// progress = 责任人反馈进展，remark = 领导补充意见；两者均不改变问题状态
export type ActivityAction = 'created' | 'assigned' | 'processed' | 'confirmed' | 'rejected' | 'progress' | 'remark';

export interface Activity {
  id: number;
  issueId: number;
  action: ActivityAction;
  operator: string;
  comment: string | null;
  attachments: string[];
  createdAt: string;
}

export interface CreateActivityData {
  action: ActivityAction;
  comment?: string;
  assignee?: string;
}