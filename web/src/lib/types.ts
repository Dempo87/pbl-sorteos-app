export type RaffleStatus = 'draft' | 'closed' | 'drawn' | 'archived';
export type PoolMode = 'sold_only' | 'full_range';
export type ExpiryRule = 'next_substitute' | 'prize_void';
export type StreamMode = 'none' | 'external' | 'livekit';
export type ClaimOutcome = 'pending' | 'claimed' | 'void';
export type ResultStatus =
  | 'provisional_winner' | 'substitute' | 'confirmed_winner' | 'claimed'
  | 'expired' | 'disqualified' | 'no_right';

export interface Organization {
  id: string;
  name: string;
  logo_path: string | null;
}

export interface Raffle {
  sales_enabled?: boolean; ticket_price?: number | null; bizum_phone?: string | null; payment_instructions?: string;
  reservation_hours?: number; max_tickets_per_order?: number; sales_terms?: string; legal_authorization?: string;
  draw_method?: 'app' | 'external'; external_source?: string; external_unsold_rule?: 'void' | 'next_sold';
  prize_gallery?: string[]; prizes_mode?: 'bundle' | 'ranked'; prize_items?: { title: string; value?: number | null }[];
  id: string;
  organization_id: string;
  name: string;
  description: string;
  prize: string;
  prize_image_path: string | null;
  logo_path: string | null;
  draw_date: string | null;
  draw_style?: 'animated' | 'instant';
  ended_reason?: 'no_participants' | 'not_held' | 'moderated' | null;
  status: RaffleStatus;
  number_min: number;
  number_max: number;
  pool_mode: PoolMode;
  max_results: number;
  after_expiry: ExpiryRule;
  winner_claim_period: string | null;
  substitute_claim_period: string | null;
  claim_conditions: string;
  delay_first_seconds: number;
  delay_top_seconds: number;
  delay_rest_seconds: number;
  top_count: number;
  is_published: boolean;
  in_directory?: boolean;
  published_at?: string | null;
  visibility: 'public' | 'private';
  access_token: string;
  stream_mode: StreamMode;
  stream_url: string | null;
  active_snapshot_id: string | null;
  prize_value: number | null;
  claim_outcome: ClaimOutcome;
  created_at: string;
}

export interface DrawInfo {
  status: 'running' | 'paused' | 'completed';
  result_count: number;
  extracted_count: number;
  next_order: number | null;
  next_due_at: string | null;
  next_delay_seconds: number | null;
  started_at: string;
  completed_at: string | null;
  server_now: string;
}

export interface PublicResult {
  order: number;
  number: number;
  status: ResultStatus;
  extracted_at: string;
}

export interface PublicState {
  id: string;
  name: string;
  description: string;
  prize: string;
  prize_image_path: string | null;
  draw_date: string | null;
  organization_name: string;
  logo_path: string | null;
  stream_mode: StreamMode;
  stream_url: string | null;
  pool_mode: PoolMode;
  number_min: number;
  number_max: number;
  max_results: number;
  after_expiry: ExpiryRule;
  status: RaffleStatus;
  state_version: number;
  participant_count: number;
  claim_conditions: string;
  snapshot: { version: number; sha256_hash: string; seed_commitment: string; closed_at: string } | null;
  draw: DrawInfo | null;
  results: PublicResult[];
  prize_value: number | null;
  claim: ClaimSummary | null;
}

export interface ClaimSummary {
  outcome: ClaimOutcome;
  current_order: number | null;
  current_number: number | null;
  deadline: string | null;
  overdue: boolean;
  claimed_number: number | null;
  prizes_mode?: 'bundle' | 'ranked';
  prizes?: { index: number; title: string; holder: { order: number; number: number; status: ResultStatus; deadline: string | null } | null }[];
}

export interface ClaimRow {
  order: number;
  number: number;
  status: ResultStatus;
  extracted_at: string;
  turn_started_at: string | null;
  deadline: string | null;
  resolved_at: string | null;
  notes: string;
}

export interface ClaimsDetail {
  summary: ClaimSummary | null;
  winner_claim_period: string | null;
  substitute_claim_period: string | null;
  after_expiry: ExpiryRule;
  prize: string;
  prize_value: number | null;
  results: ClaimRow[];
}

export interface ClaimAlert {
  raffle_id: string;
  raffle_name: string;
  order: number;
  number: number;
  deadline: string;
  overdue: boolean;
}

export interface PreviewReport {
  valid: number[];
  valid_count: number;
  already_registered: number[];
  duplicates_in_input: number[];
  out_of_range: string[];
  non_numeric: string[];
  invalid_ranges: string[];
  has_errors: boolean;
  range: { min: number; max: number };
  list_open: boolean;
}

export interface ParticipantStats {
  sold: number;
  available: number;
  unsold: number;
  participation_pct: number;
  min_registered: number | null;
  max_registered: number | null;
}

export interface Snapshot {
  id: string;
  version: number;
  participant_count: number;
  sha256_hash: string;
  seed_commitment: string;
  closed_at: string;
  invalidated_at: string | null;
  invalidation_reason: string | null;
}

export interface VerificationData {
  format: string;
  raffle_id: string;
  algorithm: string;
  max_results: number;
  snapshot: { version: number; participants: number[]; participant_count: number;
              sha256_hash: string; seed_commitment: string; closed_at: string };
  seed_hex: string;
  started_at: string;
  completed_at: string;
  results: number[];
  extraction_times: string[];
  invalidated_snapshots: { version: number; participants: number[]; sha256_hash: string;
    seed_commitment: string; revealed_seed: string; closed_at: string; invalidated_at: string; reason: string }[];
}

export const STATUS_LABEL: Record<ResultStatus, string> = {
  provisional_winner: 'Ganador provisional',
  substitute: 'Suplente',
  confirmed_winner: 'Ganador confirmado',
  claimed: 'Premio reclamado',
  expired: 'Plazo vencido',
  disqualified: 'Descalificado',
  no_right: 'Sin derecho al premio',
};

export const RAFFLE_STATUS_LABEL: Record<RaffleStatus, string> = {
  draft: 'Activo',
  closed: 'Lista sellada',
  drawn: 'Sorteado',
  archived: 'Finalizado',
};

/** Estado legible según la fecha y el motivo de cierre (vencido sin participantes, no realizado…). */
export function raffleStatusLabel(r: { status: string; ended_reason?: string | null; draw_date?: string | null }): string {
  if (r.ended_reason === 'no_participants') return 'Sin participantes';
  if (r.ended_reason === 'not_held') return 'Vencido sin realizar';
  if (r.ended_reason === 'moderated') return 'Retirado';
  if ((r.status === 'draft' || r.status === 'closed') && r.draw_date && new Date(r.draw_date).getTime() <= Date.now()) return 'Empezando…';
  return RAFFLE_STATUS_LABEL[r.status as RaffleStatus] ?? r.status;
}
