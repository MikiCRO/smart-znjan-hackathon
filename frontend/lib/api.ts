import type {
  AdminKpis,
  AdminStats,
  CitizenInsights,
  Court,
  Health,
  Issue,
  IssueCreateRequest,
  IssueStatus,
  IrrigationZone,
  LightZone,
  LoyaltyCoach,
  LoyaltyEvent,
  ParkingLot,
  ParkingSessionRequest,
  ParkingSessionResponse,
  Reservation,
  ReservationRequest,
  User,
} from "./types";

const BASE = "/api/v1";
const TIMEOUT_MS = 20_000;

/** Error with a message already fit for display (Croatian, no stack noise). */
export class ApiError extends Error {
  readonly status: number;
  /** True when the backend could not be reached at all. */
  readonly offline: boolean;

  constructor(message: string, status = 0, offline = false) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.offline = offline;
  }
}

const OFFLINE_MESSAGE =
  "Backend nije dostupan. Pokreni ga s `uvicorn app.main:app --port 8081` u mapi backend/.";

function messageForStatus(status: number, detail?: string): string {
  if (detail) return detail;
  switch (status) {
    case 400:
      return "Zahtjev nije ispravan.";
    case 404:
      return "Traženi podatak ne postoji.";
    case 409:
      return "Termin je već zauzet.";
    case 422:
      return "Podaci nisu ispravno popunjeni.";
    case 500:
      return "Greška na poslužitelju. Provjeri backend log.";
    default:
      return `Neočekivana greška (HTTP ${status}).`;
  }
}

async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
      ...init,
      headers: init?.body
        ? { "Content-Type": "application/json", ...(init?.headers ?? {}) }
        : (init?.headers ?? {}),
    });
  } catch (e) {
    const aborted = e instanceof DOMException && e.name === "AbortError";
    throw new ApiError(
      aborted ? "Zahtjev je predugo trajao (timeout)." : OFFLINE_MESSAGE,
      0,
      !aborted,
    );
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    let detail: string | undefined;
    try {
      const body = (await res.json()) as { detail?: unknown };
      if (typeof body?.detail === "string") detail = body.detail;
    } catch {
      /* body was not JSON — fall back to the status message */
    }
    throw new ApiError(messageForStatus(res.status, detail), res.status);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });
const put = (body: unknown): RequestInit => ({ method: "PUT", body: JSON.stringify(body) });

export const api = {
  health: () => jsonFetch<Health>(`${BASE}/health`),

  // users
  listUsers: () => jsonFetch<User[]>(`${BASE}/users`),
  getUser: (id: string) => jsonFetch<User>(`${BASE}/users/${id}`),

  // parking
  listLots: () => jsonFetch<ParkingLot[]>(`${BASE}/parking/lots`),
  startParking: (req: ParkingSessionRequest) =>
    jsonFetch<ParkingSessionResponse>(`${BASE}/parking/sessions`, post(req)),
  freeOne: (lotId: string) =>
    jsonFetch<{ id: string; occupied: number; free: number }>(
      `${BASE}/parking/lots/${lotId}/free-one`,
      { method: "POST" },
    ),

  // courts
  listCourts: () => jsonFetch<Court[]>(`${BASE}/courts`),
  courtReservations: (courtId: string) =>
    jsonFetch<Reservation[]>(`${BASE}/courts/${courtId}/reservations`),
  reserve: (req: ReservationRequest) =>
    jsonFetch<Reservation>(`${BASE}/courts/reservations`, post(req)),
  userReservations: (uid: string) =>
    jsonFetch<Reservation[]>(`${BASE}/courts/reservations/by-user/${uid}`),

  // issues
  listIssues: (status?: IssueStatus) =>
    jsonFetch<Issue[]>(`${BASE}/issues${status ? `?status=${status}` : ""}`),
  userIssues: (uid: string) => jsonFetch<Issue[]>(`${BASE}/issues/by-user/${uid}`),
  createIssue: (req: IssueCreateRequest) => jsonFetch<Issue>(`${BASE}/issues`, post(req)),
  updateIssueStatus: (id: string, status: IssueStatus) =>
    jsonFetch<Issue>(`${BASE}/issues/${id}/status`, put({ status })),
  reclassify: (id: string) => jsonFetch<Issue>(`${BASE}/issues/${id}/reclassify`, { method: "POST" }),
  overrideIssue: (id: string, body: { category: string; severity: string; note?: string }) =>
    jsonFetch<Issue>(`${BASE}/issues/${id}/override`, put({ note: "", ...body })),
  correctionsCount: () => jsonFetch<{ count: number }>(`${BASE}/issues/corrections-count`),

  // loyalty
  loyaltyEvents: (uid: string) => jsonFetch<LoyaltyEvent[]>(`${BASE}/loyalty/events/${uid}`),
  loyaltyCoach: (uid: string) => jsonFetch<LoyaltyCoach>(`${BASE}/loyalty/coach/${uid}`),

  // infra
  listLights: () => jsonFetch<LightZone[]>(`${BASE}/infra/lights`),
  updateLight: (id: string, body: Partial<LightZone>) =>
    jsonFetch<LightZone>(`${BASE}/infra/lights/${id}`, put(body)),
  listIrrigation: () => jsonFetch<IrrigationZone[]>(`${BASE}/infra/irrigation`),
  updateIrrigation: (id: string, body: Partial<IrrigationZone>) =>
    jsonFetch<IrrigationZone>(`${BASE}/infra/irrigation/${id}`, put(body)),

  // admin
  kpis: () => jsonFetch<AdminKpis>(`${BASE}/admin/kpis`),
  stats: (days = 14) => jsonFetch<AdminStats>(`${BASE}/admin/stats?days=${days}`),

  // citizen-facing insights (lighter, with plain-language tips)
  citizenInsights: (days = 14) => jsonFetch<CitizenInsights>(`${BASE}/insights/citizen?days=${days}`),
};

/** Normalises anything thrown by a fetch into a display string. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return String(e);
}
