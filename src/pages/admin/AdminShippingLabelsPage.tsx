import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Package,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Tag,
  X,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Badge, Button } from '@/components/ui';
import {
  downloadShippingLabelPdf,
  fetchShippingLabelDetail,
  fetchShippingLabels,
  generateShippingLabel,
  scanShippingLabelCode,
  type ShippingLabelDetailResponse,
  type ShippingLabelSummaryRow,
} from '@/services/adminShippingLabelService';

type LabelFilter = 'all' | 'ready' | 'pending';

export function AdminShippingLabelsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rows, setRows] = useState<ShippingLabelSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [labelFilter, setLabelFilter] = useState<LabelFilter>('all');
  const [scanInput, setScanInput] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'generate' | 'preview' | 'pdf' | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeDetail, setActiveDetail] =
    useState<ShippingLabelDetailResponse | null>(null);

  const loadRows = useCallback(async (q?: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchShippingLabels(q);
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load shipping labels.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const handleScanCode = useCallback(async (rawCode: string) => {
    const clean = rawCode.trim();
    if (!clean) return;
    setScanning(true);
    setError('');
    setNotice('');
    try {
      const detail = await scanShippingLabelCode(clean);
      setActiveDetail(detail);
      setNotice(`Loaded order ${detail.label.order.orderNumber} from scanned code.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No matching order found for code.'
      );
    } finally {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    const scanParam = searchParams.get('scan');
    if (scanParam) {
      setScanInput(scanParam);
      void handleScanCode(scanParam);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, handleScanCode]);

  const handleGenerate = async (orderId: string) => {
    setBusyOrderId(orderId);
    setBusyAction('generate');
    setError('');
    setNotice('');
    try {
      const detail = await generateShippingLabel(orderId);
      setActiveDetail(detail);
      setNotice(
        `Shipping label ${detail.label.label.labelCode} ready (generated ${detail.label.label.generatedCount}×).`
      );
      await loadRows(search);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate shipping label.'
      );
    } finally {
      setBusyOrderId(null);
      setBusyAction(null);
    }
  };

  const handlePreview = async (orderId: string) => {
    setBusyOrderId(orderId);
    setBusyAction('preview');
    setError('');
    try {
      const detail = await fetchShippingLabelDetail(orderId);
      setActiveDetail(detail);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load label preview.'
      );
    } finally {
      setBusyOrderId(null);
      setBusyAction(null);
    }
  };

  const handleDownloadPdf = async (orderId: string, orderNumber: string) => {
    setBusyOrderId(orderId);
    setBusyAction('pdf');
    setError('');
    setNotice('');
    try {
      await downloadShippingLabelPdf(orderId, orderNumber);
      setNotice(`Downloaded V2-Label-${orderNumber}.pdf.`);
      await loadRows(search);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to download PDF label.'
      );
    } finally {
      setBusyOrderId(null);
      setBusyAction(null);
    }
  };

  const handlePrint = (html: string) => {
    const win = window.open('', '_blank', 'width=520,height=760');
    if (!win) {
      setError('Pop-up blocked. Please allow pop-ups to print the shipping label.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 300);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void loadRows(search);
  };

  const handleScanSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleScanCode(scanInput);
  };

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  const summary = useMemo(() => {
    const total = rows.length;
    const ready = rows.filter((r) => r.hasLabel).length;
    return {
      total,
      ready,
      pending: total - ready,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (labelFilter === 'ready') return rows.filter((r) => r.hasLabel);
    if (labelFilter === 'pending') return rows.filter((r) => !r.hasLabel);
    return rows;
  }, [rows, labelFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      {/* Header & Refresh */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-3)',
        }}
      >
        <div>
          <h2 className="type-h3" style={{ margin: 0 }}>
            Shipping Labels &amp; Invoices
          </h2>
          <p className="type-body-sm text-secondary" style={{ margin: '4px 0 0' }}>
            Generate A6 courier labels, scan barcodes or QR codes, and export print-ready PDFs.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={() => void loadRows(search)}
        >
          <RefreshCw size={14} />
          <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
        </Button>
      </div>

      {/* Compact Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 'var(--space-3)',
        }}
      >
        <div className="v2-admin-card" style={{ padding: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span className="type-caption text-muted">TOTAL ORDERS</span>
            <Package size={15} style={{ color: 'var(--color-accent-gold, #C9A96E)' }} />
          </div>
          <div className="type-h3" style={{ margin: 0 }}>{summary.total}</div>
        </div>

        <div className="v2-admin-card" style={{ padding: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span className="type-caption text-muted">LABELS READY</span>
            <CheckCircle2 size={15} style={{ color: '#4ADE80' }} />
          </div>
          <div className="type-h3" style={{ margin: 0 }}>{summary.ready}</div>
        </div>

        <div className="v2-admin-card" style={{ padding: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span className="type-caption text-muted">PENDING LABELS</span>
            <Clock size={15} style={{ color: '#FBBF24' }} />
          </div>
          <div className="type-h3" style={{ margin: 0 }}>{summary.pending}</div>
        </div>
      </div>

      {/* Search + Scan Toolbar */}
      <div
        className="v2-admin-card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 'var(--space-4)',
          alignItems: 'center',
        }}
      >
        <form
          onSubmit={handleSearchSubmit}
          style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}
        >
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-text-muted)',
              }}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                const next = e.target.value;
                setSearch(next);
                if (!next.trim()) void loadRows('');
              }}
              placeholder="Search order ID, customer name or phone..."
              className="v2-field__input"
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>
          <Button type="submit" variant="outline" size="sm">
            Search
          </Button>
        </form>

        <form
          onSubmit={handleScanSubmit}
          style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}
        >
          <div style={{ position: 'relative', flex: 1 }}>
            <QrCode
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-text-muted)',
              }}
            />
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Scan barcode or QR code (V2LBL-...)"
              className="v2-field__input"
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>
          <Button type="submit" variant="primary" size="sm" disabled={scanning}>
            {scanning ? 'Looking up...' : 'Lookup'}
          </Button>
        </form>
      </div>

      {/* Filter Pills */}
      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        {(
          [
            { id: 'all', label: `All (${summary.total})` },
            { id: 'pending', label: `Pending (${summary.pending})` },
            { id: 'ready', label: `Generated (${summary.ready})` },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setLabelFilter(pill.id)}
            className={`v2-admin-pill ${labelFilter === pill.id ? 'v2-admin-pill--active' : ''}`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {error ? (
        <div
          className="v2-admin-alert v2-admin-alert--error"
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
            flexWrap: 'wrap',
          }}
        >
          <span>{error}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadRows(search)}>
            Retry
          </Button>
        </div>
      ) : null}

      {notice ? (
        <div
          className="v2-admin-alert v2-admin-alert--success"
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
          }}
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss notice"
            style={{
              background: 'none',
              border: 'none',
              color: 'inherit',
              cursor: 'pointer',
              padding: '2px',
            }}
          >
            <X size={14} />
          </button>
        </div>
      ) : null}

      {/* Label Preview Panel (Matches Printed Output 1:1) */}
      {activeDetail ? (
        <div className="v2-admin-card">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 'var(--space-3)',
              marginBottom: 'var(--space-4)',
            }}
          >
            <div>
              <strong className="type-h4">
                Label Preview — {activeDetail.label.order.orderNumber}
              </strong>
              <div className="type-caption text-muted">
                Code: {activeDetail.label.label.labelCode} · Invoice:{' '}
                {activeDetail.label.label.invoiceNumber} · Seller:{' '}
                {activeDetail.label.seller.name}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busyOrderId === activeDetail.label.order.id}
                onClick={() => void handleGenerate(activeDetail.label.order.id)}
              >
                <RefreshCw size={14} />
                <span>Regenerate</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busyOrderId === activeDetail.label.order.id}
                onClick={() =>
                  void handleDownloadPdf(
                    activeDetail.label.order.id,
                    activeDetail.label.order.orderNumber
                  )
                }
              >
                <Download size={14} />
                <span>
                  {busyOrderId === activeDetail.label.order.id && busyAction === 'pdf'
                    ? 'Downloading...'
                    : 'Download PDF'}
                </span>
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => handlePrint(activeDetail.html)}
              >
                <Printer size={14} />
                <span>Print Label</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setActiveDetail(null)}
              >
                Close
              </Button>
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: 'var(--space-4)',
              borderRadius: '6px',
              border: '1px solid var(--color-border-subtle)',
              overflowX: 'auto',
            }}
          >
            <iframe
              title={`Shipping Label ${activeDetail.label.order.orderNumber}`}
              srcDoc={activeDetail.html}
              style={{
                width: '100%',
                maxWidth: '440px',
                height: '620px',
                border: 'none',
                display: 'block',
                margin: '0 auto',
                backgroundColor: '#FFFFFF',
              }}
            />
          </div>
        </div>
      ) : null}

      {/* Orders Table */}
      <div className="v2-admin-table-wrap">
        <table className="v2-admin-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Est. Delivery</th>
              <th>Label Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 'var(--space-6)', textAlign: 'center' }} className="type-body-sm text-secondary">
                  Loading orders and shipping label statuses...
                </td>
              </tr>
            ) : filteredRows.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
                  <div className="type-body-sm text-secondary" style={{ marginBottom: 'var(--space-2)' }}>
                    {search.trim() || labelFilter !== 'all'
                      ? 'No orders match the current search or filter.'
                      : 'No orders available for shipping labels yet.'}
                  </div>
                  {(search.trim() || labelFilter !== 'all') ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearch('');
                        setLabelFilter('all');
                        void loadRows('');
                      }}
                    >
                      Reset Filters
                    </Button>
                  ) : null}
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const isBusy = busyOrderId === row.orderId;
                return (
                  <tr key={row.orderId}>
                    <td>
                      <strong>{row.orderNumber}</strong>
                      <div className="type-caption text-muted">
                        {row.orderStatus.toUpperCase()} · {row.paymentStatus.toUpperCase()}
                      </div>
                    </td>
                    <td>
                      <div>{row.customerName}</div>
                      <div className="type-caption text-muted">
                        {row.customerMobile || row.deliveryCity || '—'}
                      </div>
                    </td>
                    <td>
                      <strong>{formatMoney(row.totalAmount)}</strong>
                      <div className="type-caption text-muted">
                        {row.itemCount} {row.itemCount === 1 ? 'item' : 'items'}
                      </div>
                    </td>
                    <td className="type-caption">
                      {row.estimatedDeliveryDate
                        ? new Date(row.estimatedDeliveryDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td>
                      <Badge variant={row.hasLabel ? 'accent' : 'outline'}>
                        {row.hasLabel
                          ? `Generated (${row.generatedCount}×)`
                          : 'Pending'}
                      </Badge>
                      {row.labelCode ? (
                        <div className="type-caption text-muted" style={{ marginTop: '4px' }}>
                          {row.labelCode}
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <Button
                          type="button"
                          variant={row.hasLabel ? 'outline' : 'primary'}
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handleGenerate(row.orderId)}
                        >
                          <Tag size={13} />
                          <span>
                            {isBusy && busyAction === 'generate'
                              ? 'Saving...'
                              : row.hasLabel
                                ? 'Regenerate'
                                : 'Generate'}
                          </span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handlePreview(row.orderId)}
                        >
                          <Eye size={13} />
                          <span>{isBusy && busyAction === 'preview' ? 'Opening...' : 'Preview'}</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() =>
                            void handleDownloadPdf(row.orderId, row.orderNumber)
                          }
                        >
                          <Download size={13} />
                          <span>{isBusy && busyAction === 'pdf' ? 'Downloading...' : 'Download PDF'}</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
