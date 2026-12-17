"use client";

import { FormEvent, useEffect, useState } from "react";
import { fetchAuthSession, getCurrentUser, signOut } from "aws-amplify/auth";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { configureCognito } from "@/lib/cognito";

type Bed = {
  room: "private" | "shared";
  gender: "male" | "female" | "either";
  availableNow: boolean;
  availableOn: string;
};

type Photo = { id: number; fileName: string; url: string };
type NewPhoto = { fileName: string; contentType: string; base64Data: string };
type AccessRequest = {
  id: number;
  facilityId: string;
  facilityName: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
};

type OwnerListing = {
  facilityId: string;
  altcsPlans: string[];
  privatePay: boolean;
  ltcInsurance: boolean;
  vaBenefits: boolean;
  memoryCare: boolean;
  twoPersonAssist: boolean;
  hoyerLift: boolean;
  bariatric: boolean;
  hospice: boolean;
  awakeStaffAtNight: boolean;
  maxResidents: number | null;
  notesForCaseManagers: string;
  website: string;
  privateRoomPrice: string;
  sharedRoomPrice: string;
  infoWriteup: string;
  reviewsUrl: string;
  availabilityNote: string;
  beds: Bed[];
  photos: Photo[];
  updatedAt: string | null;
};

const EMPTY_LISTING: OwnerListing = {
  facilityId: "",
  altcsPlans: [],
  privatePay: false,
  ltcInsurance: false,
  vaBenefits: false,
  memoryCare: false,
  twoPersonAssist: false,
  hoyerLift: false,
  bariatric: false,
  hospice: false,
  awakeStaffAtNight: false,
  maxResidents: null,
  notesForCaseManagers: "",
  website: "",
  privateRoomPrice: "",
  sharedRoomPrice: "",
  infoWriteup: "",
  reviewsUrl: "",
  availabilityNote: "",
  beds: [],
  photos: [],
  updatedAt: null,
};

const ALTCS_PLANS = ["Mercy Care", "UnitedHealthcare", "Banner UFC"];
const PAY_OPTIONS = [
  ["privatePay", "Private pay"],
  ["ltcInsurance", "Long-term care insurance"],
  ["vaBenefits", "VA benefits"],
] as const;
const CARE_OPTIONS = [
  ["memoryCare", "Memory care"],
  ["twoPersonAssist", "Two-person assist"],
  ["hoyerLift", "Hoyer lift"],
  ["bariatric", "Bariatric"],
  ["hospice", "Hospice"],
  ["awakeStaffAtNight", "Awake staff at night"],
] as const;

async function accessToken() {
  const session = await fetchAuthSession();
  const token = session.tokens?.accessToken?.toString();
  if (!token) {
    throw new Error("Your session has expired. Please sign in again.");
  }
  return token;
}

async function requestJson<T>(path: string, method: "GET" | "POST" | "PUT", body?: unknown) {
  const token = await accessToken();
  const response = await fetch(path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(payload?.message || "The request could not be completed.");
  }
  return payload as T;
}

