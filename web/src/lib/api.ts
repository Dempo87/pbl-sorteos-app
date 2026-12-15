import { supabase, MEDIA_BUCKET } from './supabase';
import type {
  ClaimAlert, ClaimsDetail, DrawInfo, Organization, ParticipantStats, PreviewReport, PublicState, Raffle, Snapshot, VerificationData,
} from './types';

/** Mensaje de error legible: quita el prefijo técnico "PBL: ". */
export function errorMessage(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Sin conexión con el servidor. Revisa tu conexión.';
  if (/JWT|not authenticated/i.test(msg)) return 'Tu sesión ha caducado. Vuelve a iniciar sesión.';
  return msg.replace(/^PBL:\s*/, '');
}

/** Sonido de recompensa tras ciertas acciones (distinto del sonido de los avisos). */
const REWARD_SOUND: Record<string, 'buy' | 'chest' | 'prize'> = {
  buy_item: 'buy', open_chest: 'chest', claim_mission: 'prize', claim_weekly: 'prize', claim_season_tier: 'prize',
  claim_welcome_gift: 'chest', exchange_duplicates: 'prize', redeem_promo_code: 'chest', claim_season_event: 'prize',
};
export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  const snd = REWARD_SOUND[fn] ?? (fn === 'daily_checkin' && (data as { new?: boolean } | null)?.new ? 'prize' : undefined);
  if (snd) void import('./ambient').then((m) => m.playReward(snd)).catch(() => {});
  return data as T;
}

// ---- Organizaciones -------------------------------------------------------
export async function myOrganizations(): Promise<Organization[]> {
  const { data, error } = await supabase.from('organizations').select('id,name,logo_path').order('created_at');
  if (error) throw error;
  return data ?? [];
}
export const createOrganization = (name: string) => rpc<string>('create_organization', { p_name: name });
export const updateOrganization = (org: string, name: string, logoPath: string | null) =>
  rpc<void>('update_organization', { p_org: org, p_name: name, p_logo_path: logoPath });

// ---- Sorteos --------------------------------------------------------------
export async function listRaffles(org: string): Promise<Raffle[]> {
  const { data, error } = await supabase.from('raffles').select('*')
    .eq('organization_id', org).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Raffle[];
}
export async function getRaffle(id: string): Promise<Raffle> {
  const { data, error } = await supabase.from('raffles').select('*').eq('id', id).single();
  if (error) throw error;
  return data as Raffle;
}
export const createRaffle = (p: Record<string, unknown>) => rpc<string>('create_raffle', { p });
export const updateRaffle = (id: string, p: Record<string, unknown>) => rpc<void>('update_raffle', { p_raffle_id: id, p });
export const setPublication = (id: string, published: boolean, visibility: 'public' | 'private') =>
  rpc<void>('set_raffle_publication', { p_raffle_id: id, p_published: published, p_visibility: visibility });

// ---- Participantes --------------------------------------------------------
export const previewParticipants = (id: string, tokens: string[]) =>
  rpc<PreviewReport>('preview_participants', { p_raffle_id: id, p_tokens: tokens });
export const addParticipants = (id: string, numbers: number[], source: 'manual' | 'range' | 'import') =>
  rpc<{ added: number }>('add_participants', { p_raffle_id: id, p_numbers: numbers, p_source: source });
export const removeParticipants = (id: string, numbers: number[]) =>
  rpc<{ removed: number }>('remove_participants', { p_raffle_id: id, p_numbers: numbers });
export const participantStats = (id: string) => rpc<ParticipantStats>('get_participant_stats', { p_raffle_id: id });

export async function listParticipantNumbers(id: string): Promise<number[]> {
  const out: number[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('participants').select('number')
      .eq('raffle_id', id).order('number').range(from, from + 999);
    if (error) throw error;
    out.push(...(data ?? []).map((r) => r.number as number));
    if (!data || data.length < 1000) return out;
  }
}

// ---- Lista y extracción ---------------------------------------------------
export const closeList = (id: string) =>
  rpc<{ snapshot_id: string; sha256_hash: string; participant_count: number }>('close_participant_list', { p_raffle_id: id });
export const reopenList = (id: string, reason: string) =>
  rpc<void>('reopen_participant_list', { p_raffle_id: id, p_reason: reason });
export async function activeSnapshot(raffle: Raffle): Promise<Snapshot | null> {
  if (!raffle.active_snapshot_id) return null;
  const { data, error } = await supabase.from('participant_snapshots')
    .select('id,version,participant_count,sha256_hash,seed_commitment,closed_at,invalidated_at,invalidation_reason')
    .eq('id', raffle.active_snapshot_id).single();
  if (error) throw error;
  return data as Snapshot;
}
export const startDraw = (id: string, hash: string) =>
  rpc<DrawInfo & { already_started: boolean }>('start_draw', { p_raffle_id: id, p_confirmed_hash: hash });
export const extractNext = (id: string, order: number) =>
  rpc<DrawInfo & { noop: boolean; number?: number }>('extract_next_number', { p_raffle_id: id, p_expected_order: order });
export const pauseDraw = (id: string) => rpc<DrawInfo>('pause_draw', { p_raffle_id: id });
export const resumeDraw = (id: string) => rpc<DrawInfo>('resume_draw', { p_raffle_id: id });

