import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

const SITE_NAME = 'CureNeed';
// The one public address of the storefront. Canonical and share URLs always use
// it, so copies of the site on other hosts (e.g. *.vercel.app) point search
// engines here instead of competing with it.
const SITE_URL = String(import.meta.env.VITE_PUBLIC_SITE_URL || 'https://www.cureneed.com').replace(/\/+$/, '');
const HOME_TITLE = 'CureNeed - Trusted Medicines & Pharmaceutical Products';
const DEFAULT_DESCRIPTION =
  'CureNeed supplies trusted branded generic medicines from verified Indian manufacturers to buyers in the USA, UK, Canada and Australia. Request a free quote.';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;

// Static defaults for crawlers that don't run JavaScript live in index.html;
// this replaces them per page once the app has loaded (Googlebot renders JS).
export default function SEO({ title, description = DEFAULT_DESCRIPTION, image, path, type = 'website', noindex = false }) {
  const location = useLocation();
  const fullTitle = title ? `${title} | ${SITE_NAME}` : HOME_TITLE;
  const pagePath = path ?? location.pathname;
  const url = `${SITE_URL}${pagePath === '/' ? '/' : pagePath}`;
  const shareImage = image || DEFAULT_IMAGE;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex, follow" />}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={shareImage} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={shareImage} />
    </Helmet>
  );
}
