export type IssueCategory = 'research' | 'equipment' | 'tooling' | 'safety' | 'quality' | 'personnel' | 'other';

export type IssueStatus = 'pending' | 'reviewing' | 'confirmed';

export interface Issue {
  id: number;
  title: string;
  description: string;
  category: IssueCategory;
  applicant: string;
  foundAt: string | null;
  location: string | null;
  status: IssueStatus;
  assignee: string | null;
  attachments: string[];
  createdAt: string;
  updatedAt: string;
  // 最近一次进展反馈的时间；尚无反馈时为指派时间，未指派则为 null
  lastProgressAt?: string | null;
}

export interface IssueFormData {
  title: string;
  description: string;
  category: IssueCategory;
  applicant: string;
  foundAt?: string;
  location?: string;
  assignee?: string;
}

export interface PaginationInfo {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface IssueListResponse {
  data: Issue[];
  pagination: PaginationInfo;
}

export interface IssueQueryParams {
  status?: string;
  category?: string;
  assignee?: string;
  applicant?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}