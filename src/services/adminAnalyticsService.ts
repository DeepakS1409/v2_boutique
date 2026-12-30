import { apiRequest } from '@/lib/apiClient';

export interface VisitorSeriesPoint {
  date?: string;
  month?: string;
  label: string;
  visitors: number;
  pageViews: number;
}

export interface VisitorAnalyticsReport {
  timezone: string;
  generatedAtIst: string;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  summary: {
    totalUniqueVisitors: number;
    todayUniqueVisitors: number;
    yesterdayVisitors: number;
    thisWeekVisitors: number;
    thisMonthVisitors: number;
    totalPageViews: number;
    onlineVisitors: number;
    avgPagesPerVisitor: number;
  };
  charts: {
    daily7: VisitorSeriesPoint[];
    daily30: VisitorSeriesPoint[];
    monthly12: VisitorSeriesPoint[];
    dateRangeSeries: VisitorSeriesPoint[];
  };
  breakdowns: {
    topPages: Array<{
      path: string;
      title: string;
      views: number;
      uniqueVisitors: number;
    }>;
    topProducts: Array<{
      slug: string;
      name: string;
      views: number;
      uniqueVisitors: number;
    }>;
    trafficSources: Array<{
      key: string;
      label: string;
      visitors: number;
    }>;
    deviceCategories: Array<{
      key: string;
      label: string;
      visitors: number;
    }>;
    locations: Array<{
      country: string;
      city: string | null;
      visitors: number;
    }>;
  };
}

export async function fetchVisitorAnalytics(params?: {
  startDate?: string;
  endDate?: string;
}): Promise<VisitorAnalyticsReport> {
  const qs = new URLSearchParams();
  if (params?.startDate) qs.set('start_date', params.startDate);
  if (params?.endDate) qs.set('end_date', params.endDate);
  const query = qs.toString();
  return apiRequest<VisitorAnalyticsReport>(
    `/admin/visitor-analytics${query ? `?${query}` : ''}`,
    { auth: true }
  );
}
