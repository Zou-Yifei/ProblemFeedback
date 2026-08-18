import api from './request';
import type { Activity, CreateActivityData } from '@/types/activity';

export const activityApi = {
  getList: async (issueId: number): Promise<Activity[]> => {
    const res = await api.get(`/activities/${issueId}`);
    return res.data;
  },

  create: async (issueId: number, data: CreateActivityData, files?: File[]): Promise<Activity> => {
    if (files && files.length > 0) {
      const formData = new FormData();
      formData.append('action', data.action);
      if (data.comment) formData.append('comment', data.comment);
      if (data.assignee) formData.append('assignee', data.assignee);
      files.forEach((file) => formData.append('attachments', file));
      const res = await api.post(`/activities/${issueId}`, formData);
      return res.data;
    }
    const res = await api.post(`/activities/${issueId}`, data);
    return res.data;
  },
};