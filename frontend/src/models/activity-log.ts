export type ActivityLogTargetType = 'user' | 'entry' | 'category';

export interface ActivityLog {
  _id: string;
  userId: string;
  userLogin: string;
  targetType: ActivityLogTargetType;
  action: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface ActivityLogQuery {
  page: number;
  limit: number;
  targetType?: ActivityLogTargetType;
  dateFrom?: string; // data w formacie RRRR-MM-DD
  dateTo?: string; // data w formacie RRRR-MM-DD
}

export interface ActivityLogsResponse {
  logs: ActivityLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
