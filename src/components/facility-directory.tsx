"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  buildFacilityQuery,
  DEFAULT_FILTERS,
  FacilityFilters,
  FacilityPage,
} from "@/lib/facilities";
import { FacilityCard } from "./facility-card";
import { FilterIcon, SearchIcon } from "./icons";

const PAGE_SIZE = 12;

export function FacilityDirectory() {
  const [draftFilters, setDraftFilters] =
    useState<FacilityFilters>(DEFAULT_FILTERS);
  const [filters, setFilters] = useState<FacilityFilters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(0);
  const [data, setData] = useState<FacilityPage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const query = useMemo(
    () => buildFacilityQuery(filters, page, PAGE_SIZE),
    [filters, page],
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadFacilities() {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/facilities?${query}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("We couldn't load the facility directory.");
        }

        setData((await response.json()) as FacilityPage);
      } catch (requestError) {
        if ((requestError as Error).name !== "AbortError") {
          setError("We couldn't load the directory. Please try again shortly.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadFacilities();
    return () => controller.abort();
  }, [query, refreshKey]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilters(draftFilters);
    setPage(0);
  }

  function clearFilters() {
    setDraftFilters(DEFAULT_FILTERS);
    setFilters(DEFAULT_FILTERS);
    setPage(0);
  }

  const hasActiveFilters =
    filters.search ||
    filters.city ||
    filters.state ||
    filters.minimumCapacity ||
    filters.sort !== "name" ||
    filters.direction !== "asc";

  return (
    <div className="site-shell">
      <header className="header">
        <a className="brand" href="#" aria-label="Care Finder home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
          </span>
          <span>Care Finder</span>
        </a>
        <span className="header-note">Arizona Assisted Living Directory</span>
        <a className="owner-link" href="/owner/login">
          Facility owner sign in
        </a>
      </header>

      <section className="directory" aria-labelledby="directory-heading">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Explore your options</span>
            <h2 id="directory-heading">Assisted living homes</h2>
          </div>
          {data && (
            <p className="result-count">
              <strong>{data.totalElements.toLocaleString()}</strong> current
              homes
            </p>
          )}
        </div>

        <form className="filters" onSubmit={applyFilters}>
          <div className="filter-title">
            <FilterIcon />
            <span>Refine results</span>
          </div>

          <label className="field field-search">
            <span>Search</span>
            <div className="input-with-icon">
              <SearchIcon />
              <input
                type="search"
                placeholder="Name, license, address..."
                value={draftFilters.search}
                onChange={(event) =>
                  setDraftFilters({
                    ...draftFilters,
                    search: event.target.value,
                  })
                }
              />
            </div>
          </label>

          <label className="field">
            <span>City</span>
            <input
              type="text"
              placeholder="e.g. Phoenix"
              value={draftFilters.city}
              onChange={(event) =>
                setDraftFilters({
                  ...draftFilters,
                  city: event.target.value,
                })
              }
            />
          </label>

          <label className="field field-small">
            <span>State</span>
            <input
              type="text"
              maxLength={2}
              placeholder="AZ"
              value={draftFilters.state}
              onChange={(event) =>
                setDraftFilters({
                  ...draftFilters,
                  state: event.target.value,
                })
              }
            />
          </label>

          <label className="field field-small">
            <span>Min. capacity</span>
            <input
              type="number"
              min="0"
              placeholder="Any"
              value={draftFilters.minimumCapacity}
              onChange={(event) =>
                setDraftFilters({
                  ...draftFilters,
                  minimumCapacity: event.target.value,
                })
              }
            />
          </label>

          <label className="field">
            <span>Sort by</span>
            <select
              value={draftFilters.sort}
              onChange={(event) =>
                setDraftFilters({
                  ...draftFilters,
                  sort: event.target.value as FacilityFilters["sort"],
                })
              }
            >
              <option value="name">Facility name</option>
              <option value="city">City</option>
              <option value="capacity">Capacity</option>
              <option value="sourceRunDate">Source date</option>
            </select>
          </label>

          <label className="field field-small">
            <span>Order</span>
            <select
              value={draftFilters.direction}
              onChange={(event) =>
                setDraftFilters({
                  ...draftFilters,
                  direction: event.target.value as FacilityFilters["direction"],
                })
              }
            >
              <option value="asc">A–Z / low–high</option>
              <option value="desc">Z–A / high–low</option>
            </select>
          </label>

          <div className="filter-actions">
            <button className="button button-primary" type="submit">
              Apply filters
            </button>
            {hasActiveFilters && (
              <button
                className="button button-quiet"
                type="button"
                onClick={clearFilters}
              >
                Clear
              </button>
            )}
          </div>
        </form>

        <div className="results" aria-live="polite">
          {isLoading && (
            <div className="status-panel">
              <div className="spinner" aria-hidden="true" />
              <p>Finding caring places...</p>
            </div>
          )}

          {!isLoading && error && (
            <div className="status-panel status-error" role="alert">
              <p>{error}</p>
              <button
                className="button button-primary"
                type="button"
                onClick={() => setRefreshKey((current) => current + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {!isLoading && !error && data?.content.length === 0 && (
            <div className="status-panel">
              <p>No homes match these filters.</p>
              <button
                className="button button-primary"
                type="button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            </div>
          )}

          {!isLoading && !error && data && data.content.length > 0 && (
            <>
              <div className="facility-grid">
                {data.content.map((facility) => (
                  <FacilityCard key={facility.id} facility={facility} />
                ))}
              </div>

              <nav className="pagination" aria-label="Facility results pages">
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={data.first}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </button>
                <span>
                  Page <strong>{data.page + 1}</strong> of{" "}
                  <strong>{data.totalPages}</strong>
                </span>
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={data.last}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </button>
              </nav>
            </>
          )}
        </div>
      </section>

      <footer>
        <span>Care Finder</span>
        <p>Information is sourced from Arizona&apos;s current public facility data.</p>
      </footer>
    </div>
  );
}
