import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { FaArrowRight, FaBookOpen, FaCheck, FaMagnifyingGlass, FaXmark } from "react-icons/fa6";
import Seo from "../components/Seo.jsx";
import { fetchBlogs } from "../services/blogApi.js";
import "./BlogListPage.css";

const BLOG_DESCRIPTION =
  "Resume examples, ATS tips, job search advice, and career guides from ShortlistSetu.";

const rise = (delay) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] } });

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

export default function BlogListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ items: [], categories: [], page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(searchParams.get("q") || "");

  const page = Number(searchParams.get("page") || 1);
  const category = searchParams.get("category") || "";
  const tag = searchParams.get("tag") || "";
  const q = searchParams.get("q") || "";
  const filtered = Boolean(category || tag || q);
  const limit = filtered ? 9 : 10; // unfiltered: one lead article above rows of three

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchBlogs({ page, limit, category, tag, q })
      .then((result) => { if (active) setData(result); })
      .catch((err) => { if (active) setError(err?.response?.data?.message || "Unable to load blog posts."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, limit, category, tag, q]);

  useEffect(() => { setQuery(q); }, [q]);

  const canonical = useMemo(() => `${window.location.origin}/blog`, []);
  const items = data.items || [];
  const lead = !filtered && page === 1 ? items[0] : null;
  const rest = lead ? items.slice(1) : items;
  const counts = data.categoryCounts || {};
  const allCount = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const heading = q ? `Results for “${q}”` : category || (tag ? `Tagged “${tag}”` : "Latest articles");

  function updateFilters(next) {
    const params = new URLSearchParams(searchParams);
    Object.entries({ page: "", ...next }).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    setSearchParams(params);
  }

  function submitSearch(event) {
    event.preventDefault();
    updateFilters({ q: query.trim() });
  }

  const showCategory = (name) => updateFilters({ category: name, tag: "", q: "" });

  return (
    <div className="blog-index">
      <Seo
        title="Resume And Job Search Blog"
        description={BLOG_DESCRIPTION}
        canonical={canonical}
        jsonLd={{ "@context": "https://schema.org", "@type": "Blog", name: "ShortlistSetu Blog", description: BLOG_DESCRIPTION, url: canonical }}
      />

      <section className="nbh-hero">
        <div className="nbh-hero-bg" aria-hidden="true">
          <div className="nbh-orb-blue" />
          <div className="nbh-orb-violet" />
          <div className="nbh-dot-grid" />
        </div>
        <div className="nbh-hero-inner">
          <motion.div className="nbh-eyebrow" {...rise(0)}>
            <FaBookOpen /> Career Resource Hub
          </motion.div>
          <motion.h1 className="nbh-hero-h1" {...rise(0.08)}>
            Land More Interviews With <span className="nbh-gradient-text">Expert Strategies</span>
          </motion.h1>
          <motion.p className="nbh-hero-sub" {...rise(0.15)}>
            ATS tips, resume guides, interview prep, and career growth resources for job seekers.
          </motion.p>
          <motion.form onSubmit={submitSearch} className="nbh-hero-search" role="search" {...rise(0.22)}>
            <label className="nbh-hero-search-field">
              <FaMagnifyingGlass className="nbh-search-icon" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search resume guides, ATS tips, interview questions…" aria-label="Search articles" />
              {query ? (
                <button type="button" className="nbh-search-clear" aria-label="Clear search" onClick={() => { setQuery(""); updateFilters({ q: "" }); }}>
                  <FaXmark />
                </button>
              ) : null}
            </label>
            <button type="submit" className="nbh-search-submit">
              Search <FaArrowRight />
            </button>
          </motion.form>
          <motion.div className="nbh-trust-chips" {...rise(0.3)}>
            <span><FaCheck /> Resume Guides</span>
            <span><FaCheck /> ATS Explained</span>
            <span><FaCheck /> Interview Prep</span>
            <span><FaCheck /> Free To Read</span>
          </motion.div>
        </div>
      </section>

      {data.categories?.length ? (
        <div className="blog-topics-bar">
          <nav className="blog-wrap blog-topics" aria-label="Topics">
            {["", ...data.categories].map((name) => (
              <button key={name || "all"} type="button" aria-pressed={name ? category === name : !filtered} onClick={() => showCategory(name)}>
                {name || "All articles"}
              </button>
            ))}
          </nav>
          <div className="blog-wrap blog-topic-select">
            <label htmlFor="blog-topic">Topic</label>
            <select id="blog-topic" value={category} onChange={(event) => showCategory(event.target.value)}>
              <option value="">All articles{allCount ? ` (${allCount})` : ""}</option>
              {data.categories.map((name) => (
                <option key={name} value={name}>{name}{counts[name] ? ` (${counts[name]})` : ""}</option>
              ))}
            </select>
          </div>
        </div>
      ) : null}

      <div className="blog-wrap blog-body">
        {error ? <p className="blog-state is-error" role="alert">{error}</p> : null}
        {loading ? <p className="blog-state" role="status">Loading articles…</p> : null}

        {!loading && !error ? (
          <>
            {lead ? <ArticleCard blog={lead} lead /> : null}

            {rest.length ? (
              <section aria-labelledby="blog-list-heading">
                <div className="blog-section-title">
                  <h2 id="blog-list-heading">{heading}</h2>
                  {filtered ? <button type="button" onClick={() => showCategory("")}>View all articles</button> : null}
                </div>
                <div className="blog-grid">
                  {rest.map((blog) => <ArticleCard key={blog._id} blog={blog} />)}
                </div>
              </section>
            ) : null}

            {!items.length ? (
              <div className="blog-state">
                <p>No articles found.</p>
                {filtered ? <button type="button" onClick={() => showCategory("")}>View all articles</button> : null}
              </div>
            ) : null}

            {data.pages > 1 ? (
              <nav className="blog-pages" aria-label="Pages">
                <button type="button" disabled={page <= 1} onClick={() => updateFilters({ page: String(page - 1) })}>← Newer</button>
                <span>Page {data.page} of {data.pages}</span>
                <button type="button" disabled={page >= data.pages} onClick={() => updateFilters({ page: String(page + 1) })}>Older →</button>
              </nav>
            ) : null}
          </>
        ) : null}

        <aside className="blog-cta">
          <div>
            <h2>Put the advice to work</h2>
            <p>Build an ATS-friendly resume and check it against the job you want.</p>
          </div>
          <div className="blog-cta-actions">
            <Link to="/builder" className="is-primary">Build resume free</Link>
            <Link to="/templates">View templates</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ArticleCard({ blog, lead = false }) {
  const Title = lead ? "h2" : "h3";

  return (
    <Link to={`/blog/${blog.slug}`} className={`blog-card${lead ? " is-lead" : ""}`}>
      <div className="blog-card-image">
        {blog.featuredImage?.url ? <img src={blog.featuredImage.url} alt="" loading={lead ? "eager" : "lazy"} /> : null}
      </div>
      <div className="blog-card-text">
        <span className="blog-card-category">{blog.category}</span>
        <Title>{blog.title}</Title>
        {blog.excerpt ? <p>{blog.excerpt}</p> : null}
        <div className="blog-card-meta">
          <span>{formatDate(blog.publishedAt || blog.createdAt)}</span>
          <span>{blog.readingTime} min read</span>
          {lead ? <strong>Read article <FaArrowRight aria-hidden="true" /></strong> : null}
        </div>
      </div>
    </Link>
  );
}
