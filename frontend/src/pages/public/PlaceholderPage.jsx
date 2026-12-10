import { Link } from 'react-router-dom';
import { Button, Card } from '../../components/ui';

export function PlaceholderPage({ title, subtitle = 'Coming in next phase', backTo = '/' }) {
  return (
    <div className="mx-auto max-w-xl py-16 px-4">
      <Card className="text-center space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
          {subtitle}
        </p>
        <h1 className="font-display text-2xl font-bold text-brand-navy">{title}</h1>
        <p className="text-sm text-ink-muted">
          Route skeleton is wired and ready for full implementation in the upcoming phase.
        </p>
        <div className="pt-2">
          <Button as={Link} to={backTo} variant="secondary">Back to Home</Button>
        </div>
      </Card>
    </div>
  );
}
