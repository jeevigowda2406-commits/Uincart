import { Link } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { Badge, Button, Card } from '../../components/ui';

export function ForbiddenPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <Card padding="lg" className="text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-status-red-bg text-status-red">
          <ShieldOff className="h-7 w-7" aria-hidden="true" />
        </div>
        <Badge tone="red">403 Forbidden</Badge>
        <h1 className="font-display text-2xl font-bold text-brand-navy">
          Access Restricted
        </h1>
        <p className="text-sm text-ink-muted">
          Your account role does not have permission to view this page. Student accounts cannot
          access Warehouse Admin routes.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button as={Link} to="/" variant="secondary">Public Home</Button>
          <Button as={Link} to="/student">Student Portal</Button>
        </div>
      </Card>
    </div>
  );
}
