import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Download,
  Eye,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Tag,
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

export function AdminShippingLabelsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rows, setRows] = useState<ShippingLabelSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [scanInput, setScanInput] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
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
      setRows(data);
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
    }
  };

  const handlePreview = async (orderId: string) => {
    setBusyOrderId(orderId);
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
    }
  };

  const handleDownloadPdf = async (orderId: string, orderNumber: string) => {
    setBusyOrderId(orderId);
    setError('');
    try {
      await downloadShippingLabelPdf(orderId, orderNumber);
      await loadRows(search);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to download PDF label.'
      );
    } finally {
      setBusyOrderId(null);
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      {/* Search + Scan Controls */}
      <div
        className="v2-admin-card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-4)',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <form
          onSubmit={handleSearchSubmit}
          style={{ display: 'flex', gap: 'var(--space-2)', flex: '1 1 18rem' }}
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
              onChange={(e) => setSearch(e.target.value)}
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
          style={{ display: 'flex', gap: 'var(--space-2)', flex: '1 1 18rem' }}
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
            {scanning ? 'Lookup...' : 'Scan / Lookup'}
          </Button>
        </form>
      </div>

      {error ? (
        <div className="v2-admin-alert v2-admin-alert--error" role="alert">
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className="v2-admin-alert v2-admin-alert--success" role="status">
          {notice}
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
                onClick={() => void handleGenerate(activeDetail.label.order.id)}
              >
                <RefreshCw size={14} />
                <span>Regenerate</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  void handleDownloadPdf(
                    activeDetail.label.order.id,
                    activeDetail.label.order.orderNumber
                  )
                }
              >
                <Download size={14} />
                <span>Download PDF</span>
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
              <th>Order ID</th>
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
                <td colSpan={6} className="type-body-sm text-secondary">
                  Loading orders...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="type-body-sm text-secondary">
                  No orders found.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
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
                      {row.customerMobile || row.deliveryCity}
                    </div>
                  </td>
                  <td>
                    <strong>{formatMoney(row.totalAmount)}</strong>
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
                        : 'Not Generated'}
                    </Badge>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <Button
                        type="button"
                        variant={row.hasLabel ? 'outline' : 'primary'}
                        size="sm"
                        disabled={busyOrderId === row.orderId}
                        onClick={() => void handleGenerate(row.orderId)}
                      >
                        <Tag size={13} />
                        <span>{row.hasLabel ? 'Regenerate' : 'Generate'}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyOrderId === row.orderId}
                        onClick={() => void handlePreview(row.orderId)}
                      >
                        <Eye size={13} />
                        <span>Preview</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyOrderId === row.orderId}
                        onClick={() =>
                          void handleDownloadPdf(row.orderId, row.orderNumber)
                        }
                      >
                        <Download size={13} />
                        <span>PDF</span>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
