import { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Search } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Skeleton } from '../../components/ui';
import { orderService } from '../../services/orderService';

function getErrorMessage(error) {
  return error.response?.data?.message || 'Unable to complete collection. Please retry.';
}

function formatDate(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function CollectionPage() {
  const [pickupCode, setPickupCode] = useState('');
  const [verifiedOrder, setVerifiedOrder] = useState(null);
  const [verificationError, setVerificationError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [readyOrders, setReadyOrders] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setListLoading(true);
    setListError('');
    orderService
      .getAdminOrders('Ready')
      .then((orders) => {
        if (active) setReadyOrders(orders);
      })
      .catch((error) => {
        if (active) setListError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setListLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function verifyCode(event) {
    event.preventDefault();
    setVerifying(true);
    setVerifiedOrder(null);
    setVerificationError('');
    setSuccessMessage('');
    try {
      setVerifiedOrder(await orderService.verifyPickupCode(pickupCode));
    } catch (error) {
      setVerificationError(getErrorMessage(error));
    } finally {
      setVerifying(false);
    }
  }

  async function confirmCollection() {
    if (!verifiedOrder) return;
    setConfirming(true);
    setVerificationError('');
    setSuccessMessage('');
    try {
      const collectedOrder = await orderService.confirmCollection(verifiedOrder._id, pickupCode);
      setVerifiedOrder(collectedOrder);
      setPickupCode('');
      setSuccessMessage('Collection confirmed. Hand the order to the student.');
      setReloadKey((key) => key + 1);
    } catch (error) {
      setVerificationError(getErrorMessage(error));
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-navy">Collection Management</h1>
        <p className="text-sm text-ink-muted">
          Verify the student&apos;s pickup code before handing over a ready order.
        </p>
      </div>

      <Card className="space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-brand-navy">Verify Pickup Code</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Orders can only be collected after the warehouse marks them Ready.
          </p>
        </div>
        <form
          onSubmit={verifyCode}
          className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
        >
          <Input
            id="collection-pickup-code"
            leftIcon={Search}
            label="Pickup code"
            value={pickupCode}
            onChange={(event) => {
              setPickupCode(event.target.value);
              setVerifiedOrder(null);
              setVerificationError('');
              setSuccessMessage('');
            }}
            placeholder="UC-12345"
            autoComplete="off"
            required
          />
          <Button
            type="submit"
            loading={verifying}
            disabled={!pickupCode.trim()}
            className="self-end"
          >
            Verify Code
          </Button>
        </form>

        {verificationError && (
          <p role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">
            {verificationError}
          </p>
        )}
        {successMessage && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl bg-status-green-bg p-3 text-sm font-medium text-status-green"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {successMessage}
          </p>
        )}

        {verifiedOrder && (
          <div className="space-y-4 rounded-2xl border border-surface-border bg-surface-muted p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-semibold text-ink-muted">
                  Order #{String(verifiedOrder._id).slice(-8).toUpperCase()}
                </p>
                <h3 className="mt-1 font-semibold text-brand-navy">
                  {verifiedOrder.userId?.name || 'Student account'}
                </h3>
                <p className="font-mono text-xs text-ink-muted">{verifiedOrder.userId?.usn}</p>
              </div>
              <Badge tone={verifiedOrder.orderStatus === 'Collected' ? 'green' : 'purple'} dot>
                {verifiedOrder.orderStatus}
              </Badge>
            </div>

            <ul className="divide-y divide-surface-border rounded-xl bg-white px-3">
              {verifiedOrder.items.map((item, index) => (
                <li
                  key={`${item.product}-${index}`}
                  className="flex justify-between gap-4 py-3 text-sm"
                >
                  <span className="font-medium text-brand-navy">
                    {item.name} <span className="text-ink-muted">× {item.quantity}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-brand-navy">
                    ₹{(item.priceAtOrder * item.quantity).toLocaleString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-3 border-t border-surface-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-ink-muted">Payment due at the counter</p>
                <p className="font-display text-lg font-bold text-brand-navy">
                  ₹{Number(verifiedOrder.totalAmount).toLocaleString('en-IN')}
                </p>
              </div>
              {verifiedOrder.orderStatus === 'Ready' && (
                <Button loading={confirming} onClick={confirmCollection}>
                  Confirm Collection and Hand Over
                </Button>
              )}
            </div>
          </div>
        )}
      </Card>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-brand-navy">Awaiting Collection</h2>
            <p className="text-sm text-ink-muted">Orders marked Ready at the warehouse.</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Refresh orders awaiting collection"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>

        {listError && (
          <div role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">
            {listError}
          </div>
        )}
        {listLoading ? (
          <Skeleton className="h-32" />
        ) : readyOrders.length ? (
          <ul className="divide-y divide-surface-border">
            {readyOrders.map((order) => (
              <li
                key={order._id}
                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-brand-navy">
                    #{String(order._id).slice(-8).toUpperCase()}
                  </p>
                  <p className="mt-1 text-sm font-medium text-brand-navy">
                    {order.userId?.name || 'Student account'} · {order.userId?.usn || '—'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {order.items.length} {order.items.length === 1 ? 'item' : 'items'} ·{' '}
                    {formatDate(order.createdAt)}
                  </p>
                </div>
                <p className="font-semibold text-brand-navy">
                  ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No orders awaiting collection"
            description="Orders will appear here after warehouse staff marks them Ready."
          />
        )}
      </Card>
    </div>
  );
}
