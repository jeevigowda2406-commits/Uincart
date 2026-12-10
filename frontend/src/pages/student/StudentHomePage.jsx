import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Search, Store } from 'lucide-react';
import { ProductCard } from '../../components/shared/ProductCard';
import { Badge, Button, Card, Input, Skeleton } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { catalogService } from '../../services/catalogService';

export function StudentHomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [cats, featRes, recRes] = await Promise.all([
          catalogService.getCategories(),
          catalogService.getProducts({ featured: 'true', limit: 4 }),
          catalogService.getProducts({ availability: 'in-stock', limit: 4, sort: 'newest' }),
        ]);
        if (!active) return;
        setCategories(cats);
        setFeatured(featRes.products || []);
        setRecent(recRes.products || []);
      } catch {
        // Handled cleanly with empty arrays
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/student/products?search=${encodeURIComponent(q)}` : '/student/products');
  };

  return (
    <div className="space-y-8">
      {/* Welcome & Counter Pickup Banner */}
      <Card padding="lg" className="bg-gradient-to-br from-brand-lavender via-white to-white">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="green" dot>
                Counter Pickup Only • Pay on Collection
              </Badge>
              {user && (
                <Badge tone="lavender">
                  USN: <span className="font-mono">{user.usn}</span>
                </Badge>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-brand-navy">
              Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            </h1>
            <p className="text-sm text-ink-muted flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 text-brand-accent mt-0.5" aria-hidden="true" />
              <span>
                Order from the live campus warehouse and collect at Academic Block A Counter with
                your unique pickup code.
              </span>
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex w-full max-w-md items-center gap-2">
            <div className="flex-1">
              <Input
                id="student-home-search"
                leftIcon={Search}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notebooks, snacks, USB drives..."
              />
            </div>
            <Button type="submit">Search</Button>
          </form>
        </div>
      </Card>

      {/* Categories */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-brand-navy">Shop by Category</h2>
          <Link
            to="/student/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-accent hover:underline"
          >
            All Products <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <Link key={cat._id} to={`/student/products?category=${cat._id}`}>
                <Card hover padding="sm" className="h-full flex flex-col justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-lavender text-brand-accent">
                    <Store className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-brand-navy">{cat.name}</h3>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {cat.productCount ?? 0} items
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Products */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-brand-navy">Featured Campus Picks</h2>
          <Link
            to="/student/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-accent hover:underline"
          >
            Browse Catalog <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Available Now */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-brand-navy">
          Available Now for Counter Pickup
        </h2>
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {recent.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
