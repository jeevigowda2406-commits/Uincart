import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Badge, Button, Card } from '../../components/ui';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <Card padding="lg" className="text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-lavender text-brand-accent">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <Badge tone="lavender">404 Not Found</Badge>
        <h1 className="font-display text-2xl font-bold text-brand-navy">
          Page Not Found
        </h1>
        <p className="text-sm text-ink-muted">
          The campus store page you requested could not be found or has been moved.
        </p>
        <div className="pt-2">
          <Button as={Link} to="/">Return to UniCart Home</Button>
        </div>
      </Card>
    </div>
  );
}
