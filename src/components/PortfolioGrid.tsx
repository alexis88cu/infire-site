'use client';

import { useMemo, useState } from 'react';
import type { Project } from '@/lib/data';
import Reveal from '@/components/motion/Reveal';

const SECTORS = ['All', 'Residential', 'Commercial', 'Institutional'];

export default function PortfolioGrid({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return projects.filter(p => {
      const matchSector = filter === 'All' || p.projectType === filter;
      const q = search.toLowerCase();
      const matchSearch = !q ||
        (p.projectName || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q) ||
        (p.sector || '').toLowerCase().includes(q);
      return matchSector && matchSearch;
    });
  }, [projects, filter, search]);

  return (
    <div className="page-wrap page-wash">
      <Reveal>
        <p className="section-label page-kicker">Our Work</p>
        <h1 className="page-title">Portfolio</h1>
        <p className="page-lead">
          {projects.length} fire protection projects across South Florida and beyond. Residential, commercial, and institutional — from single-family to luxury high-rises.
        </p>
      </Reveal>

      <div className="filter-bar">
        <div className="filter-group" role="group" aria-label="Filter by sector">
          {SECTORS.map(sector => (
            <button
              key={sector}
              type="button"
              className={filter === sector ? 'filter-btn active' : 'filter-btn'}
              aria-pressed={filter === sector}
              onClick={() => setFilter(sector)}
            >
              {sector}
            </button>
          ))}
        </div>
        <input
          type="text"
          className="search-input"
          placeholder="Search projects or cities..."
          value={search}
          aria-label="Search projects or cities"
          onChange={event => setSearch(event.target.value)}
        />
        <span className="filter-count">{filtered.length} projects</span>
      </div>

      <div key={filter} className="project-grid grid-fade">
        {filtered.map(project => <ProjectCard key={project.slug} project={project} />)}
      </div>
      {filtered.length === 0 && <p className="empty-note">No projects match this filter.</p>}
    </div>
  );
}

function ProjectCard({ project: p }: { project: Project }) {
  const mainImg = p.featuredImage || '';
  const done = p.deliveryStatus === 'Completed';

  return (
    <a href={`/portfolio/${p.slug}`} className="project-card">
      <div className="media">
        {mainImg ? (
          <img src={mainImg} alt={p.projectName} loading="lazy" decoding="async" />
        ) : (
          <div className="media-fallback">INFIRE</div>
        )}
        <div className="scrim" />
        <div className="chip-row">
          <span className="float-chip">{p.projectType}</span>
          {p.featured && <span className="float-chip hot">Featured</span>}
        </div>
        <span className="float-chip bottom">~{(p.estimatedSprinklers || 0).toLocaleString()} heads</span>
      </div>
      <div className="body">
        <h3 className="line-clamp-1">{p.projectName}</h3>
        <p className="meta">{p.city}, FL · {p.sector}</p>
        <p className="desc line-clamp-2">{p.description || ''}</p>
        <div className="card-foot">
          <span>{p.city}</span>
          <span className={done ? 'status-ok' : 'status-hot'}>{p.deliveryStatus || 'Completed'}</span>
        </div>
      </div>
    </a>
  );
}