async function compressPhoto(file: File): Promise<NewPhoto> {
  const image = new window.Image();
  const objectUrl = URL.createObjectURL(file);
  try {
    image.src = objectUrl;
    await image.decode();
    const scale = Math.min(1, 960 / image.width, 720 / image.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Could not prepare that photo.");
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error("Could not prepare that photo."))),
        "image/jpeg",
        0.82,
      );
    });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    return {
      fileName: file.name.replace(/\.[^.]+$/, "") + ".jpg",
      contentType: "image/jpeg",
      base64Data: btoa(binary),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function OwnerPortal() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [selectedFacility, setSelectedFacility] = useState("");
  const [licenseOrId, setLicenseOrId] = useState("");
  const [listing, setListing] = useState<OwnerListing>(EMPTY_LISTING);
  const [keepPhotoIds, setKeepPhotoIds] = useState<number[]>([]);
  const [newPhotos, setNewPhotos] = useState<NewPhoto[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        await configureCognito();
        const user = await getCurrentUser();
        const rows = await requestJson<AccessRequest[]>("/api/owner/access-requests", "GET");
        if (active) {
          setEmail(user.signInDetails?.loginId ?? user.username);
          setRequests(rows);
        }
      } catch (requestError) {
        if (active) {
          if ((requestError as Error).message.includes("not configured")) {
            setError((requestError as Error).message);
          } else {
            router.replace("/owner/login");
          }
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    void initialize();
    return () => { active = false; };
  }, [router]);

  async function chooseFacility(facilityId: string) {
    setSelectedFacility(facilityId);
    setError("");
    setMessage("");
    if (!facilityId) {
      setListing(EMPTY_LISTING);
      setKeepPhotoIds([]);
      setNewPhotos([]);
      return;
    }
    try {
      const result = await requestJson<OwnerListing>(
        `/api/owner/facilities/${encodeURIComponent(facilityId)}`,
        "GET",
      );
      setListing({ ...EMPTY_LISTING, ...result });
      setKeepPhotoIds(result.photos.map((photo) => photo.id));
      setNewPhotos([]);
    } catch (requestError) {
      setError((requestError as Error).message);
    }
  }

  async function requestFacilityAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      const request = await requestJson<AccessRequest>("/api/owner/access-requests", "POST", {
        facilityId: licenseOrId.trim(),
      });
      setRequests((current) => [
        request,
        ...current.filter((item) => item.id !== request.id),
      ]);
      setLicenseOrId("");
      setMessage("Your request was sent. An administrator must approve it before you can edit the listing.");
    } catch (requestError) {
      setError((requestError as Error).message);
    }
  }

  async function saveListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFacility) {
      return;
    }
    setError("");
    setMessage("");
    setIsSaving(true);
    try {
      const result = await requestJson<OwnerListing>(
        `/api/owner/facilities/${encodeURIComponent(selectedFacility)}`,
        "PUT",
        {
          altcsPlans: listing.altcsPlans,
          privatePay: listing.privatePay,
          ltcInsurance: listing.ltcInsurance,
          vaBenefits: listing.vaBenefits,
          memoryCare: listing.memoryCare,
          twoPersonAssist: listing.twoPersonAssist,
          hoyerLift: listing.hoyerLift,
          bariatric: listing.bariatric,
          hospice: listing.hospice,
          awakeStaffAtNight: listing.awakeStaffAtNight,
          maxResidents: listing.maxResidents,
          notesForCaseManagers: listing.notesForCaseManagers,
          website: listing.website,
          privateRoomPrice: listing.privateRoomPrice,
          sharedRoomPrice: listing.sharedRoomPrice,
          infoWriteup: listing.infoWriteup,
          reviewsUrl: listing.reviewsUrl,
          availabilityNote: listing.availabilityNote,
          beds: listing.beds,
          keepPhotoIds,
          newPhotos,
        },
      );
      setListing({ ...EMPTY_LISTING, ...result });
      setKeepPhotoIds(result.photos.map((photo) => photo.id));
      setNewPhotos([]);
      setMessage("Your listing has been updated.");
    } catch (requestError) {
      setError((requestError as Error).message);
    } finally {
      setIsSaving(false);
    }
  }

  function updateField<K extends keyof OwnerListing>(field: K, value: OwnerListing[K]) {
    setListing((current) => ({ ...current, [field]: value }));
  }

  function toggleListValue(value: string) {
    setListing((current) => ({
      ...current,
      altcsPlans: current.altcsPlans.includes(value)
        ? current.altcsPlans.filter((plan) => plan !== value)
        : [...current.altcsPlans, value],
    }));
  }

  function updateBed(index: number, patch: Partial<Bed>) {
    setListing((current) => ({
      ...current,
      beds: current.beds.map((bed, i) => i === index ? { ...bed, ...patch } : bed),
    }));
  }

  async function addPhotos(files: FileList | null) {
    if (!files) {
      return;
    }
    const remaining = 3 - keepPhotoIds.length - newPhotos.length;
    if (files.length > remaining) {
      setError(`You can add up to ${remaining} more photo${remaining === 1 ? "" : "s"}.`);
      return;
    }
    setError("");
    try {
      const compressed = await Promise.all(Array.from(files).map(compressPhoto));
      setNewPhotos((current) => [...current, ...compressed]);
    } catch (photoError) {
      setError((photoError as Error).message);
    }
  }

  async function logOut() {
    await signOut();
    router.replace("/owner/login");
  }

  const approvedRequests = requests.filter((request) => request.status === "APPROVED");
  const selectedRequest = requests.find((request) => request.facilityId === selectedFacility);

  if (isLoading) {
    return <main className="owner-shell"><p className="owner-intro">Loading your account...</p></main>;
  }

  return (
    <main className="owner-shell">
      <header className="owner-header">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true"><span /><span /></span>
          <span>NextBed</span>
        </Link>
        <div className="owner-account">
          <span>{email}</span>
          <button className="button button-secondary" type="button" onClick={logOut}>Sign out</button>
        </div>
      </header>

      <section className="owner-panel">
        <span className="eyebrow">Facility owner portal</span>
        <h1>Keep your listing up to date</h1>
        <p className="owner-intro">
          Report beds and facility details. Do not enter resident names or health information.
        </p>

        {error && <p className="owner-message owner-error" role="alert">{error}</p>}
        {message && <p className="owner-message" role="status">{message}</p>}

        <section className="owner-access">
          <h2>Facility access</h2>
          <form className="owner-access-form" onSubmit={requestFacilityAccess}>
            <label className="owner-field">
              <span>Request access by license number or facility record ID</span>
              <input
                required
                value={licenseOrId}
                onChange={(event) => setLicenseOrId(event.target.value)}
                placeholder="For example, the license shown in the directory"
              />
            </label>
            <button className="button button-primary" type="submit">Request access</button>
          </form>
          {requests.length > 0 && (
            <ul className="owner-request-list">
              {requests.map((request) => (
                <li key={request.id}>
                  <span><strong>{request.facilityName}</strong> · {request.status.toLowerCase()}</span>
                  {request.status === "APPROVED" && (
                    <button className="owner-link-button" type="button" onClick={() => void chooseFacility(request.facilityId)}>
                      Edit listing
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {requests.length === 0 && (
            <p className="owner-help">Access requests are reviewed by an administrator before you can edit a facility.</p>
          )}
        </section>

        {approvedRequests.length > 0 && (
          <label className="owner-field owner-facility-select">
            <span>Choose an approved facility</span>
            <select
              value={selectedFacility}
              onChange={(event) => void chooseFacility(event.target.value)}
            >
              <option value="">Select a facility</option>
              {approvedRequests.map((request) => (
                <option key={request.facilityId} value={request.facilityId}>{request.facilityName}</option>
              ))}
            </select>
          </label>
        )}

        {selectedFacility && selectedRequest && (
          <form className="owner-form owner-listing-form" onSubmit={saveListing}>
            <h2>{selectedRequest.facilityName}</h2>
            <p className="owner-help">
              Only current facility owners can change availability. Report one row per open bed.
              {listing.updatedAt && ` Last saved ${new Date(listing.updatedAt).toLocaleString()}.`}
            </p>

            <section className="owner-section">
              <h3>Open beds</h3>
              {listing.beds.map((bed, index) => (
                <div className="owner-bed-row" key={index}>
                  <label className="owner-field">
                    <span>Room</span>
                    <select value={bed.room} onChange={(event) => updateBed(index, { room: event.target.value as Bed["room"] })}>
                      <option value="private">Private</option>
                      <option value="shared">Shared</option>
                    </select>
                  </label>
                  <label className="owner-field">
                    <span>Bed for</span>
                    <select value={bed.gender} onChange={(event) => updateBed(index, { gender: event.target.value as Bed["gender"] })}>
                      <option value="either">Male or female</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </label>
                  <label className="owner-check">
                    <input
                      type="checkbox"
                      checked={bed.availableNow}
                      onChange={(event) => updateBed(index, {
                        availableNow: event.target.checked,
                        availableOn: event.target.checked ? "" : bed.availableOn,
                      })}
                    />
                    Available now
                  </label>
                  {!bed.availableNow && (
                    <label className="owner-field">
                      <span>Available on</span>
                      <input type="date" required value={bed.availableOn} onChange={(event) => updateBed(index, { availableOn: event.target.value })} />
                    </label>
                  )}
                  <button className="owner-remove" type="button" onClick={() => updateField("beds", listing.beds.filter((_, i) => i !== index))}>
                    Remove bed
                  </button>
                </div>
              ))}
              <button
                className="button button-secondary"
                type="button"
                disabled={listing.beds.length >= 10}
                onClick={() => updateField("beds", [...listing.beds, {
                  room: "private",
                  gender: "either",
                  availableNow: true,
                  availableOn: "",
                }])}
              >
                Add an open bed ({listing.beds.length}/10)
              </button>
              <label className="owner-field">
                <span>Availability note</span>
                <textarea maxLength={300} value={listing.availabilityNote} onChange={(event) => updateField("availabilityNote", event.target.value)} />
              </label>
            </section>

            <section className="owner-section">
              <h3>Payment and care</h3>
              <fieldset className="owner-check-grid">
                <legend>ALTCS plans accepted</legend>
                {ALTCS_PLANS.map((plan) => (
                  <label className="owner-check" key={plan}>
                    <input type="checkbox" checked={listing.altcsPlans.includes(plan)} onChange={() => toggleListValue(plan)} />
                    {plan}
                  </label>
                ))}
              </fieldset>
              <fieldset className="owner-check-grid">
                <legend>Other payment types</legend>
                {PAY_OPTIONS.map(([field, label]) => (
                  <label className="owner-check" key={field}>
                    <input type="checkbox" checked={listing[field]} onChange={(event) => updateField(field, event.target.checked)} />
                    {label}
                  </label>
                ))}
              </fieldset>
              <fieldset className="owner-check-grid">
                <legend>Care capabilities</legend>
                {CARE_OPTIONS.map(([field, label]) => (
                  <label className="owner-check" key={field}>
                    <input type="checkbox" checked={listing[field]} onChange={(event) => updateField(field, event.target.checked)} />
                    {label}
                  </label>
                ))}
              </fieldset>
              <label className="owner-field">
                <span>Maximum residents</span>
                <input type="number" min={1} max={100} value={listing.maxResidents ?? ""} onChange={(event) => updateField("maxResidents", event.target.value ? Number(event.target.value) : null)} />
              </label>
            </section>

            <section className="owner-section">
              <h3>Listing details</h3>
              <div className="owner-two-column">
                <label className="owner-field">
                  <span>Private room price per month</span>
                  <input maxLength={80} placeholder="4500-5500 or N/A" value={listing.privateRoomPrice} onChange={(event) => updateField("privateRoomPrice", event.target.value)} />
                </label>
                <label className="owner-field">
                  <span>Shared room price per month</span>
                  <input maxLength={80} placeholder="4500-5500 or N/A" value={listing.sharedRoomPrice} onChange={(event) => updateField("sharedRoomPrice", event.target.value)} />
                </label>
              </div>
              <label className="owner-field">
                <span>Website</span>
                <input type="url" placeholder="https://example.com" value={listing.website} onChange={(event) => updateField("website", event.target.value)} />
              </label>
              <label className="owner-field">
                <span>Notes for case managers</span>
                <textarea maxLength={500} value={listing.notesForCaseManagers} onChange={(event) => updateField("notesForCaseManagers", event.target.value)} />
              </label>
              <label className="owner-field">
                <span>About your home (up to 700 characters)</span>
                <textarea maxLength={700} value={listing.infoWriteup} onChange={(event) => updateField("infoWriteup", event.target.value)} />
              </label>
              <label className="owner-field">
                <span>Google reviews link</span>
                <input type="url" placeholder="https://..." value={listing.reviewsUrl} onChange={(event) => updateField("reviewsUrl", event.target.value)} />
              </label>
              <div className="owner-field">
                <span>Photos ({keepPhotoIds.length + newPhotos.length}/3)</span>
                <div className="owner-photo-grid">
                  {listing.photos.filter((photo) => keepPhotoIds.includes(photo.id)).map((photo) => (
                    <div className="owner-photo" key={photo.id}>
                      <Image src={photo.url} alt={photo.fileName} width={140} height={100} unoptimized />
                      <button type="button" onClick={() => setKeepPhotoIds((ids) => ids.filter((id) => id !== photo.id))}>Remove</button>
                    </div>
                  ))}
                  {newPhotos.map((photo, index) => (
                    <div className="owner-photo" key={`${photo.fileName}-${index}`}>
                      <Image src={`data:${photo.contentType};base64,${photo.base64Data}`} alt={photo.fileName} width={140} height={100} unoptimized />
                      <button type="button" onClick={() => setNewPhotos((photos) => photos.filter((_, i) => i !== index))}>Remove</button>
                    </div>
                  ))}
                </div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={keepPhotoIds.length + newPhotos.length >= 3}
                  onChange={(event) => {
                    void addPhotos(event.target.files);
                    event.target.value = "";
                  }}
                />
                <small>Images are resized before upload. Maximum 3 photos.</small>
              </div>
            </section>

            <button className="button button-primary owner-submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save listing"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
