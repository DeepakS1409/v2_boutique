import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  Eye,
  Globe,
  MonitorSmartphone,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AdminImageLightbox } from '@/components/admin/AdminImageLightbox';
import { Button, OrderItemThumb } from '@/components/ui';
import {
  fetchAdminDashboardSummary,
  type AdminDashboardSummary,
} from '@/services/adminDashboardService';
import {
  fetchVisitorAnalytics,
  type VisitorAnalyticsReport,
  type VisitorSeriesPoint,
} from '@/services/adminAnalyticsService';

type AnalyticsTab = 'visitors' | 'sales';
type ChartMode = 'daily7' | 'daily30' | 'monthly12' | 'comparison';

function InteractiveAnalyticsChart({
  points,
  mode,
}: {
  points: VisitorSeriesPoint[];
  mode: ChartMode;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = useMemo(() => {
    let m = 1;
    for (const p of points) {
      if (p.visitors > m) m = p.visitors;
      if (mode === 'comparison' && p.pageViews > m) m = p.pageViews;
    }
    return m;
  }, [points, mode]);

  if (points.length === 0) {
    return (
      <div
        style={{
          padding: '2rem',
          textAlign: 'center',
          color: 'var(--admin-text-muted)',
          fontSize: '0.875rem',
        }}
      >
        No visitor data recorded for this period yet.
      </div>
    );
  }

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;
  const labelStep = points.length > 16 ? Math.ceil(points.length / 8) : 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          fontSize: '0.75rem',
          color: 'var(--admin-text-muted)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                background: 'var(--admin-accent, #8b5e3c)',
                display: 'inline-block',
              }}
            />
            Unique Visitors
          </span>
          {mode === 'comparison' && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  background: '#0f766e',
                  display: 'inline-block',
                }}
              />
              Page Views
            </span>
          )}
        </div>
        <div style={{ minHeight: '1.1rem', fontWeight: 500, color: 'var(--admin-text, inherit)' }}>
          {activePoint
            ? `${activePoint.date ?? activePoint.month ?? activePoint.label}: ${activePoint.visitors} visitor(s) • ${activePoint.pageViews} page view(s)`
            : 'Hover or tap a bar to inspect IST totals'}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: points.length > 20 ? '3px' : '8px',
          height: 190,
          paddingTop: '1rem',
          paddingBottom: '0.25rem',
          borderBottom: '1px solid var(--admin-border)',
          overflowX: 'auto',
        }}
      >
        {points.map((pt, idx) => {
          const vHeight = pt.visitors > 0 ? Math.max(4, Math.round((pt.visitors / maxVal) * 150)) : 2;
          const pHeight =
            pt.pageViews > 0 ? Math.max(4, Math.round((pt.pageViews / maxVal) * 150)) : 2;
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={`${pt.date ?? pt.month ?? pt.label}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => setHoveredIdx(idx)}
              style={{
                flex: '1 1 0',
                minWidth: points.length > 20 ? 10 : 22,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                height: '100%',
                cursor: 'pointer',
                opacity: hoveredIdx !== null && !isHovered ? 0.65 : 1,
                transition: 'opacity 150ms ease',
              }}
              title={`${pt.label}: ${pt.visitors} visitors, ${pt.pageViews} views`}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 2,
                  width: '100%',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: mode === 'comparison' ? '45%' : '70%',
                    maxWidth: 24,
                    height: vHeight,
                    borderRadius: '4px 4px 0 0',
                    background: 'var(--admin-accent, #8b5e3c)',
                    transition: 'height 200ms ease',
                  }}
                />
                {mode === 'comparison' && (
                  <div
                    style={{
                      width: '45%',
                      maxWidth: 24,
                      height: pHeight,
                      borderRadius: '4px 4px 0 0',
                      background: '#0f766e',
                      transition: 'height 200ms ease',
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '4px',
          fontSize: '0.68rem',
          color: 'var(--admin-text-muted)',
        }}
      >
        {points.map((pt, idx) => (
          <span
            key={`lbl-${idx}`}
            style={{
              flex: '1 1 0',
              textAlign: 'center',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              visibility: idx % labelStep === 0 || idx === points.length - 1 ? 'visible' : 'hidden',
            }}
          >
            {pt.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function BreakdownBarList({
  items,
}: {
  items: Array<{ key: string; label: string; value: number }>;
}) {
  const total = items.reduce((acc, item) => acc + item.value, 0);
  if (total === 0) {
    return (
      <p style={{ color: 'var(--admin-text-muted)', fontSize: '0.85rem' }}>
        No recorded data yet.
      </p>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {items.map((item) => {
        const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
        return (
          <div key={item.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.82rem',
                fontWeight: 500,
              }}
            >
              <span>{item.label}</span>
              <span>
                <strong>{item.value}</strong>{' '}
                <span style={{ color: 'var(--admin-text-muted)', fontSize: '0.75rem' }}>
                  ({pct}%)
                </span>
              </span>
            </div>
            <div
              style={{
                height: 7,
                borderRadius: 999,
                background: 'var(--admin-border)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  borderRadius: 999,
                  background: 'var(--admin-accent, #8b5e3c)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AdminAnalyticsPage() {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('visitors');
  const [chartMode, setChartMode] = useState<ChartMode>('daily7');

  // Visitor analytics state
  const [visitorReport, setVisitorReport] = useState<VisitorAnalyticsReport | null>(null);
  const [visitorLoading, setVisitorLoading] = useState(true);
  const [visitorError, setVisitorError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Existing sales analytics state
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [salesLoading, setSalesLoading] = useState(true);
  const [salesError, setSalesError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ title: string; subtitle?: string; url: string } | null>(null);

  const loadVisitorAnalytics = useCallback(
    async (overrideRange?: { startDate?: string; endDate?: string }) => {
      setVisitorLoading(true);
      setVisitorError(null);
      try {
        const report = await fetchVisitorAnalytics({
          startDate: overrideRange ? overrideRange.startDate : startDate || undefined,
          endDate: overrideRange ? overrideRange.endDate : endDate || undefined,
        });
        setVisitorReport(report);
        if (!startDate && report.dateRange.startDate) setStartDate(report.dateRange.startDate);
        if (!endDate && report.dateRange.endDate) setEndDate(report.dateRange.endDate);
      } catch (err) {
        setVisitorError(
          err instanceof Error ? err.message : 'Could not load website visitor analytics.'
        );
      } finally {
        setVisitorLoading(false);
      }
    },
    [startDate, endDate]
  );

  const loadSalesAnalytics = useCallback(async () => {
    setSalesLoading(true);
    setSalesError(null);
    try {
      const data = await fetchAdminDashboardSummary();
      setSummary(data);
    } catch (err) {
      setSalesError(err instanceof Error ? err.message : 'Could not load sales analytics data.');
    } finally {
      setSalesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVisitorAnalytics({});
    void loadSalesAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeChartPoints = useMemo(() => {
    if (!visitorReport) return [];
    switch (chartMode) {
      case 'daily7':
        return visitorReport.charts.daily7;
      case 'daily30':
        return visitorReport.charts.daily30;
      case 'monthly12':
        return visitorReport.charts.monthly12;
      case 'comparison':
        return visitorReport.charts.dateRangeSeries;
    }
  }, [visitorReport, chartMode]);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      {/* Top Tab Switcher */}
      <div
        className="v2-admin-card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          padding: '0.85rem 1.15rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <Button
            type="button"
            variant={activeTab === 'visitors' ? 'primary' : 'outline'}
            size="sm"
            leftIcon={<Users size={14} />}
            onClick={() => setActiveTab('visitors')}
          >
            Website Visitor Analytics
          </Button>
          <Button
            type="button"
            variant={activeTab === 'sales' ? 'primary' : 'outline'}
            size="sm"
            leftIcon={<BarChart3 size={14} />}
            onClick={() => setActiveTab('sales')}
          >
            Sales Analytics
          </Button>
        </div>

        <span style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
          Reporting Timezone: <strong>IST (Asia/Kolkata)</strong>
        </span>
      </div>

      {activeTab === 'visitors' ? (
        visitorLoading && !visitorReport ? (
          <div className="v2-admin-card" aria-busy="true">
            <p style={{ color: 'var(--admin-text-muted)' }}>Loading website visitor analytics...</p>
          </div>
        ) : visitorError && !visitorReport ? (
          <div className="v2-admin-card" role="alert">
            <div className="v2-admin-alert v2-admin-alert--error">{visitorError}</div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw size={14} />}
              onClick={() => void loadVisitorAnalytics()}
            >
              Retry
            </Button>
          </div>
        ) : visitorReport ? (
          <>
            {/* Date Range Filter Bar */}
            <div
              className="v2-admin-card"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
                <Calendar size={16} style={{ color: 'var(--admin-accent)' }} />
                <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                  From:{' '}
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    style={{
                      marginLeft: 4,
                      padding: '0.35rem 0.5rem',
                      borderRadius: 8,
                      border: '1px solid var(--admin-border)',
                      background: 'transparent',
                      color: 'inherit',
                      fontSize: '0.8rem',
                    }}
                  />
                </label>
                <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                  To:{' '}
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    style={{
                      marginLeft: 4,
                      padding: '0.35rem 0.5rem',
                      borderRadius: 8,
                      border: '1px solid var(--admin-border)',
                      background: 'transparent',
                      color: 'inherit',
                      fontSize: '0.8rem',
                    }}
                  />
                </label>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void loadVisitorAnalytics({ startDate, endDate })}
                  disabled={visitorLoading}
                >
                  Apply Filter
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                    void loadVisitorAnalytics({ startDate: undefined, endDate: undefined });
                  }}
                  disabled={visitorLoading}
                >
                  Reset
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw size={14} />}
                onClick={() => void loadVisitorAnalytics()}
                disabled={visitorLoading}
              >
                {visitorLoading ? 'Refreshing...' : 'Refresh'}
              </Button>
            </div>

            {visitorError && (
              <div className="v2-admin-alert v2-admin-alert--error">{visitorError}</div>
            )}

            {/* 8 Visitor KPI Cards */}
            <div className="v2-admin-stats">
              <div className="v2-admin-card">
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                  Total Unique Visitors
                </span>
                <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                  {visitorReport.summary.totalUniqueVisitors}
                </strong>
              </div>

              <div className="v2-admin-card">
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                  Today&apos;s Unique Visitors
                </span>
                <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                  {visitorReport.summary.todayUniqueVisitors}
                </strong>
              </div>

              <div className="v2-admin-card">
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                  Yesterday&apos;s Visitors
                </span>
                <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                  {visitorReport.summary.yesterdayVisitors}
                </strong>
              </div>

              <div className="v2-admin-card">
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                  This Week&apos;s Visitors
                </span>
                <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                  {visitorReport.summary.thisWeekVisitors}
                </strong>
              </div>

              <div className="v2-admin-card">
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                  This Month&apos;s Visitors
                </span>
                <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                  {visitorReport.summary.thisMonthVisitors}
                </strong>
              </div>

              <div className="v2-admin-card">
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                  Total Page Views
                </span>
                <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                  {visitorReport.summary.totalPageViews}
                </strong>
              </div>

              <div className="v2-admin-card">
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Activity size={13} style={{ color: visitorReport.summary.onlineVisitors > 0 ? '#16a34a' : 'var(--admin-text-muted)' }} />
                  Currently Online (2m)
                </span>
                <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                  {visitorReport.summary.onlineVisitors}
                </strong>
              </div>

              <div className="v2-admin-card">
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                  Avg Pages / Visitor
                </span>
                <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                  {visitorReport.summary.avgPagesPerVisitor}
                </strong>
              </div>
            </div>

            {/* Interactive Charts */}
            <div className="v2-admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <TrendingUp size={18} style={{ color: 'var(--admin-accent)' }} />
                  <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Visitor Traffic Trends (IST)</h2>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {[
                    { id: 'daily7', label: 'Last 7 Days' },
                    { id: 'daily30', label: 'Last 30 Days' },
                    { id: 'monthly12', label: 'Last 12 Months' },
                    { id: 'comparison', label: 'Visitors vs Page Views' },
                  ].map((tab) => (
                    <Button
                      key={tab.id}
                      type="button"
                      size="sm"
                      variant={chartMode === tab.id ? 'primary' : 'outline'}
                      onClick={() => setChartMode(tab.id as ChartMode)}
                    >
                      {tab.label}
                    </Button>
                  ))}
                </div>
              </div>

              <InteractiveAnalyticsChart points={activeChartPoints} mode={chartMode} />
            </div>

            {/* Traffic Sources & Devices */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 'var(--space-5)',
              }}
            >
              <div className="v2-admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Globe size={17} style={{ color: 'var(--admin-accent)' }} />
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Traffic Sources</h3>
                </div>
                <BreakdownBarList
                  items={visitorReport.breakdowns.trafficSources.map((s) => ({
                    key: s.key,
                    label: s.label,
                    value: s.visitors,
                  }))}
                />
              </div>

              <div className="v2-admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MonitorSmartphone size={17} style={{ color: 'var(--admin-accent)' }} />
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Device Categories</h3>
                </div>
                <BreakdownBarList
                  items={visitorReport.breakdowns.deviceCategories.map((d) => ({
                    key: d.key,
                    label: d.label,
                    value: d.visitors,
                  }))}
                />
              </div>
            </div>

            {/* Most Visited Pages & Most Viewed Products */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: 'var(--space-5)',
              }}
            >
              <div className="v2-admin-card" style={{ padding: 0 }}>
                <div style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Eye size={16} style={{ color: 'var(--admin-accent)' }} />
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Most Visited Pages</h3>
                </div>
                {visitorReport.breakdowns.topPages.length === 0 ? (
                  <p style={{ padding: 'var(--space-4)', color: 'var(--admin-text-muted)', fontSize: '0.85rem' }}>
                    No page views recorded in this range.
                  </p>
                ) : (
                  <div className="v2-admin-table-wrap" style={{ border: 0 }}>
                    <table className="v2-admin-table">
                      <thead>
                        <tr>
                          <th>Page Path</th>
                          <th>Views</th>
                          <th>Visitors</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visitorReport.breakdowns.topPages.map((pg) => (
                          <tr key={pg.path}>
                            <td style={{ wordBreak: 'break-word' }}>
                              <strong>{pg.path}</strong>
                            </td>
                            <td>{pg.views}</td>
                            <td>{pg.uniqueVisitors}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="v2-admin-card" style={{ padding: 0 }}>
                <div style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ShoppingBag size={16} style={{ color: 'var(--admin-accent)' }} />
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Most Viewed Products</h3>
                </div>
                {visitorReport.breakdowns.topProducts.length === 0 ? (
                  <p style={{ padding: 'var(--space-4)', color: 'var(--admin-text-muted)', fontSize: '0.85rem' }}>
                    No product detail views recorded in this range.
                  </p>
                ) : (
                  <div className="v2-admin-table-wrap" style={{ border: 0 }}>
                    <table className="v2-admin-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Views</th>
                          <th>Visitors</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visitorReport.breakdowns.topProducts.map((prod) => (
                          <tr key={prod.slug}>
                            <td style={{ wordBreak: 'break-word' }}>
                              <strong>{prod.name}</strong>
                            </td>
                            <td>{prod.views}</td>
                            <td>{prod.uniqueVisitors}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Approximate Visitor Locations (only when reliably available) */}
            <div className="v2-admin-card" style={{ padding: 0 }}>
              <div style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--admin-border)' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                  Visitor Locations (Country / City)
                </h3>
              </div>
              {visitorReport.breakdowns.locations.length === 0 ? (
                <p style={{ padding: 'var(--space-4)', color: 'var(--admin-text-muted)', fontSize: '0.85rem' }}>
                  No verified location headers recorded yet (locations appear automatically when edge geo headers are present).
                </p>
              ) : (
                <div className="v2-admin-table-wrap" style={{ border: 0 }}>
                  <table className="v2-admin-table">
                    <thead>
                      <tr>
                        <th>Country</th>
                        <th>City</th>
                        <th>Visitors</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visitorReport.breakdowns.locations.map((loc, idx) => (
                        <tr key={`${loc.country}-${loc.city ?? idx}`}>
                          <td><strong>{loc.country}</strong></td>
                          <td>{loc.city || '—'}</td>
                          <td>{loc.visitors}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        ) : null
      ) : salesLoading ? (
        <div className="v2-admin-card" aria-busy="true">
          <p style={{ color: 'var(--admin-text-muted)' }}>Loading sales analytics...</p>
        </div>
      ) : salesError || !summary ? (
        <div className="v2-admin-card" role="alert">
          <div className="v2-admin-alert v2-admin-alert--error">
            {salesError ?? 'Sales analytics data is unavailable.'}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw size={14} />}
            onClick={() => void loadSalesAnalytics()}
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          <div className="v2-admin-stats">
            <div className="v2-admin-card">
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                Gross Revenue
              </span>
              <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                {formatMoney(summary.metrics.totalSales)}
              </strong>
            </div>

            <div className="v2-admin-card">
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                Average Order Value
              </span>
              <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                {formatMoney(
                  summary.metrics.totalOrders > 0
                    ? summary.metrics.totalSales / summary.metrics.totalOrders
                    : 0
                )}
              </strong>
            </div>

            <div className="v2-admin-card">
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                Delivered Orders
              </span>
              <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                {summary.orderStatusSummary.delivered ?? 0}
              </strong>
            </div>

            <div className="v2-admin-card">
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                Low Stock SKUs
              </span>
              <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                {summary.lowStockAlerts.length}
              </strong>
            </div>
          </div>

          <div className="v2-admin-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <BarChart3 size={18} style={{ color: 'var(--admin-accent)' }} />
                <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Daily Sales Breakdown (Last 7 Days)</h2>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw size={14} />}
                onClick={() => void loadSalesAnalytics()}
              >
                Refresh
              </Button>
            </div>

            <div className="v2-admin-table-wrap">
              <table className="v2-admin-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Day</th>
                    <th>Orders</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.salesOverview.map((day) => (
                    <tr key={day.date}>
                      <td>{day.date}</td>
                      <td>{day.label}</td>
                      <td>{day.orders}</td>
                      <td><strong>{formatMoney(day.sales)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="v2-admin-card" style={{ padding: 0 }}>
            <div style={{ padding: 'var(--space-5)', borderBottom: '1px solid var(--admin-border)' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Best-Selling Product Performance</h2>
            </div>

            {summary.bestSellingProducts.length === 0 ? (
              <div style={{ padding: 'var(--space-5)', color: 'var(--admin-text-muted)', fontSize: '0.875rem' }}>
                No product sales data recorded yet.
              </div>
            ) : (
              <div className="v2-admin-table-wrap" style={{ border: 0 }}>
                <table className="v2-admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Units Sold</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.bestSellingProducts.map((item) => (
                      <tr key={item.productId}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                            <OrderItemThumb
                              src={item.image}
                              alt={item.name}
                              size="sm"
                              onClick={
                                item.image
                                  ? () =>
                                      setPreview({
                                        title: item.name,
                                        subtitle: `${item.unitsSold} units sold`,
                                        url: item.image,
                                      })
                                  : undefined
                              }
                            />
                            <strong>{item.name}</strong>
                          </div>
                        </td>
                        <td>{item.unitsSold}</td>
                        <td><strong>{formatMoney(item.revenue)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <AdminImageLightbox
        open={Boolean(preview)}
        title={preview?.title ?? ''}
        subtitle={preview?.subtitle}
        images={preview ? [{ url: preview.url, label: preview.title }] : []}
        onClose={() => setPreview(null)}
      />
    </div>
  );
}
