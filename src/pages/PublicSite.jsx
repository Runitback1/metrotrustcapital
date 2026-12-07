import { useEffect, useRef, useState } from "react";
import buildingImage from "../assets/images/dashboard-building.jpg";
import clientExecutiveDeskImage from "../assets/images/client-executive-desk.webp";
import clientBusinesswomanOfficeImage from "../assets/images/client-businesswoman-office.webp";
import clientExecutiveCarImage from "../assets/images/client-executive-car.webp";
import clientBusinesswomanProfileImage from "../assets/images/client-businesswoman-profile.webp";
import { translatePublicText } from "../utils/publicSiteI18n";
import "../styles/PublicSite.css";

const SUPPORT_EMAIL = "support@metrotrustcapital.com";
const supportLink = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("MetroTrust Capital support inquiry")}`;
const loginRoutes = new Set(["/login", "/personal/money-transfer", "/personal/profile"]);
const translate = (language, text) => translatePublicText(language, text);
const getLinkLabel = (link, language) =>
  link.href === "/learn/language" ? `🌐 ${language.toUpperCase()}` : translate(language, link.label);

const navGroups = [
  {
    label: "Personal",
    href: "/personal",
    links: [
      { label: "Money transfer", href: "/personal/money-transfer", detail: "Manage your transfers" },
      { label: "Virtual cards", href: "/personal/virtual-cards", detail: "Pay with confidence online" },
    ],
  },
  {
    label: "Business",
    href: "/business",
    links: [
      { label: "Internal transfer", href: "/business/internal-transfer", detail: "Move money within MetroTrust" },
      { label: "External transfer", href: "/business/external-transfer", detail: "Send to another institution" },
    ],
  },
  {
    label: "Learn",
    href: "/learn",
    links: [
      { label: "Help center", href: "/learn/help-center", detail: "Get support from our team" },
      { label: "🌐 EN", href: "/learn/language", detail: "Choose your language" },
    ],
  },
  {
    label: "Company",
    href: "/company",
    links: [
      { label: "About us", href: "/company/about", detail: "What guides our work" },
      { label: "Send an inquiry", href: supportLink, detail: "Email the support team", external: true },
      { label: "Location", href: "/company/location", detail: "A broad view of our presence" },
    ],
  },
];

const pages = {
  "/get-started": {
    eyebrow: "Start with MetroTrust",
    title: "How would you like to continue?",
    intro: "Choose to sign up for an account or contact our team for help.",
    links: [
      { label: "Sign up", href: "/login", detail: "Create your MetroTrust account." },
      { label: "Contact us", href: "/learn/help-center", detail: "Get help from our support team." },
    ],
  },
  "/personal": {
    eyebrow: "Banking that fits your life",
    title: "Personal banking, made more straightforward.",
    intro: "Explore the everyday tools that help you stay connected to your money, wherever life takes you.",
    links: navGroups[0].links,
  },
  "/business": {
    eyebrow: "Move money with clarity",
    title: "Transfer options for the way you work.",
    intro: "Learn how MetroTrust internal and external transfers work, and where to find them after you sign in.",
    links: navGroups[1].links,
  },
  "/learn": {
    eyebrow: "Here to make things clearer",
    title: "Helpful answers, when you need them.",
    intro: "Find support contact details and choose your preferred language for the account experience.",
    links: navGroups[2].links,
  },
  "/company": {
    eyebrow: "The people behind your banking",
    title: "A more considered approach to banking.",
    intro: "Learn about our service philosophy, contact our support team, or explore a general map of our global outlook.",
    links: navGroups[3].links,
  },
};

const loginCarouselImages = [
  "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=60&fm=webp",
  "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=60&fm=webp",
  "https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=60&fm=webp",
  "https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=1200&q=60&fm=webp",
];

const homepageImages = loginCarouselImages.map((src, index) => ({
  src,
  alt: [
    "Modern glass-fronted office building",
    "Business professionals collaborating in a meeting",
    "Professionals shaking hands",
    "Professionals in a bright modern office",
  ][index],
}));

const infoPages = {
  "/personal/virtual-cards": {
    category: "Personal",
    eyebrow: "Pay with more flexibility",
    title: "A digital card, ready when you are.",
    description:
      "Virtual cards give you a convenient way to make eligible online purchases without reaching for your physical wallet. Review available card details, security settings, and account eligibility after signing in.",
    bullets: [
      "Use a digital payment method for supported online purchases.",
      "Keep your card details close at hand in your account.",
      "Review available controls and card information securely after sign-in.",
    ],
    action: "Sign in to view cards",
    href: "/login",
    image: "card",
  },
  "/business/internal-transfer": {
    category: "Business",
    eyebrow: "Within the MetroTrust community",
    title: "Internal transfers, made simple.",
    description:
      "An internal transfer moves funds between eligible MetroTrust accounts. Sign in, open Transfers, select Internal Transfer, and enter the recipient account details and amount to get started.",
    bullets: [
      "Send to another eligible MetroTrust account.",
      "Check the recipient details and amount before submitting.",
      "Review transfer activity from your account after submission.",
    ],
    action: "Sign in to make a transfer",
    href: "/login",
    image: "transfer",
  },
  "/business/external-transfer": {
    category: "Business",
    eyebrow: "Beyond MetroTrust",
    title: "A clear path for external transfers.",
    description:
      "External transfers are intended for sending funds to an account at another financial institution. Sign in, open Transfers, choose External Transfer, and follow the prompts to provide the recipient and bank details.",
    bullets: [
      "Prepare the recipient's name and receiving-bank details.",
      "Review all information carefully before submitting a request.",
      "Track requests and their status from your account.",
    ],
    action: "Sign in to manage transfers",
    href: "/login",
    image: "transfer",
  },
  "/company/about": {
    category: "Company",
    eyebrow: "Our approach",
    title: "Thoughtful service. Useful technology. Banking with clarity.",
    description:
      "MetroTrust Capital brings digital account access, payment tools, and personal support together in one considered experience. We believe banking should feel understandable and dependable, with clear choices and secure access at every step.",
    bullets: [
      "Digital tools designed to make everyday account tasks easier to navigate.",
      "A focus on clear information and careful handling of account access.",
      "Support for questions about your profile, cards, and transfers.",
    ],
    action: "Visit the help center",
    href: "/learn/help-center",
    image: "building",
  },
};

function ArrowIcon() {
  return <span aria-hidden="true" className="public-arrow">↗</span>;
}

function PublicLink({ href, navigate, children, className = "", ...props }) {
  const isExternal = href.startsWith("mailto:");
  const opensNewTab = loginRoutes.has(href) || href === "/learn/help-center";
  return (
    <a
      href={href}
      className={className}
      target={opensNewTab ? "_blank" : undefined}
      rel={opensNewTab ? "noopener noreferrer" : undefined}
      onClick={isExternal || opensNewTab ? undefined : (event) => {
        event.preventDefault();
        navigate(href);
      }}
      {...props}
    >
      {children}
    </a>
  );
}

function Brand({ navigate, light = false }) {
  const isChristmasSeason = new Date().getMonth() === 11;

  return (
    <PublicLink href="/" navigate={navigate} className={`public-brand${light ? " public-brand-light" : ""}`}>
      <span className="public-brand-mark" aria-hidden="true">
        <svg viewBox="0 0 42 42" role="presentation">
          <path d="M5 17 21 6l16 11M8 20h26M10 33V21l6 8 5-9 5 9 6-8v12M8 36h26" />
        </svg>
        {isChristmasSeason && (
          <svg className="public-christmas-hat" viewBox="0 0 28 24" role="presentation">
            <path d="M4 17.5 18.5 2c2.2 5.3 2.8 9.5 3.8 12.6L4 17.5Z" fill="#c9343f" />
            <path d="M3 16.4c5.8-2.1 12-1.6 20.5 1.1l-1.5 3.2c-7.9-2.4-13.5-2.9-20-.8l1-3.5Z" fill="#fff" />
            <circle cx="19" cy="2.7" r="2.4" fill="#fff" />
          </svg>
        )}
      </span>
      <span>MetroTrust <b>Capital</b></span>
    </PublicLink>
  );
}

function SiteHeader({ navigate, isDarkTheme, toggleTheme, language }) {
  const [openMenu, setOpenMenu] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = (text) => translate(language, text);

  const closeMenus = () => {
    setOpenMenu("");
    setMobileOpen(false);
  };

  return (
    <header className="public-header">
      <div className="public-header-inner">
        <Brand navigate={navigate} />
        <button
          type="button"
          className="public-mobile-toggle"
          aria-expanded={mobileOpen}
          aria-label={t(mobileOpen ? "Close navigation" : "Open navigation")}
          onClick={() => setMobileOpen((open) => !open)}
        >
          <span /><span /><span />
        </button>
        <nav className={`public-nav${mobileOpen ? " public-nav-open" : ""}`} aria-label={t("Main navigation")}>
          {navGroups.map((group) => {
            const groupLabel = t(group.label);
            return (
              <div className={`public-nav-group${openMenu === group.label ? " public-nav-group-open" : ""}`} key={group.label}>
                <PublicLink
                  href={group.href}
                  navigate={(href) => { navigate(href); closeMenus(); }}
                  className="public-nav-link"
                >
                  {groupLabel}
                </PublicLink>
                <button
                  type="button"
                  className="public-nav-expand"
                  aria-label={t("Show {group} links").replace("{group}", groupLabel)}
                  aria-expanded={openMenu === group.label}
                  onClick={() => setOpenMenu((active) => active === group.label ? "" : group.label)}
                >
                  <span aria-hidden="true">⌄</span>
                </button>
                <div className="public-mega-menu">
                  {group.links.map((link) => (
                    <PublicLink
                      href={link.href}
                      navigate={(href) => { navigate(href); closeMenus(); }}
                      className="public-mega-link"
                      key={link.label}
                    >
                      <span>{getLinkLabel(link, language)}</span>
                      <small>{t(link.detail)}</small>
                    </PublicLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
        <div className="public-header-actions">
          <PublicLink href="/login" navigate={navigate} className="public-login-link">{t("Log in")}</PublicLink>
          <button
            type="button"
            className="public-theme-toggle"
            aria-label={t(`Switch to ${isDarkTheme ? "light" : "dark"} theme`)}
            title={t(`Switch to ${isDarkTheme ? "light" : "dark"} theme`)}
            onClick={toggleTheme}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {isDarkTheme ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                </>
              ) : (
                <path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" />
              )}
            </svg>
          </button>
          <PublicLink href="/get-started" navigate={navigate} className="public-button public-button-small">{t("Get started")} <ArrowIcon /></PublicLink>
        </div>
      </div>
    </header>
  );
}

function SiteFooter({ navigate, language }) {
  const t = (text) => translate(language, text);
  return (
    <footer className="public-footer">
      <div className="public-footer-main">
        <div className="public-footer-brand">
          <Brand navigate={navigate} light />
          <p>{t("Banking with a little more clarity.")}</p>
        </div>
        {navGroups.map((group) => (
          <div className="public-footer-column" key={group.label}>
            <h3>{t(group.label)}</h3>
            {group.links.map((link) => (
              <PublicLink key={link.label} href={link.href} navigate={navigate}>
                {getLinkLabel(link, language)}
              </PublicLink>
            ))}
          </div>
        ))}
      </div>
      <div className="public-footer-bottom">
        <span>© {new Date().getFullYear()} MetroTrust Capital</span>
        <span>{t("For account-specific assistance, contact")} <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</span>
      </div>
    </footer>
  );
}

const testimonials = [
  {
    quote: "I can see the details I need and know where to go next. It makes my banking feel much more manageable.",
    role: "Personal banking client",
    image: clientExecutiveDeskImage,
  },
  {
    quote: "The transfer steps are easy to follow, and I appreciate having a clear place to check in on my account.",
    role: "MetroTrust client",
    image: clientBusinesswomanOfficeImage,
  },
  {
    quote: "Having my account tools and support information together saves me time when I need to take care of something.",
    role: "Digital banking client",
    image: clientExecutiveCarImage,
  },
  {
    quote: "I like being able to review my options and take care of everyday banking in one straightforward place.",
    role: "Personal account holder",
    image: clientBusinesswomanProfileImage,
  },
];

function HomePage({ navigate, language }) {
  const t = (text) => translate(language, text);
  const [homepageImageIndex, setHomepageImageIndex] = useState(0);
  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedTestimonialImage, setFailedTestimonialImage] = useState("");
  const homepageTouchStart = useRef(null);
  const activeTestimonial = testimonials[testimonialIndex];

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setHomepageImageIndex((index) => (index + 1) % homepageImages.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [homepageImageIndex]);

  useEffect(() => {
    if (
      isPaused ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setTestimonialIndex((index) => (index + 1) % testimonials.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handleHomepageTouchStart = (event) => {
    homepageTouchStart.current = event.touches[0]?.clientX ?? null;
  };

  const handleHomepageTouchEnd = (event) => {
    const startX = homepageTouchStart.current;
    const endX = event.changedTouches[0]?.clientX;
    homepageTouchStart.current = null;

    if (startX === null || endX === undefined) return;

    const swipeDistance = startX - endX;
    if (Math.abs(swipeDistance) < 48) return;

    setHomepageImageIndex((index) =>
      (index + (swipeDistance > 0 ? 1 : homepageImages.length - 1)) % homepageImages.length
    );
  };

  return (
    <>
      <section className="public-hero">
        <div className="public-hero-copy">
          <div className="public-eyebrow"><span className="public-eyebrow-dot" /> {t("A better way to bank")}</div>
          <h1>{t("Welcome to MetroTrust Capital")}<span>.</span></h1>
          <p className="public-hero-tagline">{t("Where banking is simplified.")}</p>
          <p className="public-hero-description">
            {t("Banking should move at your pace. Explore secure account access, convenient transfers, and digital tools designed to make money management feel more straightforward.")}
          </p>
          <div className="public-hero-actions">
            <PublicLink href="/login" navigate={navigate} className="public-button">{t("Log in to your account")} <ArrowIcon /></PublicLink>
            <PublicLink href="/personal" navigate={navigate} className="public-text-link">{t("Explore personal banking")} <span aria-hidden="true">→</span></PublicLink>
          </div>
          <div className="public-hero-note"><span className="public-lock-icon" aria-hidden="true">⌑</span> {t("Your account remains behind secure sign-in.")}</div>
        </div>
        <div
          className="public-hero-art"
          role="region"
          aria-label={t("MetroTrust Capital highlights")}
          aria-roledescription={t("carousel")}
          onTouchStart={handleHomepageTouchStart}
          onTouchEnd={handleHomepageTouchEnd}
          onTouchCancel={() => {
            homepageTouchStart.current = null;
          }}
        >
          {homepageImages.map((image, index) => (
            <img
              key={image.src}
              className={`public-hero-slide${homepageImageIndex === index ? " public-hero-slide-active" : ""}`}
              src={image.src}
              alt={t(image.alt)}
              aria-hidden={homepageImageIndex !== index}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = buildingImage;
              }}
            />
          ))}
          <div className="public-art-overlay" />
          <div className="public-art-caption">
            <span>METROTRUST CAPITAL</span>
            <strong>{t("Confidence in every step.")}</strong>
          </div>
          <div className="public-art-card">
            <span className="public-art-card-icon">✳</span>
            <span><b>{t("Bank on your terms")}</b><small>{t("Explore tools built for everyday life")}</small></span>
            <span className="public-art-card-arrow">↗</span>
          </div>
        </div>
        <div className="public-hero-scroll"><span /> {t("Scroll to explore")}</div>
      </section>

      <section className="public-trust-strip" aria-label={t("MetroTrust services")}>
        <div><span>01</span><strong>{t("Personal banking")}</strong><small>{t("Everyday account access")}</small></div>
        <div><span>02</span><strong>{t("Digital cards")}</strong><small>{t("Convenient online payments")}</small></div>
        <div><span>03</span><strong>{t("Money transfers")}</strong><small>{t("Options for moving money")}</small></div>
        <div><span>04</span><strong>{t("Client support")}</strong><small>{t("Help when you need it")}</small></div>
      </section>

      <section className="public-section public-ways">
        <div className="public-section-heading">
          <div><div className="public-eyebrow">{t("Explore MetroTrust")}</div><h2>{t("Everyday banking,")}<br />{t("thoughtfully connected.")}</h2></div>
          <p>{t("Find the service you need, understand how it works, and sign in when you’re ready to take the next step.")}</p>
        </div>
        <div className="public-feature-grid">
          <PublicLink href="/personal/virtual-cards" navigate={navigate} className="public-feature-card public-feature-card-large">
            <span className="public-feature-icon public-icon-card">▰</span>
            <div><span className="public-feature-kicker">{t("PERSONAL")}</span><h3>{t("Digital cards for daily life.")}</h3><p>{t("Discover virtual card options and ways to use them for supported online payments.")}</p><span className="public-feature-cta">{t("Explore virtual cards")} <ArrowIcon /></span></div>
            <div className="public-card-illustration"><div className="public-card-chip" /><span>METROTRUST</span><i>••••  2846</i></div>
          </PublicLink>
          <PublicLink href="/business/internal-transfer" navigate={navigate} className="public-feature-card">
            <span className="public-feature-icon public-icon-transfer">↗</span><span className="public-feature-kicker">{t("TRANSFERS")}</span>
            <h3>{t("Move money with clarity.")}</h3><p>{t("Learn about internal and external transfer options in one place.")}</p><span className="public-feature-cta">{t("Explore transfers")} <ArrowIcon /></span>
            <div className="public-transfer-orbit" aria-hidden="true"><span>MT</span><i>↗</i><b>MT</b></div>
          </PublicLink>
          <PublicLink href="/learn/help-center" navigate={navigate} className="public-feature-card public-feature-support">
            <span className="public-feature-icon public-icon-support">✳</span><span className="public-feature-kicker">{t("HERE TO HELP")}</span>
            <h3>{t("Real support, easy to reach.")}</h3><p>{t("Get guidance for account access, cards, and transfers from our support team.")}</p><span className="public-feature-cta">{t("Visit the help center")} <ArrowIcon /></span>
          </PublicLink>
        </div>
      </section>

      <section className="public-quote-section">
        <div className="public-quote-top"><span className="public-eyebrow">{t("A simpler experience")}</span><div className="public-quote-controls">
          <button
            type="button"
            aria-label={t(isPaused ? "Play client perspectives" : "Pause client perspectives")}
            aria-pressed={isPaused}
            onClick={() => setIsPaused((paused) => !paused)}
          >
            {isPaused ? "▶" : "Ⅱ"}
          </button>
        </div></div>
        <div className="public-quote-body" key={testimonialIndex} aria-live="off">
          <div className="public-quote-photo">
            {failedTestimonialImage === activeTestimonial.image ? (
              <div className="public-quote-photo-fallback" aria-label={t("Client photo unavailable")}>MT</div>
            ) : (
              <img
                src={activeTestimonial.image}
                alt={t("Illustrative {role}").replace("{role}", t(activeTestimonial.role))}
                onError={() => setFailedTestimonialImage(activeTestimonial.image)}
              />
            )}
          </div>
          <div className="public-quote-content">
            <div className="public-quote-mark">“</div>
            <blockquote>{t(activeTestimonial.quote)}</blockquote>
            <div className="public-quote-attribution"><span><b>{t(activeTestimonial.role)}</b><small>{t("Illustrative client perspective")}</small></span></div>
          </div>
        </div>
      </section>

      <section className="public-bottom-cta">
        <div><span className="public-eyebrow">{t("Your next step")}</span><h2>{t("Banking, on a more human scale.")}</h2><p>{t("Sign in to explore your account, or find out more about MetroTrust services.")}</p></div>
        <PublicLink href="/login" navigate={navigate} className="public-button public-button-light">{t("Go to secure sign in")} <ArrowIcon /></PublicLink>
      </section>
    </>
  );
}

function LinkCards({ links, navigate, language }) {
  const t = (text) => translate(language, text);
  return (
    <div className="public-link-card-grid">
      {links.map((link, index) => (
        <PublicLink
          href={link.href}
          navigate={navigate}
          key={link.label}
          className="public-link-card"
        >
          <span className="public-link-card-number">0{index + 1}</span>
          <div><h3>{getLinkLabel(link, language)}</h3><p>{t(link.detail)}</p></div><ArrowIcon />
        </PublicLink>
      ))}
    </div>
  );
}

function CategoryPage({ page, navigate, language }) {
  const t = (text) => translate(language, text);
  return (
    <main className="public-subpage">
      <div className="public-subpage-heading">
        <div className="public-eyebrow">{t(page.eyebrow)}</div>
        <h1>{t(page.title)}</h1>
        <p>{t(page.intro)}</p>
      </div>
      <LinkCards links={page.links} navigate={navigate} language={language} />
      <div className="public-subpage-help">
        <span>{t("Need help deciding?")}</span><PublicLink href="/learn/help-center" navigate={navigate}>{t("Visit the help center")} <ArrowIcon /></PublicLink>
      </div>
    </main>
  );
}

function InfoPage({ page, navigate, language }) {
  const t = (text) => translate(language, text);
  const imageClass = `public-info-art public-info-art-${page.image}`;
  return (
    <main className="public-subpage public-info-page">
      <div className="public-info-copy">
        <div className="public-eyebrow">{t(page.category)} · {t(page.eyebrow)}</div>
        <h1>{t(page.title)}</h1>
        <p className="public-info-description">{t(page.description)}</p>
        <ul className="public-info-bullets">{page.bullets.map((item) => <li key={item}><span aria-hidden="true">✓</span>{t(item)}</li>)}</ul>
        <PublicLink href={page.href} navigate={navigate} className="public-button">{t(page.action)} <ArrowIcon /></PublicLink>
      </div>
      <div className={imageClass} aria-hidden="true">
        {page.image === "card" && <div className="public-info-card"><span>METROTRUST CAPITAL</span><i /><b>•••• &nbsp; •••• &nbsp; •••• &nbsp; 2846</b><small>{t("VIRTUAL")}</small></div>}
        {page.image === "transfer" && <div className="public-flow"><span>{t("YOUR ACCOUNT")}</span><i>↗</i><b>{t("RECIPIENT")}</b></div>}
        {page.image === "building" && <img src={buildingImage} alt="" />}
      </div>
    </main>
  );
}

function HelpPage({ navigate, language }) {
  const t = (text) => translate(language, text);
  return (
    <main className="public-subpage public-help-page">
      <div className="public-subpage-heading">
        <div className="public-eyebrow">{t("Learn · MetroTrust client care")}</div>
        <h1>{t("Here when you need a hand.")}</h1>
        <p>{t("Our support team can help with account access, profile questions, cards, and transfer guidance. Send us an email and include a brief description of how we can help. Please do not email your password, PIN, or full card details.")}</p>
      </div>
      <div className="public-help-card">
        <span className="public-help-icon">✉</span><div><h2>{t("Contact support by email")}</h2><p>{t("We’ll help direct your question to the right place.")}</p><a href={supportLink}>{t("Email support at")} {SUPPORT_EMAIL} <ArrowIcon /></a></div>
      </div>
      <div className="public-help-actions"><PublicLink href="/login" navigate={navigate}>{t("Sign in to manage your account")} <ArrowIcon /></PublicLink><PublicLink href="/learn/language" navigate={navigate}>{t("Change language")} <ArrowIcon /></PublicLink></div>
    </main>
  );
}

function LanguagePage({ appLanguage, setAppLanguage, language }) {
  const t = (text) => translate(language, text);
  const languages = [
    { code: "en", name: t("English"), native: "English" },
    { code: "es", name: t("Spanish"), native: "Español" },
    { code: "fr", name: t("French"), native: "Français" },
  ];
  return (
    <main className="public-subpage public-language-page">
      <div className="public-subpage-heading"><div className="public-eyebrow">{t("Learn · Language preferences")}</div><h1>{t("Choose your language.")}</h1><p>{t("Your preference is saved on this device and shared with the language setting inside your account.")}</p></div>
      <div className="public-language-options">
        {languages.map((language) => (
          <button type="button" key={language.code} aria-pressed={appLanguage === language.code} onClick={() => setAppLanguage(language.code)}>
            <span><b>{language.name}</b><small>{language.native}</small></span><i>{appLanguage === language.code ? t("Selected ✓") : t("Choose")}</i>
          </button>
        ))}
      </div>
    </main>
  );
}

function LocationPage({ language }) {
  const t = (text) => translate(language, text);
  return (
    <main className="public-subpage public-location-page">
      <div className="public-subpage-heading"><div className="public-eyebrow">{t("Company · Our outlook")}</div><h1>{t("Connected to a wider world.")}</h1><p>{t("This illustrative map gives a broad, non-specific view of our headquarters and wider outlook. Its markers are intentionally approximate and do not identify a street address.")}</p></div>
      <div className="public-map" role="img" aria-label={t("Illustrative map with broad regional markers, not specific office locations")}>
        <div className="public-map-grid" />
        <svg viewBox="0 0 900 390" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <path className="public-map-land" d="M89 102 130 74l31 10 16 24 31 7 12 22-18 17-28-3-13 18-31-7-8 22-30-10-13-34-22-9 5-18zm83 90 23 5 17 20-10 33-14 15-8-27-17-20zm143-141 28-14 29 10 31-4 23 20-11 19-30 6-14 29-19 2-17-25-24-9-17-21zm21 101 27-9 25 12 11 25-16 34-28 15-17-24-21-19zm91-120 44-17 58 8 40-6 28 20 57 8 44 31 53 6 36 27-11 21-48 5-18 24-37-4-30 19-28-3-27 21-35-9-16-29-26-8-10-25-38-1-26-26-24-7-13-27-37-7zm107 174 23-10 28 8 28 24-5 27-24 13-27-18-22-5z" />
          <path className="public-map-route" d="M196 151 Q350 34 497 167 T733 120" />
          <circle className="public-map-dot" cx="196" cy="151" r="7" /><circle className="public-map-dot" cx="497" cy="167" r="7" /><circle className="public-map-dot" cx="733" cy="120" r="7" />
        </svg>
        <div className="public-map-label">{t("A global perspective")} <span>{t("Illustrative only")}</span></div>
      </div>
    </main>
  );
}

export default function PublicSite({ path, navigate, appLanguage, setAppLanguage }) {
  const language = ["en", "es", "fr"].includes(appLanguage) ? appLanguage : "en";
  const [isDarkTheme, setIsDarkTheme] = useState(() => localStorage.getItem("theme") === "dark");
  const toggleTheme = () => {
    const nextIsDarkTheme = !isDarkTheme;
    localStorage.setItem("theme", nextIsDarkTheme ? "dark" : "light");
    setIsDarkTheme(nextIsDarkTheme);
  };

  let page;
  if (path === "/") {
    page = <HomePage navigate={navigate} language={language} />;
  } else if (pages[path]) {
    page = <CategoryPage page={pages[path]} navigate={navigate} language={language} />;
  } else if (infoPages[path]) {
    page = <InfoPage page={infoPages[path]} navigate={navigate} language={language} />;
  } else if (path === "/learn/help-center") {
    page = <HelpPage navigate={navigate} language={language} />;
  } else if (path === "/learn/language") {
    page = <LanguagePage appLanguage={appLanguage} setAppLanguage={setAppLanguage} language={language} />;
  } else if (path === "/company/location") {
    page = <LocationPage language={language} />;
  } else {
    page = <HomePage navigate={navigate} language={language} />;
  }

  return (
    <div className={`public-site${isDarkTheme ? " public-site-dark" : ""}`}>
      <SiteHeader navigate={navigate} isDarkTheme={isDarkTheme} toggleTheme={toggleTheme} language={language} />
      {page}
      <SiteFooter navigate={navigate} language={language} />
    </div>
  );
}
