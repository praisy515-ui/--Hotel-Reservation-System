import { Layers } from 'lucide-react';

export default function SectionPlaceholder({ title, description, endpoints = [] }) {
  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>

      <section className="module-card">
        <div className="module-meta">
          <Layers size={14} />
          <span>Module Structure Ready</span>
        </div>
        <h3>{title} Interface</h3>
        <p>
          This section layout is ready to connect directly to the existing backend API routes in the
          next phase without modifying the database or Express endpoints.
        </p>

        {endpoints.length > 0 && (
          <div className="endpoint-list" aria-label="Backend API Endpoints">
            {endpoints.map((ep) => (
              <span key={ep} className="endpoint-chip">
                {ep}
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