// ---- Público --------------------------------------------------------------
export const publicState = (id: string, token: string | null) =>
  rpc<PublicState>('get_public_state', { p_raffle_id: id, p_token: token });
export const drawVerification = (id: string, token: string | null) =>
  rpc<VerificationData>('get_draw_verification', { p_raffle_id: id, p_token: token });

export const deleteRaffle = (id: string) => rpc<void>('delete_raffle', { p_raffle_id: id });
export const archiveRaffle = (id: string, archived: boolean) =>
  rpc<void>('archive_raffle', { p_raffle_id: id, p_archived: archived });

// ---- Reclamaciones --------------------------------------------------------
export type ClaimActionKind = 'confirm' | 'claim' | 'expire' | 'disqualify' | 'note';
export const getClaims = (id: string) => rpc<ClaimsDetail>('get_claims', { p_raffle_id: id });
export const claimAction = (id: string, order: number, action: ClaimActionKind, note: string | null = null) =>
  rpc<{ ok: boolean; next_order?: number; void?: boolean }>('claim_action', { p_raffle_id: id, p_order: order, p_action: action, p_note: note });
export const claimAlerts = () => rpc<ClaimAlert[]>('get_claim_alerts');
export const setPrizeValue = (id: string, value: number | null) => rpc<void>('set_prize_value', { p_raffle_id: id, p_value: value });

// ---- Público y estadísticas -------------------------------------------------
export const registerViewer = (id: string, token: string | null, viewer: string) =>
  rpc<void>('register_viewer', { p_raffle_id: id, p_token: token, p_viewer: viewer });
export const viewerStats = (id: string) =>
  rpc<{ active_now: number; total: number; peak: number }>('get_viewer_stats', { p_raffle_id: id });

// ---- Estadísticas de la plataforma (solo administradores) ----------------
export interface PlatformRaffle {
  id: string; name: string; prize: string; status: string; pool_mode: string; number_min: number; number_max: number;
  max_results: number; is_published: boolean; visibility: string; stream_mode: string; created_at: string;
  draw_date: string | null; deleted_at: string | null; peak_viewers: number; org_name: string; participants: number;
  viewers: number; draw_status: string | null; started_at: string | null; completed_at: string | null;
  extracted: number; winner: number | null; reopenings: number;
  prize_value: number | null; claim_outcome: string; claimed_order: number | null; days_to_claim: number | null;
}
export interface PlatformStats {
  generated_at: string;
  totals: Record<string, number> & {
    users: number; users_confirmed: number; users_active_30d: number; organizations: number; raffles: number;
    raffles_deleted: number; raffles_draft: number; raffles_closed: number; raffles_published: number;
    raffles_with_stream: number; raffles_full_range: number; draws_completed: number; draws_running: number;
    prizes_awarded: number; numbers_extracted: number; participants_total: number; participants_avg_completed: number;
    participants_max: number; viewers_total: number; viewer_devices: number; viewers_active_now: number;
    viewers_avg_per_raffle: number; peak_max: number; reopenings: number; avg_draw_seconds: number;
    prize_value_total: number; prize_value_max: number | null; prize_value_avg: number | null; prize_value_claimed: number;
    prize_value_void: number; prize_value_pending: number; prize_value_upcoming: number; raffles_with_value: number;
    claims_claimed: number; claims_void: number; claims_pending: number; claims_by_substitute: number;
    claim_rate_pct: number | null; avg_days_to_claim: number | null; results_expired: number; results_disqualified: number;
    sold_pct_avg: number | null; range_numbers_total: number; raffles_private: number; raffles_single_result: number;
    raffles_prize_void_rule: number; raffles_scheduled: number; avg_days_create_to_draw: number | null;
    avg_raffles_per_org: number | null; orgs_active_30d: number; orgs_with_logo: number;
  };
  raffles: PlatformRaffle[];
  monthly: { month: string; raffles: number; draws: number; participants: number; prize_value: number; viewers: number; users: number }[];
  organizations: { name: string; created_at: string; members: number; raffles: number; draws: number; participants: number; viewers: number; prize_value: number }[];
  users: { email: string; created_at: string; last_sign_in_at: string | null; confirmed: boolean; organizations: string | null; is_platform_admin: boolean }[];
  hours: { hour: number; draws: number }[];
  weekdays: { dow: number; draws: number }[];
  result_statuses: Record<string, number>;
}
export const platformStats = () => rpc<PlatformStats>('get_platform_stats');
export const isPlatformAdmin = () => rpc<boolean>('is_admin');

// ---- Imágenes -------------------------------------------------------------
export async function uploadImage(orgId: string, file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Formato no admitido: usa PNG, JPG o WebP.');
  if (file.size > 5 * 1024 * 1024) throw new Error('La imagen supera 5 MB.');
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
  const path = `${orgId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

// ---- Revisión 07/12: sorteo programado y moderación ----
export type DrawStyle = 'animated' | 'instant';
export const setDrawSchedule = (kind: 'raffle' | 'list' | 'competition', id: string, at: string | null, style: DrawStyle | null) =>
  rpc<void>('set_draw_schedule', { p_kind: kind, p_id: id, p_at: at, p_style: style });
export const adminModerate = (kind: 'raffle' | 'competition' | 'list' | 'post', id: string, action: 'warn' | 'hide' | 'restore' | 'delete', reason: string) =>
  rpc<void>('admin_moderate_content', { p_kind: kind, p_id: id, p_action: action, p_reason: reason });
