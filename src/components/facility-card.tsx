import { Facility } from "@/lib/facilities";
import { CapacityIcon, LicenseIcon, LocationIcon, PhoneIcon } from "./icons";

type FacilityCardProps = {
  facility: Facility;
};

function formatLocation(facility: Facility) {
  return [facility.city, facility.state].filter(Boolean).join(", ");
}

function formatAddress(facility: Facility) {
  return [facility.street, facility.postalCode].filter(Boolean).join(" · ");
}

export function FacilityCard({ facility }: FacilityCardProps) {
  const mapsQuery = encodeURIComponent(
    [facility.street, facility.city, facility.state, facility.postalCode]
      .filter(Boolean)
      .join(", "),
  );

  return (
    <article className="facility-card">
      <div className="card-accent" />
      <div className="card-heading">
        <div>
          <span className="status-pill">
            <span aria-hidden="true" />
            {facility.status ?? "Current"}
          </span>
          <h3>{facility.name}</h3>
        </div>
        {facility.licensedCapacity !== null && (
          <span className="capacity-badge">
            <CapacityIcon />
            <strong>{facility.licensedCapacity}</strong>
            <small>beds</small>
          </span>
        )}
      </div>

      <div className="card-details">
        {facility.availableBedCount !== null && (
          <div className="availability-row">
            <strong>
              {facility.availableBedCount === 0
                ? "No open beds reported"
                : `${facility.availableBedCount} open ${
                    facility.availableBedCount === 1 ? "bed" : "beds"
                  } reported`}
            </strong>
            <span>
              {facility.ownerUpdatedAt
                ? `Updated ${new Date(facility.ownerUpdatedAt).toLocaleDateString()}`
                : ""}
            </span>
          </div>
        )}
        <div className="detail-row">
          <LocationIcon />
          <div>
            <strong>{formatLocation(facility) || "Location unavailable"}</strong>
            <span>{formatAddress(facility) || "Address unavailable"}</span>
          </div>
        </div>

        {facility.phoneNumber && (
          <div className="detail-row">
            <PhoneIcon />
            <div>
              <strong>Call the home</strong>
              <a href={`tel:${facility.phoneNumber.replace(/[^\d+]/g, "")}`}>
                {facility.phoneNumber}
              </a>
            </div>
          </div>
        )}

        {facility.licenseNumber && (
          <div className="detail-row">
            <LicenseIcon />
            <div>
              <strong>License</strong>
              <span>{facility.licenseNumber}</span>
            </div>
          </div>
        )}
      </div>

      <a
        className="card-link"
        href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
        target="_blank"
        rel="noreferrer"
      >
        View on map
        <span aria-hidden="true">→</span>
      </a>
    </article>
  );
}
