export type Facility = {
  id: string;
  name: string;
  type: string | null;
  status: string | null;
  program: string | null;
  phoneNumber: string | null;
  description: string | null;
  licenseNumber: string | null;
  licenseEffectiveDate: string | null;
  licenseExpirationDate: string | null;
  licensedCapacity: number | null;
  sourceRunDate: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  sourceRetrievedAt: string | null;
  availableBedCount: number | null;
  ownerUpdatedAt: string | null;
};

export type FacilityPage = {
  content: Facility[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type FacilityFilters = {
  search: string;
  city: string;
  state: string;
  minimumCapacity: string;
  sort: "name" | "city" | "capacity" | "sourceRunDate";
  direction: "asc" | "desc";
};

export const DEFAULT_FILTERS: FacilityFilters = {
  search: "",
  city: "",
  state: "",
  minimumCapacity: "",
  sort: "name",
  direction: "asc",
};

export function buildFacilityQuery(
  filters: FacilityFilters,
  page: number,
  size = 12,
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    sort: filters.sort,
    direction: filters.direction,
  });

  if (filters.search.trim()) {
    params.set("search", filters.search.trim());
  }
  if (filters.city.trim()) {
    params.set("city", filters.city.trim());
  }
  if (filters.state.trim()) {
    params.set("state", filters.state.trim().toUpperCase());
  }
  if (filters.minimumCapacity) {
    params.set("minimumCapacity", filters.minimumCapacity);
  }

  return params.toString();
}
