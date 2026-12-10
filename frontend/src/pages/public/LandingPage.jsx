import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SafeImage } from '../../components/shared/SafeImage';
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  BellRing,
  BookOpen,
  Boxes,
  Check,
  ChevronDown,
  Clock3,
  CreditCard,
  Headphones,
  HeartPulse,
  Home,
  LayoutDashboard,
  Mail,
  MapPin,
  Menu,
  Package,
  PackageCheck,
  QrCode,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  UserRound,
  X,
  Zap,
} from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { Badge, Button, EmptyState, Skeleton } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { catalogService } from '../../services/catalogService';
import './LandingPage.css';

gsap.registerPlugin(ScrollTrigger);

const PRODUCT_FEEDS = {
  featured: { featured: 'true', sort: 'newest', limit: 4 },
  recent: { sort: 'newest', limit: 4 },
  available: { availability: 'in-stock', sort: 'newest', limit: 4 },
  inventory: { sort: 'newest', limit: 30 },
};

const CATEGORY_ICONS = [
  { match: 'station', icon: BookOpen },
  { match: 'medical', icon: HeartPulse },
  { match: 'snack', icon: ShoppingBag },
  { match: 'daily', icon: Package },
  { match: 'electronic', icon: Headphones },
];

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: '1. Browse Store',
    description: 'Check live warehouse stock across campus categories.',
    tone: 'blue',
  },
  {
    icon: ShoppingBag,
    title: '2. Place Order',
    description: 'Add items to cart and submit with your student USN.',
    tone: 'blue',
  },
  {
    icon: PackageCheck,
    title: '3. Warehouse Packs',
    description: 'Campus staff accept your order and pack every item.',
    tone: 'amber',
  },
  {
    icon: BellRing,
    title: '4. Ready Alert',
    description: 'Get notified when your order is waiting at the counter.',
    tone: 'purple',
  },
  {
    icon: QrCode,
    title: '5. Collect & Pay',
    description: 'Show your pickup code, pay at the counter, and go.',
    tone: 'green',
  },
];

const FEATURES = [
  {
    icon: Search,
    title: 'Search & Filters',
    description: 'Filter by category, availability, and INR price range.',
  },
  {
    icon: ShoppingCart,
    title: 'Smart Cart',
    description: 'Quantity steppers are capped automatically at live stock.',
  },
  {
    icon: ReceiptText,
    title: 'Order History',
    description: 'Track campus orders and find pickup details in one place.',
  },
  {
    icon: BellRing,
    title: 'Notifications',
    description: 'Get an alert when your order is ready at the counter.',
  },
  {
    icon: UserRound,
    title: 'USN Profile',
    description: 'Keep your student identity and contact details together.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Login',
    description: 'Protected student accounts and warehouse access.',
  },
  {
    icon: BadgeCheck,
    title: 'Role-Based Access',
    description: 'Separate tools for students and authorized warehouse staff.',
  },
  {
    icon: Activity,
    title: 'Warehouse Analytics',
    description: 'Monitor orders, popular products, and low-stock alerts.',
  },
];

const FAQ_ITEMS = [
  {
    question: 'How and where do I pay for my order?',
    answer:
      'Pay at the College Store Collection Counter when you collect your packed order. Online prepayment and home delivery are not part of UniCart.',
  },
  {
    question: 'How does the Pickup Code work?',
    answer:
      'After you place an order, UniCart creates a unique pickup code. When the order is marked Ready for Pickup, show the code at the college counter to collect your items.',
  },
  {
    question: 'Can I cancel an order after placing it?',
    answer:
      'You can cancel an order while it is Placed or Accepted, before warehouse packing begins. Open the order in your student account to see whether cancellation is available.',
  },
];

const TRACKING_STEPS = [
  { title: 'Order Placed', detail: 'Received by the warehouse queue', tone: 'blue' },
  { title: 'Order Accepted', detail: 'Stock reserved for your order', tone: 'blue' },
  { title: 'Packing in Progress', detail: 'Warehouse staff pack each item', tone: 'amber' },
  { title: 'Ready for Pickup', detail: 'Waiting at the College Store Counter', tone: 'purple' },
  { title: 'Collected', detail: 'Handed over after code verification', tone: 'green' },
];

const TONE_CLASSES = {
  green: 'bg-status-green-bg text-status-green',
  amber: 'bg-status-amber-bg text-status-amber',
  red: 'bg-status-red-bg text-status-red',
  blue: 'bg-status-blue-bg text-status-blue',
  purple: 'bg-status-purple-bg text-status-purple',
};

function getErrorMessage(error) {
  return error.response?.data?.message || 'The campus catalog could not be loaded. Please try again.';
}

function getAvailableQuantity(product) {
  return product.availableQuantity ??
    Math.max(0, (product.stockQuantity || 0) - (product.reservedQuantity || 0));
}

function getStockStatus(product) {
  const available = getAvailableQuantity(product);
  return product.stockStatus || (available <= 0 ? 'Out of Stock' : available <= 10 ? 'Low Stock' : 'In Stock');
}

function getStockTone(status) {
  if (status === 'Out of Stock') return 'red';
  if (status === 'Low Stock') return 'amber';
  return 'green';
}

function getCategoryIcon(categoryName) {
  const category = CATEGORY_ICONS.find(({ match }) =>
    categoryName.toLowerCase().includes(match)
  );
  return category?.icon || Boxes;
}

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

function LandingProductCard({ product }) {
  const stockStatus = getStockStatus(product);
  const categoryName = product.category?.name || 'Campus Store';

  return (
    <article className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-surface-border bg-white p-4 shadow-soft transition duration-200 hover:-translate-y-1 hover:shadow-lift">
      <Link to={`/student/products/${product._id}`} className="group flex min-w-0 flex-col gap-3">
        <div className="aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted">
          <SafeImage
            src={product.image}
            alt={`${product.name} product image`}
            width={400}
            height={300}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold text-brand-accent">{categoryName}</span>
          <Badge tone={getStockTone(stockStatus)}>{stockStatus}</Badge>
        </div>
        <h3 className="line-clamp-2 font-display text-sm font-bold text-brand-navy transition-colors group-hover:text-brand-accent sm:text-base">
          {product.name}
        </h3>
        <p className="text-xs text-ink-muted">
          {getAvailableQuantity(product)} available for counter pickup
        </p>
      </Link>
      <div className="flex items-center justify-between gap-3 border-t border-surface-border pt-3">
        <span className="font-display text-lg font-bold tabular-nums text-brand-navy">
          {formatCurrency(product.price)}
        </span>
        <Link
          to={`/student/products/${product._id}`}
          className="inline-flex items-center gap-1 rounded-lg bg-brand-lavender px-3 py-2 text-xs font-semibold text-brand-navy transition-colors hover:bg-brand-accent hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2"
        >
          View item <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function ProductFeedContent({ feed, onRetry, layout = 'grid' }) {
  if (feed.loading) {
    return (
      <div className={layout === 'grid' ? 'grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6' : 'grid gap-3 sm:grid-cols-2'}>
        {Array.from({ length: layout === 'grid' ? 4 : 2 }, (_, index) => (
          <Skeleton key={index} className={layout === 'grid' ? 'h-72 rounded-2xl' : 'h-24 rounded-2xl'} />
        ))}
      </div>
    );
  }

  if (feed.error) {
    return (
      <div className="rounded-2xl border border-status-red/20 bg-status-red-bg/50 p-5 text-sm text-status-red" role="alert">
        <p>{feed.error}</p>
        <Button size="sm" variant="secondary" className="mt-3" onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  }

  if (!feed.items.length) {
    return (
      <EmptyState
        title="No products available yet"
        description="Products will appear here as soon as the campus warehouse adds them to the live catalog."
        action={
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Refresh catalog
          </Button>
        }
      />
    );
  }

  if (layout === 'list') {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {feed.items.map((product) => (
          <LandingProductRow key={product._id} product={product} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
      {feed.items.map((product) => (
        <LandingProductCard key={product._id} product={product} />
      ))}
    </div>
  );
}

function LandingProductRow({ product }) {
  const status = getStockStatus(product);
  const categoryName = product.category?.name || 'Campus Store';

  return (
    <Link
      to={`/student/products/${product._id}`}
      className="flex min-w-0 items-center gap-3 rounded-xl border border-surface-border bg-white p-3 transition duration-200 hover:-translate-y-0.5 hover:border-brand-accent hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
    >
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
        <SafeImage
          src={product.image}
          alt={`${product.name} product image`}
          width={64}
          height={64}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <span className={`mb-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${TONE_CLASSES[getStockTone(status)]}`}>
          {status}
        </span>
        <p className="truncate font-semibold text-brand-navy">{product.name}</p>
        <p className="truncate text-xs text-ink-muted">{categoryName}</p>
        <p className="mt-1 font-display text-sm font-bold tabular-nums text-brand-navy">
          {formatCurrency(product.price)}
        </p>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-brand-accent" aria-hidden="true" />
    </Link>
  );
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-10">
      <div className="max-w-3xl">
        {eyebrow && (
          <p className="mb-2 font-semibold text-brand-accent">{eyebrow}</p>
        )}
        <h2 className="font-display text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">
          {title}
        </h2>
        {description && <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-muted sm:text-base">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function LandingPage() {
  const rootRef = useRef(null);
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [openFaq, setOpenFaq] = useState(0);
  const [categoryRetry, setCategoryRetry] = useState(0);
  const [productRetry, setProductRetry] = useState(0);
  const [categories, setCategories] = useState({ items: [], loading: true, error: '' });
  const [feeds, setFeeds] = useState(() =>
    Object.fromEntries(
      Object.keys(PRODUCT_FEEDS).map((key) => [key, { items: [], loading: true, error: '' }])
    )
  );
  const [inventoryUpdatedAt, setInventoryUpdatedAt] = useState(null);

  const accountPath = user?.role === 'admin' ? '/admin' : '/student/profile';
  const accountLabel = user?.role === 'admin' ? 'Warehouse Dashboard' : 'My Profile';

  useEffect(() => {
    let active = true;
    catalogService
      .getCategories()
      .then((items) => {
        if (active) setCategories({ items, loading: false, error: '' });
      })
      .catch((error) => {
        if (active) setCategories({ items: [], loading: false, error: getErrorMessage(error) });
      });

    return () => {
      active = false;
    };
  }, [categoryRetry]);

  useEffect(() => {
    let active = true;

    async function loadFeeds(showLoading) {
      if (showLoading) {
        setFeeds((current) =>
          Object.fromEntries(
            Object.entries(current).map(([key, feed]) => [
              key,
              { ...feed, loading: true, error: '' },
            ])
          )
        );
      }

      const results = await Promise.all(
        Object.entries(PRODUCT_FEEDS).map(async ([key, params]) => {
          try {
            const response = await catalogService.getProducts(params);
            return [key, { items: response.products || [], error: '' }];
          } catch (error) {
            return [key, { items: [], error: getErrorMessage(error) }];
          }
        })
      );

      if (!active) return;
      setFeeds((current) => {
        const next = { ...current };
        results.forEach(([key, result]) => {
          next[key] = { ...result, loading: false };
        });
        return next;
      });
      setInventoryUpdatedAt(new Date());
    }

    void loadFeeds(true);
    const intervalId = window.setInterval(() => {
      void loadFeeds(false);
    }, 30_000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [productRetry]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const lenis = new Lenis({
      autoRaf: false,
      anchors: true,
      stopInertiaOnNavigate: true,
      respectReducedMotion: true,
      lerp: 0.1,
    });
    const onScroll = () => ScrollTrigger.update();
    const tick = (time) => lenis.raf(time * 1000);

    lenis.on('scroll', onScroll);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const context = gsap.context(() => {
      gsap.utils.toArray('[data-reveal]').forEach((element) => {
        gsap.fromTo(
          element,
          { autoAlpha: 0, y: 12 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.38,
            ease: 'power1.out',
            scrollTrigger: {
              trigger: element,
              start: 'top 90%',
              once: true,
            },
          }
        );
      });
    }, rootRef.current);

    return () => {
      context.revert();
      lenis.off('scroll', onScroll);
      gsap.ticker.remove(tick);
      lenis.destroy();
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, []);

  const allFeedsLoaded = useMemo(
    () => Object.values(feeds).every((feed) => !feed.loading),
    [feeds]
  );

  useEffect(() => {
    if (!allFeedsLoaded || categories.loading) return undefined;
    const frameId = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(frameId);
  }, [allFeedsLoaded, categories.loading, categories.items.length]);

  const inventoryProducts = useMemo(() => {
    const products = feeds.inventory.items;
    const selected = [];
    const seen = new Set();
    ['In Stock', 'Low Stock', 'Out of Stock'].forEach((status) => {
      const match = products.find((product) => getStockStatus(product) === status);
      if (match && !seen.has(match._id)) {
        selected.push(match);
        seen.add(match._id);
      }
    });
    products.forEach((product) => {
      if (selected.length < 3 && !seen.has(product._id)) {
        selected.push(product);
        seen.add(product._id);
      }
    });
    return selected;
  }, [feeds.inventory.items]);

  function submitSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (categoryFilter) params.set('category', categoryFilter);
    const query = params.toString();
    navigate(`/student/products${query ? `?${query}` : ''}`);
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  function retryCategories() {
    setCategories((current) => ({ ...current, loading: true, error: '' }));
    setCategoryRetry((value) => value + 1);
  }

  const navLinks = [
    { href: '#home', label: 'Home' },
    { href: '#categories', label: 'Categories' },
    { href: '#how-it-works', label: 'How It Works' },
    { href: '#features', label: 'Features' },
    { href: '#contact', label: 'Contact' },
  ];

  return (
    <div ref={rootRef} className="landing-page min-h-screen overflow-x-clip bg-surface-canvas pb-20 text-ink-body lg:pb-0">
      <header className="sticky top-0 z-50 border-b border-surface-border/70 bg-white/85 shadow-[0_4px_20px_-12px_rgba(15,27,76,0.12)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-brand-navy transition-colors hover:bg-brand-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent lg:hidden"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              aria-controls="landing-mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
            <a href="#home" className="flex shrink-0 items-center gap-2.5" onClick={closeMenu}>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-navy text-white shadow-sm sm:h-10 sm:w-10">
                <Store className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <span className="font-display text-base font-bold leading-none text-brand-navy">UniCart</span>
                <span className="mt-1 text-[11px] font-semibold leading-none text-brand-accent">Campus Store</span>
              </span>
            </a>
          </div>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 text-sm font-semibold lg:flex">
            {navLinks.map((item, index) => (
              <a
                key={item.href}
                href={item.href}
                className={`transition-colors hover:text-brand-accent ${index === 0 ? 'text-brand-navy' : 'text-ink-muted'}`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              href="#hero-search"
              aria-label="Search campus products"
              className="landing-header-search inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-muted text-brand-navy transition-colors hover:bg-brand-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </a>
            <Link
              to="/student/cart"
              aria-label="Open shopping cart"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-muted text-brand-navy transition-colors hover:bg-brand-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
            >
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            </Link>
            {isAuthenticated ? (
              <Link
                to={accountPath}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-navy px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 sm:px-4 sm:text-sm"
              >
                {user?.role === 'admin' ? (
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{accountLabel}</span>
                <span className="sm:hidden">{user?.role === 'admin' ? 'Dashboard' : 'Profile'}</span>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-2.5 py-2 text-xs font-semibold text-brand-navy transition-colors hover:bg-brand-lavender sm:px-3.5 sm:text-sm"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="hidden rounded-xl bg-brand-navy px-3 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-brand-accent sm:inline-flex sm:px-4 sm:text-sm"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
        {menuOpen && (
          <nav
            id="landing-mobile-menu"
            aria-label="Mobile navigation"
            className="border-t border-surface-border bg-white px-4 py-3 shadow-soft lg:hidden"
          >
            <div className="mx-auto grid max-w-7xl gap-1">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={closeMenu}
                  className="rounded-lg px-3 py-3 text-sm font-semibold text-ink-muted transition-colors hover:bg-brand-lavender hover:text-brand-navy"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/admin/login"
                onClick={closeMenu}
                className="rounded-lg px-3 py-3 text-sm font-semibold text-ink-muted transition-colors hover:bg-brand-lavender hover:text-brand-navy"
              >
                Warehouse staff login
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main id="home">
        <section className="relative overflow-hidden border-b border-surface-border/70 bg-surface-muted py-10 sm:py-16 lg:py-20">
          <div className="landing-orb landing-orb-top" aria-hidden="true" />
          <div className="landing-orb landing-orb-bottom" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-8 lg:grid-cols-2 lg:gap-12">
            <div className="flex min-w-0 flex-col gap-5 sm:gap-6" data-reveal>
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-surface-border bg-white px-3.5 py-2 text-xs font-semibold text-brand-navy shadow-sm">
                <span className="h-2 w-2 rounded-full bg-status-green" aria-hidden="true" />
                Exclusive to Campus Students · Counter Pickup Only
              </span>
              <h1 className="max-w-2xl font-display text-[2.4rem] font-extrabold leading-[1.08] tracking-[-0.04em] text-brand-navy sm:text-[3.5rem] sm:leading-[1.12]">
                Your Campus Store, One Click Away
              </h1>
              <p className="max-w-2xl text-base leading-7 text-ink-muted sm:text-lg sm:leading-8">
                Order stationery, healthy snacks, and daily essentials online from your college warehouse. Our staff packs your order—show your unique pickup code at the college counter and pay when you collect.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/student/products"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-navy px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2"
                >
                  Start Shopping <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-surface-border-strong bg-white px-5 py-3 text-sm font-semibold text-brand-navy transition-colors hover:bg-brand-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2"
                >
                  <PackageCheck className="h-4 w-4" aria-hidden="true" /> How It Works
                </a>
              </div>

              <form
                id="hero-search"
                onSubmit={submitSearch}
                className="grid gap-2 rounded-2xl border border-surface-border bg-white p-2 shadow-soft sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <label className="flex min-w-0 items-center gap-2 px-2">
                  <Search className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
                  <span className="sr-only">Search campus store products</span>
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search notebooks, calculators, snacks..."
                    className="w-full border-0 bg-transparent px-1 py-2.5 text-sm text-ink-body placeholder:text-ink-subtle focus:ring-0"
                  />
                </label>
                <div className="flex min-w-0 items-center gap-2 border-t border-surface-border pt-2 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
                  <label htmlFor="hero-category-select" className="sr-only">Filter by category</label>
                  <select
                    id="hero-category-select"
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                    className="min-w-0 flex-1 rounded-lg border-0 bg-surface-muted py-2.5 pl-3 pr-7 text-xs font-semibold text-brand-navy focus:ring-2 focus:ring-brand-accent sm:flex-none"
                  >
                    <option value="">All Categories</option>
                    {categories.items.map((category) => (
                      <option key={category._id} value={category._id}>{category.name}</option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-brand-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 sm:text-sm"
                  >
                    Find Items
                  </button>
                </div>
              </form>

              <p className="flex items-start gap-2 text-xs leading-5 text-ink-muted sm:text-sm">
                <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" aria-hidden="true" />
                All orders are collected in person at the College Store Counter. Payment is made at the counter upon pickup—no home delivery.
              </p>
            </div>

            <div className="relative mx-auto w-full max-w-xl" data-reveal>
              <div className="landing-ticket relative z-10 rounded-3xl border border-surface-border bg-white p-4 shadow-lift sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-lavender text-brand-accent">
                      <PackageCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink-muted">Illustrative pickup ticket</p>
                      <p className="truncate font-display text-sm font-semibold text-brand-navy">College Store Counter · Block A</p>
                    </div>
                  </div>
                  <Badge tone="purple" dot>Ready for Pickup</Badge>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-2xl bg-brand-navy p-4 text-white sm:p-5">
                  <div>
                    <span className="block text-xs font-semibold text-brand-accent-soft">Example Pickup Code</span>
                    <span className="mt-1 block font-mono text-2xl font-bold tracking-[0.16em] tabular-nums sm:text-3xl">UC-48291</span>
                    <span className="mt-2 block text-xs text-white/75">Pay at the collection counter</span>
                  </div>
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white text-brand-navy sm:h-20 sm:w-20">
                    <QrCode className="h-10 w-10 sm:h-12 sm:w-12" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone="green"><Check className="h-3.5 w-3.5" aria-hidden="true" /> In Stock</Badge>
                  <Badge tone="lavender"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Code Verified</Badge>
                  <Badge tone="blue"><Zap className="h-3.5 w-3.5" aria-hidden="true" /> Warehouse Packed</Badge>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {feeds.featured.loading ? (
                  <>
                    <Skeleton className="h-24 rounded-2xl" />
                    <Skeleton className="h-24 rounded-2xl" />
                  </>
                ) : feeds.featured.error ? (
                  <p className="col-span-2 rounded-xl border border-status-red/20 bg-white p-3 text-xs text-status-red" role="status">
                    Live product previews are temporarily unavailable.
                  </p>
                ) : feeds.featured.items.length ? (
                  feeds.featured.items.slice(0, 2).map((product, index) => (
                    <Link
                      key={product._id}
                      to={`/student/products/${product._id}`}
                      className={`landing-float-card flex min-w-0 items-center gap-3 rounded-2xl border border-surface-border bg-white p-3 shadow-soft ${index === 1 ? 'landing-float-card-delayed' : ''}`}
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surface-muted sm:h-14 sm:w-14">
                        <SafeImage
                          src={product.image}
                          alt={`${product.name} product image`}
                          width={56}
                          height={56}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="block truncate text-[11px] font-semibold text-brand-accent">
                          {product.category?.name || 'Campus Store'}
                        </span>
                        <span className="block truncate text-xs font-semibold text-brand-navy">{product.name}</span>
                        <span className="mt-0.5 block text-xs font-bold tabular-nums text-brand-navy">{formatCurrency(product.price)}</span>
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="col-span-2 rounded-xl border border-surface-border bg-white p-3 text-xs text-ink-muted">
                    Product previews appear here when the warehouse features items.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        <section aria-label="UniCart at a glance" className="bg-brand-navy py-5 text-white sm:py-6" data-reveal>
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 text-center sm:px-8 lg:grid-cols-4 lg:gap-6">
            <div className="flex items-center justify-center gap-2">
              <Boxes className="h-5 w-5 shrink-0 text-brand-accent-soft" aria-hidden="true" />
              <span className="text-xs font-semibold sm:text-sm">{categories.items.length} Campus Categories</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Activity className="h-5 w-5 shrink-0 text-brand-accent-soft" aria-hidden="true" />
              <span className="text-xs font-semibold sm:text-sm">Live Warehouse Stock</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <BadgeCheck className="h-5 w-5 shrink-0 text-brand-accent-soft" aria-hidden="true" />
              <span className="text-xs font-semibold sm:text-sm">Pickup Code Secured</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Clock3 className="h-5 w-5 shrink-0 text-brand-accent-soft" aria-hidden="true" />
              <span className="text-xs font-semibold sm:text-sm">Collect Without the Queue</span>
            </div>
          </div>
        </section>

        <section id="categories" className="scroll-mt-24 bg-surface-canvas py-14 sm:py-20" data-reveal>
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <SectionHeading
              eyebrow="Curated for Campus Life"
              title="Shop by Category"
              description="Everything stocked inside your college warehouse—from exam-day calculators to late-study snacks."
            />
            {categories.loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-48 rounded-3xl" />)}
              </div>
            ) : categories.error ? (
              <div role="alert" className="rounded-2xl border border-status-red/20 bg-status-red-bg/50 p-5 text-sm text-status-red">
                <p>{categories.error}</p>
                <Button size="sm" variant="secondary" className="mt-3" onClick={retryCategories}>Retry</Button>
              </div>
            ) : categories.items.length ? (
              <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
                {categories.items.slice(0, 5).map((category) => {
                  const Icon = getCategoryIcon(category.name);
                  return (
                    <Link
                      key={category._id}
                      to={`/student/products?category=${encodeURIComponent(category._id)}`}
                      className="group flex h-full flex-col justify-between gap-5 rounded-3xl border border-surface-border bg-white p-5 shadow-soft transition duration-200 hover:-translate-y-1.5 hover:border-brand-accent hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    >
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-lavender text-brand-accent transition-colors group-hover:bg-brand-accent group-hover:text-white">
                        <Icon className="h-7 w-7" aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block font-display text-base font-bold text-brand-navy">{category.name}</span>
                        <span className="mt-2 block text-xs leading-5 text-ink-muted">
                          {category.description || `${category.productCount || 0} campus products available to browse.`}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                title="Categories are being prepared"
                description="Campus categories will appear here once they are added to the catalog."
              />
            )}
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-24 border-y border-surface-border/70 bg-surface-muted py-14 sm:py-20" data-reveal>
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
              <p className="mb-2 font-semibold text-brand-accent">End-to-End Campus Flow</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">How UniCart Works</h2>
              <p className="mt-3 text-sm leading-6 text-ink-muted sm:text-base">
                Students order online → warehouse staff receive and pack → students collect at the college counter and pay there.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {HOW_IT_WORKS.map(({ icon: Icon, title, description, tone }) => (
                <article key={title} className="flex flex-col gap-3 rounded-3xl border border-surface-border bg-white p-5 shadow-soft">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-full ${TONE_CLASSES[tone]}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-sm font-bold text-brand-navy">{title}</h3>
                  <p className="text-xs leading-5 text-ink-muted">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="featured" className="scroll-mt-24 bg-surface-canvas py-14 sm:py-20" data-reveal>
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <SectionHeading
              eyebrow="From the live warehouse catalog"
              title="Featured Campus Products"
              description="Browse current product details and stock before you place a counter-pickup order."
              action={
                <Link
                  to="/student/products"
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand-accent transition-colors hover:text-brand-navy"
                >
                  View Catalog <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />
            <ProductFeedContent
              feed={feeds.featured}
              onRetry={() => setProductRetry((value) => value + 1)}
            />

            <div id="recently-added" className="scroll-mt-24 mt-12 grid gap-5 xl:grid-cols-2">
              <section className="rounded-3xl border border-surface-border bg-surface-muted p-5 sm:p-6" data-reveal>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-brand-navy">Recently Added to Warehouse</h3>
                  <span className="text-xs font-semibold text-brand-accent">
                    {inventoryUpdatedAt ? `Checked ${inventoryUpdatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Live catalog'}
                  </span>
                </div>
                <ProductFeedContent
                  feed={feeds.recent}
                  onRetry={() => setProductRetry((value) => value + 1)}
                  layout="list"
                />
              </section>

              <section id="available-now" className="scroll-mt-24 rounded-3xl border border-surface-border bg-surface-muted p-5 sm:p-6" data-reveal>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-brand-navy">Available Now for Counter Pickup</h3>
                  <Link to="/student/products?availability=in-stock" className="text-xs font-semibold text-brand-accent hover:text-brand-navy">
                    View all available
                  </Link>
                </div>
                <ProductFeedContent
                  feed={feeds.available}
                  onRetry={() => setProductRetry((value) => value + 1)}
                  layout="list"
                />
              </section>
            </div>
          </div>
        </section>

        <section className="border-y border-surface-border/70 bg-surface-muted py-14 sm:py-20" data-reveal>
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-8 lg:grid-cols-2 lg:gap-16">
            <div className="flex flex-col gap-4">
              <p className="font-semibold text-brand-accent">Signature Security</p>
              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-brand-navy sm:text-4xl">
                Pickup Code Verified. Zero Mix-Ups at the Counter.
              </h2>
              <p className="text-sm leading-6 text-ink-muted sm:text-base sm:leading-7">
                Every order gets a unique pickup code. Visit the College Store Counter, show your code, pay at handover, and collect your packed items.
              </p>
              <ul className="mt-2 space-y-3">
                {[
                  'Warehouse staff verify your pickup code before handover.',
                  'No online payment—pay at the collection counter.',
                  'Find your digital receipt and order history in your student profile.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-ink-body">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-status-green" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mx-auto w-full max-w-sm rounded-[2rem] bg-brand-navy p-3 shadow-lift">
              <div className="rounded-[1.5rem] bg-white p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3 border-b border-surface-border pb-3">
                  <span className="font-display text-sm font-bold text-brand-navy">Example order preview</span>
                  <Badge tone="purple">Ready for Pickup</Badge>
                </div>
                <div className="rounded-2xl bg-brand-lavender p-5 text-center">
                  <span className="block text-xs font-semibold text-ink-muted">Example code · not a live order</span>
                  <span className="my-2 block font-mono text-3xl font-bold tracking-[0.14em] text-brand-navy">UC-48291</span>
                  <span className="text-xs font-semibold text-brand-accent">Show this code at the College Store Counter</span>
                </div>
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-3 rounded-xl bg-surface-muted p-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-brand-accent">
                      <PackageCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-xs font-semibold text-brand-navy">Packed by warehouse staff</span>
                      <span className="block text-[11px] text-ink-muted">Collection is in person</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-surface-border pt-3 text-sm">
                    <span className="font-semibold text-brand-navy">Payment</span>
                    <span className="font-bold text-brand-accent">Pay at Counter</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-surface-canvas py-14 sm:py-20" data-reveal>
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="mb-8 flex flex-col gap-5 lg:mb-10 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="mb-2 font-semibold text-brand-accent">Order status at a glance</p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">Live 5-Stage Order Tracking</h2>
                <p className="mt-3 text-sm text-ink-muted">A clear progress view from order placement to counter handover.</p>
              </div>
              <div className="flex items-center gap-3 self-start rounded-2xl border border-brand-accent/30 bg-white p-3 shadow-soft">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-status-purple-bg text-status-purple">
                  <BellRing className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-brand-navy">Ready for Pickup</span>
                  <span className="block text-xs text-ink-muted">Example notification · College Store Counter</span>
                </span>
              </div>
            </div>
            <div className="grid gap-3 rounded-3xl border border-surface-border bg-white p-4 shadow-soft sm:p-6 md:grid-cols-2 xl:grid-cols-5">
              {TRACKING_STEPS.map((step, index) => (
                <div
                  key={step.title}
                  className={`flex flex-col gap-2 rounded-2xl p-3 ${step.tone === 'purple' ? 'border border-brand-accent/30 bg-brand-lavender' : ''}`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${step.tone === 'purple' ? 'bg-status-purple text-white' : TONE_CLASSES[step.tone]}`}>
                      {index + 1}
                    </span>
                    <span className={`text-sm font-semibold ${step.tone === 'purple' ? 'text-status-purple' : 'text-brand-navy'}`}>
                      {step.title}
                    </span>
                  </div>
                  <p className="text-xs leading-5 text-ink-muted">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-surface-border/70 bg-surface-muted py-14 sm:py-20" data-reveal>
          <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:px-8 lg:grid-cols-12 lg:gap-6">
            <div className="flex flex-col justify-between gap-6 rounded-3xl border border-surface-border bg-white p-5 shadow-soft sm:p-7 lg:col-span-5">
              <div>
                <p className="mb-2 font-semibold text-brand-accent">Inventory checked against the catalog</p>
                <h2 className="font-display text-2xl font-bold text-brand-navy sm:text-3xl">Real-Time Inventory Sync</h2>
                <p className="mt-3 text-sm leading-6 text-ink-muted">
                  Availability reflects the latest warehouse catalog response and refreshes while this page is open.
                </p>
                {inventoryUpdatedAt && (
                  <p className="mt-2 text-xs text-ink-subtle">
                    Last checked {inventoryUpdatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </p>
                )}
              </div>
              {feeds.inventory.loading ? (
                <div className="space-y-2">
                  <Skeleton className="h-14 rounded-xl" />
                  <Skeleton className="h-14 rounded-xl" />
                  <Skeleton className="h-14 rounded-xl" />
                </div>
              ) : feeds.inventory.error ? (
                <div role="alert" className="rounded-xl bg-status-red-bg p-4 text-sm text-status-red">
                  <p>{feeds.inventory.error}</p>
                  <Button size="sm" variant="secondary" className="mt-3" onClick={() => setProductRetry((value) => value + 1)}>Retry</Button>
                </div>
              ) : inventoryProducts.length ? (
                <ul className="space-y-2">
                  {inventoryProducts.map((product) => {
                    const status = getStockStatus(product);
                    return (
                      <li key={product._id} className="flex items-center justify-between gap-3 rounded-xl bg-surface-muted p-3">
                        <Link to={`/student/products/${product._id}`} className="min-w-0 truncate text-sm font-semibold text-brand-navy hover:text-brand-accent">
                          {product.name}
                        </Link>
                        <Badge tone={getStockTone(status)}>{status} · {getAvailableQuantity(product)}</Badge>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState title="No inventory to show" description="Stock badges will appear when products are added." />
              )}
            </div>

            <div className="flex flex-col justify-between gap-6 rounded-3xl bg-brand-navy p-5 text-white shadow-lift sm:p-7 lg:col-span-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="mb-2 font-semibold text-brand-accent-soft">For Warehouse Staff</p>
                  <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">Built-In Warehouse Command Center</h2>
                </div>
                <Link
                  to="/admin/login"
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-brand-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                >
                  Admin Login <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <p className="max-w-2xl text-sm leading-6 text-white/75">
                Staff manage student orders, packing checklists, warehouse stock, and pickup-code verification at the collection counter from one role-restricted dashboard.
              </p>
              <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:grid-cols-3">
                {[
                  { label: 'Order Queue', icon: ShoppingBag, tone: 'text-status-blue-bg' },
                  { label: 'Packing Checklist', icon: PackageCheck, tone: 'text-status-amber-bg' },
                  { label: 'Ready for Pickup', icon: BadgeCheck, tone: 'text-brand-accent-soft' },
                ].map(({ label, icon: Icon, tone }) => (
                  <div key={label} className="flex items-center gap-2 rounded-xl bg-white/5 p-3">
                    <Icon className={`h-5 w-5 shrink-0 ${tone}`} aria-hidden="true" />
                    <span className="text-xs font-semibold text-white">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="scroll-mt-24 bg-surface-canvas py-14 sm:py-20" data-reveal>
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
              <p className="mb-2 font-semibold text-brand-accent">Complete Platform</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">Everything Needed for Campus Commerce</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <article key={title} className="rounded-2xl border border-surface-border bg-white p-5 shadow-soft transition duration-200 hover:-translate-y-1 hover:shadow-lift">
                  <Icon className="mb-4 h-6 w-6 text-brand-accent" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold text-brand-navy">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-muted">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-surface-border/70 bg-surface-muted py-14 sm:py-20" data-reveal>
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col gap-4 lg:col-span-5">
              <p className="font-semibold text-brand-accent">Campus Voices · Illustrative</p>
              <h2 className="font-display text-2xl font-bold text-brand-navy sm:text-3xl">Designed Around Campus Life</h2>
              <blockquote className="rounded-3xl border border-surface-border bg-white p-5 shadow-soft">
                <p className="text-sm leading-6 text-ink-body">
                  “Order a calculator or lab record between lectures, then collect it at the Block A counter with a pickup code.”
                </p>
                <footer className="mt-4 text-xs font-semibold text-brand-accent">Illustrative student story</footer>
              </blockquote>
              <blockquote className="rounded-3xl border border-surface-border bg-white p-5 shadow-soft">
                <p className="text-sm leading-6 text-ink-body">
                  “Check campus stock before walking over, and know when your packed order is ready to collect.”
                </p>
                <footer className="mt-4 text-xs font-semibold text-brand-accent">Illustrative student story</footer>
              </blockquote>
            </div>

            <div id="faq" className="scroll-mt-24 flex flex-col gap-4 lg:col-span-7">
              <div>
                <p className="mb-2 font-semibold text-brand-accent">Common Questions</p>
                <h2 className="font-display text-2xl font-bold text-brand-navy sm:text-3xl">Pickup &amp; Store FAQs</h2>
              </div>
              <div className="flex flex-col gap-2">
                {FAQ_ITEMS.map(({ question, answer }, index) => {
                  const isOpen = openFaq === index;
                  const panelId = `landing-faq-panel-${index}`;
                  return (
                    <div key={question} className="overflow-hidden rounded-2xl border border-surface-border bg-white">
                      <h3>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => setOpenFaq(isOpen ? -1 : index)}
                          className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-4 text-left font-display text-sm font-semibold text-brand-navy transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-accent sm:px-5 sm:text-base"
                        >
                          {question}
                          <ChevronDown className={`h-5 w-5 shrink-0 text-brand-accent transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                        </button>
                      </h3>
                      <div id={panelId} hidden={!isOpen} className="px-4 pb-5 text-sm leading-6 text-ink-muted sm:px-5">
                        {answer}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-surface-canvas py-14 sm:py-20" data-reveal>
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-brand-navy p-6 text-white shadow-lift sm:p-10 lg:flex-row lg:items-center lg:p-12">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                  Skip the queue. Order on UniCart.
                </h2>
                <p className="mt-3 text-sm leading-6 text-white/75 sm:text-base">
                  Collect every order from the College Store Counter and pay at handover—fast, verified, and campus-exclusive.
                </p>
              </div>
              <div className="flex w-full flex-wrap gap-3 lg:w-auto">
                {!isAuthenticated && (
                  <Link
                    to="/register"
                    className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-brand-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex-none"
                  >
                    Create Student Account
                  </Link>
                )}
                <Link
                  to={isAuthenticated ? accountPath : '/student/products'}
                  className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand-navy transition-colors hover:bg-brand-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex-none"
                >
                  {isAuthenticated ? accountLabel : 'Browse Catalog'}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer id="contact" className="scroll-mt-20 border-t border-white/10 bg-brand-navy pt-12 text-white sm:pt-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-8 sm:px-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          <div>
            <a href="#home" className="mb-4 inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-accent text-white">
                <Store className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold text-white">UniCart</span>
            </a>
            <p className="max-w-xs text-sm leading-6 text-white/70">
              Smart Campus Store &amp; Warehouse Management System. Exclusive to enrolled students and authorized warehouse staff.
            </p>
          </div>

          <div>
            <h2 className="mb-4 font-display text-base font-bold text-white">Quick Links</h2>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li><a href="#categories" className="transition-colors hover:text-white">Categories</a></li>
              <li><a href="#how-it-works" className="transition-colors hover:text-white">How It Works</a></li>
              <li><a href="#featured" className="transition-colors hover:text-white">Featured Products</a></li>
              <li><a href="#features" className="transition-colors hover:text-white">Platform Features</a></li>
              <li><a href="#faq" className="transition-colors hover:text-white">FAQs</a></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 font-display text-base font-bold text-white">Collection Counter</h2>
            <ul className="space-y-3 text-sm text-white/70">
              <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent-soft" aria-hidden="true" /> Academic Block A, Ground Floor</li>
              <li className="flex gap-2"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent-soft" aria-hidden="true" /> Mon–Fri: 8:30 AM–6:30 PM</li>
              <li className="flex gap-2"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent-soft" aria-hidden="true" /> Saturday: 9:00 AM–2:00 PM</li>
              <li className="flex gap-2"><CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent-soft" aria-hidden="true" /> Cash or UPI at the counter</li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 font-display text-base font-bold text-white">Portals &amp; Support</h2>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li><Link to="/login" className="transition-colors hover:text-white">Student Login</Link></li>
              <li><Link to="/register" className="transition-colors hover:text-white">Student Registration</Link></li>
              <li><Link to="/admin/login" className="transition-colors hover:text-white">Warehouse Admin Login</Link></li>
              <li>
                <a href="mailto:store@campus-unicart.edu" className="inline-flex items-center gap-2 transition-colors hover:text-white">
                  <Mail className="h-4 w-4" aria-hidden="true" /> store@campus-unicart.edu
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/15">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs text-white/60 sm:px-8 sm:flex-row sm:items-center">
            <p>© 2026 UniCart Campus Store. Counter Pickup Only — No Home Delivery.</p>
            <p>Built for Campus Warehouse Operations</p>
          </div>
        </div>
      </footer>

      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-surface-border bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-2 shadow-[0_-8px_24px_-16px_rgba(15,27,76,0.35)] backdrop-blur-md lg:hidden"
      >
        {[
          { to: '#home', label: 'Home', icon: Home, anchor: true },
          { to: '/student/products', label: 'Catalog', icon: Boxes },
          { to: '/student/orders', label: 'Orders', icon: ReceiptText },
          { to: user?.role === 'admin' ? '/admin' : '/student/profile', label: user?.role === 'admin' ? 'Dashboard' : 'Profile', icon: user?.role === 'admin' ? LayoutDashboard : UserRound },
        ].map(({ to, label, icon: Icon, anchor }) => (
          anchor ? (
            <a key={label} href={to} className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-semibold text-brand-accent">
              <Icon className="h-4 w-4" aria-hidden="true" />{label}
            </a>
          ) : (
            <Link key={label} to={to} className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-semibold text-ink-muted transition-colors hover:bg-brand-lavender hover:text-brand-accent">
              <Icon className="h-4 w-4" aria-hidden="true" />{label}
            </Link>
          )
        ))}
      </nav>
    </div>
  );
}
