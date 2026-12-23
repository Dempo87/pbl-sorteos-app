// Módulos nuevos: venta, sorteos de listas, competiciones, cuenta, avisos, organización y planes.
import { rpc } from './api';

// ---- Venta de papeletas ----------------------------------------------------
export interface SalesBoard {
  open: boolean; price: number | null; bizum_phone: string | null; payment_instructions: string;
  reservation_hours: number; max_per_order: number; number_min: number; number_max: number;
  payment_methods?: { paypal?: string; iban?: string; holder?: string; card_url?: string } | null;
  sales_terms: string; legal_authorization: string; draw_method: 'app' | 'external'; external_source: string;
  sold: number[]; reserved: number[];
}
export interface Reservation { code: string; numbers: number[]; amount: number | null; bizum_phone: string | null; concept: string; expires_at: string }
export interface TicketInfo {
  code: string; numbers: number[]; status: 'reserved' | 'paid' | 'cancelled' | 'expired'; buyer_name: string;
  amount: number | null; created_at: string; expires_at: string | null; paid_at: string | null;
  raffle: { name: string; prize: string; prize_value: number | null; draw_date: string | null; status: string; price: number | null;
    bizum_phone: string | null; legal_authorization: string; sales_terms: string; number_min: number; number_max: number;
    payment_methods?: { paypal?: string; iban?: string; holder?: string; card_url?: string } | null; payment_instructions?: string;
    claim_conditions: string; winner_claim_period: string | null; draw_method: string; external_source: string; organization_name: string };
  results: { number: number; order: number; status: string }[];
  draw_done: boolean;
}
export interface Order {
  id: string; code: string; numbers: number[]; buyer_name: string; buyer_contact: string; amount: number | null;
  status: 'reserved' | 'paid' | 'cancelled' | 'expired'; channel: 'online' | 'organizer'; created_at: string;
  expires_at: string | null; paid_at: string | null; note: string;
}
export interface OrdersData {
  orders: Order[];
  summary: { reserved_orders: number; reserved_numbers: number; paid_orders: number; paid_numbers: number; collected: number;
    pending_amount: number; expired_orders: number; cancelled_orders: number; buyers: number };
}
export interface SalesPublicInfo {
  sales_open: boolean; price: number | null; draw_method: 'app' | 'external'; external_source: string;
  legal_authorization: string; sales_terms: string;
  external: null | { official_number: string; digits: number; matched_number: number; winning_number: number | null; reference_url: string | null; entered_at: string };
}
export const salesBoard = (id: string, token: string | null) => rpc<SalesBoard>('get_sales_board', { p_raffle_id: id, p_token: token });
export const reserveTickets = (id: string, token: string | null, numbers: number[], name: string, contact: string) =>
  rpc<Reservation>('reserve_tickets', { p_raffle_id: id, p_token: token, p_numbers: numbers, p_name: name, p_contact: contact });
export const getTicket = (id: string, code: string) => rpc<TicketInfo>('get_ticket', { p_raffle_id: id, p_code: code });
export const salesPublicInfo = (id: string, token: string | null) => rpc<SalesPublicInfo>('get_sales_public_info', { p_raffle_id: id, p_token: token });
export const updateSalesSettings = (id: string, p: Record<string, unknown>) => rpc<void>('update_sales_settings', { p_raffle_id: id, p });
export const listOrders = (id: string) => rpc<OrdersData>('list_ticket_orders', { p_raffle_id: id });
export const confirmOrder = (orderId: string) => rpc<void>('confirm_ticket_order', { p_order_id: orderId });
export const cancelOrder = (orderId: string, note = '') => rpc<void>('cancel_ticket_order', { p_order_id: orderId, p_note: note });
export const sellTickets = (id: string, numbers: number[], name: string, contact: string) =>
  rpc<{ code: string; id: string }>('sell_tickets', { p_raffle_id: id, p_numbers: numbers, p_name: name, p_contact: contact });
export const recordExternalResult = (id: string, official: string, url: string | null) =>
  rpc<{ matched_number: number; winning_number: number | null; void: boolean }>('record_external_result', { p_raffle_id: id, p_official_number: official, p_reference_url: url });

// ---- Sorteos de listas -----------------------------------------------------
export type ListKind = 'letters' | 'words' | 'names' | 'order' | 'teams' | 'secret_santa';
export const LIST_KIND_LABEL: Record<ListKind, string> = {
  letters: 'Letras', words: 'Palabras', names: 'Nombres (ganadores)', order: 'Orden de turnos',
  teams: 'Equipos / grupos', secret_santa: 'Amigo invisible',
};
export interface ListItem { name: string; group?: string; pot?: number }
export interface ListDraw {
  id: string; name: string; description: string; kind: ListKind; team_count: number; pick_count: number | null;
  items: ListItem[]; team_names: string[]; status: 'draft' | 'committed' | 'revealed'; items_hash: string | null;
  seed_commitment: string | null; seed_hex: string | null; committed_at: string | null; revealed_at: string | null;
  scheduled_at: string | null; draw_style?: 'animated' | 'instant'; is_public: boolean; access_token: string | null; competition_id: string | null;
  organization_name: string; canonical: string | null; hidden: boolean; santa_revealed_at?: string | null; is_admin?: boolean;
  result: null | { order?: string[]; teams?: { team: number; name: string; members: string[] }[];
    pairs?: { giver: string; receiver: string }[]; attempt?: number; restrictions_met?: boolean };
}
export const saveListDraw = (p: Record<string, unknown>) => rpc<string>('save_list_draw', { p });
export const commitListDraw = (id: string) => rpc<{ items_hash: string; seed_commitment: string }>('commit_list_draw', { p_id: id });
export const reopenListDraw = (id: string) => rpc<void>('reopen_list_draw', { p_id: id });
export const revealListDraw = (id: string) => rpc<ListDraw['result']>('reveal_list_draw', { p_id: id });
export const deleteListDraw = (id: string) => rpc<void>('delete_list_draw', { p_id: id });
export const getListDraw = (id: string, token: string | null) => rpc<ListDraw>('get_list_draw', { p_id: id, p_token: token });
export const myListDraws = () => rpc<{ id: string; name: string; kind: ListKind; status: string; count: number; created_at: string; competition_id: string | null }[]>('list_my_list_draws');
export const alphabet = (enye: boolean) => rpc<string[]>('alphabet_items', { p_with_enye: enye });
export const secretSantaLookup = (id: string, token: string | null, name: string) =>
  rpc<string | null>('secret_santa_lookup', { p_id: id, p_token: token, p_name: name });

// ---- Competiciones ---------------------------------------------------------
export type CompFormat = 'league' | 'knockout' | 'groups_knockout';
export const FORMAT_LABEL: Record<CompFormat, string> = { league: 'Liga', knockout: 'Eliminatoria', groups_knockout: 'Grupos + eliminatoria' };
export interface Competition {
  draw_at?: string | null; draw_style?: 'animated' | 'instant';
  id: string; organization_id: string; name: string; description: string; sport: string; format: CompFormat;
  double_round: boolean; points_win: number; points_draw: number; points_loss: number; group_count: number;
  qualifiers_per_group: number; third_place: boolean; allow_draws: boolean; start_date: string | null;
  days_between_rounds: number; default_time: string; max_teams: number | null; registration_open: boolean;
  mvp_voting: boolean; status: 'setup' | 'drawn' | 'running' | 'finished'; list_draw_id: string | null;
  is_public: boolean; in_directory?: boolean; access_token: string | null; organization_name: string;
  knockout_legs: 1 | 2; final_single: boolean; tiebreak: 'goal_difference' | 'head_to_head';
  calendar_only?: boolean; allow_byes?: boolean; min_players?: number | null; entry_fee?: number | null;
  payment_methods?: Record<string, string>; videos?: { title: string; url: string }[]; board_mode?: string;
}
export interface Team { id: string; name: string; seed: number | null; group: string | null; status: string; contact?: string | null; captain_code?: string | null; players: string[] }
export interface MatchEvent { side: 'home' | 'away'; player: string; kind: 'goal' | 'own_goal' | 'assist' | 'yellow' | 'red' | 'mvp'; minute: number | null }
export interface Match {
  id: string; stage: 'league' | 'group' | 'knockout' | 'third_place'; group: string | null; round: number; round_name: string; slot: number;
  home_id: string | null; away_id: string | null; home: string | null; away: string | null; home_source: string | null; away_source: string | null;
  scheduled_at: string | null; venue: string; home_score: number | null; away_score: number | null; home_pens: number | null; away_pens: number | null;
  status: 'scheduled' | 'played' | 'bye' | 'postponed'; report: string; confirmed_home: boolean; confirmed_away: boolean;
  next_match_id: string | null; events: MatchEvent[]; mvp: { player: string; votes: number } | null;
}
export interface Standing { team_id: string; team: string; played: number; won: number; drawn: number; lost: number; gf: number; ga: number; gd: number; points: number; form: string }
export interface CompStats {
  played: number; pending: number; goals: number; avg_goals: number | null; home_wins: number; away_wins: number; draws: number;
  clean_sheets: number; own_goals: number; yellow_cards: number; red_cards: number; mvp_votes: number;
  biggest_win: { home: string; away: string; score: string; round: string } | null;
  most_goals_match: { home: string; away: string; score: string; round: string } | null;
  scorers: { player: string; team: string; goals: number }[]; assists: { player: string; team: string; assists: number }[];
  cards: { player: string; team: string; yellow: number; red: number }[]; fair_play: { team: string; points: number }[];
  mvps: { player: string; awards: number }[]; team_goals: { team: string; gf: number; ga: number }[];
}
export interface CompetitionData {
  competition: Competition; is_admin: boolean; is_scorer?: boolean; is_member?: boolean; my_players?: { team_id: string; name: string }[];
  teams: Team[]; matches: Match[];
  standings: Record<string, Standing[]> | null; stats: CompStats;
  draw: null | { id: string; status: string; items_hash: string | null; seed_commitment: string | null };
}
export const saveCompetition = (p: Record<string, unknown>) => rpc<string>('save_competition', { p });
export const setCompetitionRules = (id: string, p: Record<string, unknown>) => rpc<void>('set_competition_rules', { p_id: id, p });
export const deleteCompetition = (id: string) => rpc<void>('delete_competition', { p_id: id });
export const setCompetitionTeams = (id: string, teams: unknown[]) => rpc<void>('set_competition_teams', { p_id: id, p: teams });
export const setTeamStatus = (teamId: string, status: string) => rpc<void>('set_team_status', { p_team_id: teamId, p_status: status });
export const prepareCompetitionDraw = (id: string) => rpc<{ items_hash: string; seed_commitment: string; list_draw_id: string }>('prepare_competition_draw', { p_id: id });
export const runCompetitionDraw = (id: string) => rpc<unknown>('run_competition_draw', { p_id: id });
export const setMatchResult = (matchId: string, p: Record<string, unknown>) => rpc<void>('set_match_result', { p_match_id: matchId, p });
export const myCompetitions = () => rpc<{ id: string; name: string; format: CompFormat; status: string; sport: string; teams: number; played: number; total: number }[]>('list_my_competitions');
export const getCompetition = (id: string, token: string | null) => rpc<CompetitionData>('get_competition', { p_id: id, p_token: token });
export const registerTeam = (id: string, token: string | null, name: string, contact: string, players: string[]) =>
  rpc<{ status: string; position: number | null; captain_code: string; entry_fee: number | null; payment_methods: Record<string, string> }>('register_team', { p_id: id, p_token: token, p_name: name, p_contact: contact, p_players: players });
export const confirmMatchResult = (matchId: string, code: string) => rpc<string>('confirm_match_result', { p_match_id: matchId, p_code: code });
export const voteMvp = (matchId: string, voter: string, player: string) => rpc<void>('vote_mvp', { p_match_id: matchId, p_voter: voter, p_player: player });

// ---- Cuenta y avisos -------------------------------------------------------
export interface Account {
  profile: { display_name: string; phone: string; avatar_path: string | null; notify_email: boolean; marketing_opt_in?: boolean;
    first_name?: string; last_name?: string; city?: string; province?: string; adult_confirmed_at?: string | null };
  email: string; is_organizer: boolean; unread: number;
  tickets: { raffle_id: string; raffle: string; code: string; numbers: number[]; status: string; amount: number | null; raffle_status: string; draw_date: string | null; won: { number: number; order: number; status: string }[] | null }[];
  follows: { type: string; id: string; name: string | null }[];
}
export interface Notification { id: number; kind: string; title: string; body: string; url: string | null; created_at: string; read_at: string | null; archived_at?: string | null }
export const myAccount = () => rpc<Account>('get_my_account');
export const updateMyProfile = (p: Record<string, unknown>) => rpc<void>('update_my_profile', { p });
export const setFollow = (type: string, id: string, follow: boolean) => rpc<void>('set_follow', { p_type: type, p_id: id, p_follow: follow });
export const claimTicketToAccount = (raffleId: string, code: string) => rpc<void>('claim_ticket_to_account', { p_raffle_id: raffleId, p_code: code });
export const myNotifications = () => rpc<Notification[]>('get_my_notifications', { p_limit: 50 });
export const markNotificationsRead = (ids: number[] | null = null) => rpc<void>('mark_notifications_read', { p_ids: ids });
export const deleteMyAccount = () => rpc<'deleted' | 'requested' | 'anonymized'>('delete_my_account');

// ---- Organización, página pública y planes --------------------------------
export interface PlanLimits {
  plan: 'free' | 'pro'; max_numbers: number; active_raffles: number | null; paid_tickets: number | null; league_teams: number;
  knockout_teams: number; groups: boolean; list_items: number; admins: number; branding: boolean; colors: boolean; pdf: boolean;
}
export interface OrgFull {
  id: string; name: string; slug: string | null; description: string; logo_path: string | null; color_primary: string | null;
  color_accent: string | null; public_page: boolean; contact: string; city: string; province: string; plan: 'free' | 'pro'; role: string; limits: PlanLimits;
  members: { user_id: string; role: string; club_role?: ClubRole; email: string | null; name: string | null }[];
  plus?: boolean; pro_until?: string | null; club_role?: ClubRole; rules?: string; club?: boolean; perms?: ClubPerm[]; role_perms?: Partial<Record<ClubRole, ClubPerm[]>>;
  org_type?: 'club' | 'entrenador'; specialties?: string[]; radius_km?: number;
}
export interface OrgPage {
  id: string; name: string; description: string; logo_path: string | null; color_primary: string | null; color_accent: string | null;
  contact: string; plan: string; followers: number;
  org_type?: 'club' | 'entrenador'; specialties?: string[]; credentials?: string; city?: string; province?: string; radius_km?: number;
  i_follow?: boolean; i_member?: boolean; team?: { user: Author | null; role: ClubRole }[];
  raffles: { id: string; name: string; prize: string; status: string; draw_date: string | null; prize_image_path: string | null; sales_open: boolean; winner: number | null }[];
  competitions: { id: string; name: string; format: CompFormat; status: string; sport: string; registration_open: boolean }[];
  list_draws: { id: string; name: string; kind: ListKind; status: string }[];
}
export interface RaffleExtras {
  prize_gallery: string[]; prize_items: { title: string; value?: number | null }[]; prizes_mode?: 'bundle' | 'ranked';
  organization: { id: string; slug: string | null; color_primary: string | null; color_accent: string | null; plan: 'free' | 'pro';
    name?: string; city?: string; province?: string; contact?: string | null };
  following: boolean; followers: number;
  info?: RaffleInfo;
}
export interface RaffleInfo {
  description: string; prize: string; prize_value: number | null; draw_date: string | null; number_min: number; number_max: number; max_results: number;
  ticket_price: number | null; sales_enabled: boolean; reservation_hours: number | null; max_tickets_per_order: number | null; payment_instructions: string | null;
  sales_terms: string | null; claim_conditions: string; winner_claim_days: number | null; substitute_claim_days: number | null; after_expiry: string;
  draw_method: string | null; external_source: string | null; external_unsold_rule: string | null; legal_authorization: string | null;
  jurisdiction: string | null; sponsor: unknown; stream_mode: string | null; published_at: string | null; delivery_commitment_at: string | null;
}
export const myOrganizationsFull = () => rpc<OrgFull[]>('get_my_organizations');
export const updateOrganizationProfile = (org: string, p: Record<string, unknown>) => rpc<void>('update_organization_profile', { p_org: org, p });
export const orgPage = (slug: string) => rpc<OrgPage>('get_org_page', { p_slug: slug });
export const createInvite = (org: string, role: ClubRole = 'admin') => rpc<string>('create_org_invite', { p_org: org, p_role: role });
export const acceptInvite = (code: string) => rpc<string>('accept_org_invite', { p_code: code });
export const removeMember = (org: string, user: string) => rpc<void>('remove_org_member', { p_org: org, p_user: user });
export const raffleExtras = (id: string, token: string | null) => rpc<RaffleExtras>('get_raffle_extras', { p_raffle_id: id, p_token: token });
export const setPrizeDetails = (id: string, gallery: string[], items: { title: string; value?: number | null }[]) =>
  rpc<void>('set_prize_details', { p_raffle_id: id, p_gallery: gallery, p_items: items });
export const setPrizesMode = (id: string, mode: 'bundle' | 'ranked') => rpc<void>('set_prizes_mode', { p_raffle_id: id, p_mode: mode });
export const ticketPrizes = (id: string, code: string) =>
  rpc<{ number: number; order: number; status: string; prize_index: number | null; prize: string | null }[] | null>('get_ticket_prizes', { p_raffle_id: id, p_code: code });
export const organizationStats = (org: string) => rpc<Record<string, unknown>>('get_organization_stats', { p_org: org });
export const platformStatsExtra = () => rpc<Record<string, unknown>>('get_platform_stats_extra');
export const setOrganizationPlan = (org: string, plan: 'free' | 'pro') => rpc<void>('set_organization_plan', { p_org: org, p_plan: plan });

// ---- Utilidades ------------------------------------------------------------
export const euros = (n: number | null | undefined) =>
  n == null ? '—' : Number(n).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
export const fmtDate = (s: string | null | undefined, withTime = true) =>
  !s ? '—' : new Date(s).toLocaleString('es-ES', withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' });
export function viewerId(): string {
  let v = localStorage.getItem('pbl.viewer');
  if (!v) { v = crypto.randomUUID(); localStorage.setItem('pbl.viewer', v); }
  return v;
}
/** Parsea «1, 4-7 10» → [1,4,5,6,7,10] */
export function parseNumbers(text: string, max = 5000): number[] {
  const out = new Set<number>();
  for (const tok of text.split(/[\s,;]+/).filter(Boolean)) {
    const m = tok.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) continue;
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let n = Math.min(a, b); n <= Math.max(a, b) && out.size < max; n++) out.add(n);
  }
  return [...out].sort((x, y) => x - y);
}

// ---- Panel de usuarios (solo administradores de la plataforma) -------------
export interface AdminUserOrg { id: string; name: string; role: string; plan: 'free' | 'pro' }
export interface AdminUser {
  id: string; email: string; name: string; created_at: string; last_sign_in_at: string | null; confirmed: boolean;
  provider: string; is_platform_admin: boolean; deletion_requested: boolean; push_devices: number; follows: number;
  tickets_bought: number; orgs: AdminUserOrg[]; phone?: string; marketing_opt_in?: boolean;
}
export interface AdminOrg {
  id: string; name: string; slug: string | null; plan: 'free' | 'pro'; pro_since: string | null; created_at: string;
  members: number; owner: string | null; raffles: number; competitions: number; last_activity: string | null;
}
export const adminListUsers = () => rpc<{ users: AdminUser[]; organizations: AdminOrg[] }>('admin_list_users');

// ---- Panel de estadísticas del organizador ---------------------------------
export interface DashRaffle {
  id: string; name: string; prize: string; status: string; created_at: string; draw_date: string | null; prize_value: number | null;
  claim_outcome: 'pending' | 'claimed' | 'void'; sales_enabled: boolean; ticket_price: number | null; peak_viewers: number;
  participants: number; capacity: number; viewers: number; tickets_sold: number; collected: number; pending_orders: number;
  pending_amount: number; winner: number | null; completed_at: string | null;
}
export interface DashCompetition {
  id: string; name: string; sport: string; format: string; status: string; created_at: string; teams: number; waitlist: number;
  players: number; matches: number; played: number; goals: number; mvp_votes: number;
}
export interface OrgDashboard {
  raffles: number; raffles_drawn: number; prizes_value: number; prizes_claimed: number; prizes_void: number; participants: number;
  viewers: number; peak_viewers: number; tickets_sold_app: number; collected: number; reservations_expired: number; conversion: number | null;
  buyers: number; repeat_buyers: number; top_buyers: { name: string; tickets: number; raffles: number }[];
  list_draws: number; competitions: number; matches_played: number; goals: number; teams: number; followers: number;
  most_frequent_winning_numbers: { number: number; times: number }[];
  raffle_rows: DashRaffle[]; competition_rows: DashCompetition[];
  monthly: { month: string; raffles: number; draws: number; viewers: number; tickets: number; collected: number; matches: number }[];
  viewer_hours: { hour: number; n: number }[]; sales_weekdays: { dow: number; n: number }[];
  pending: { orders_to_confirm: number; prizes_pending: number; raffles_draft: number; matches_pending: number; teams_waitlist: number };
  lists: { total: number; revealed: number }; generated_at: string;
}
export const organizationDashboard = (org: string) => rpc<OrgDashboard>('get_organization_dashboard', { p_org: org });

// ---- Buscador público -------------------------------------------------------
export interface DirOrg { name: string; slug: string | null; logo_path: string | null; city: string; province: string; contact: string }
export interface DirRaffle {
  id: string; name: string; prize: string; prize_image_path: string | null; prize_value: number | null; draw_date: string | null;
  status: string; draw_method: 'app' | 'external'; published_at?: string; featured?: boolean; sales_open: boolean; ticket_price: number | null; capacity: number;
  available: number | null; winner: number | null; org: DirOrg; ended_reason?: string | null; commitment?: boolean;
}
export interface DirCompetition {
  id: string; name: string; sport: string; format: string; status: string; registration_open: boolean; description: string;
  teams: number; max_teams: number | null; org: DirOrg; created_at?: string; start_date?: string | null; draw_at?: string | null;
  phase?: 'registration' | 'upcoming' | 'playing' | 'finished' | 'setup';
}
export interface DirSummary { raffles: number; on_sale: number; competitions: number; provinces: string[] }
export interface DirQuery { q?: string; province?: string; onlySales?: boolean; includePast?: boolean; onlyPast?: boolean; onlyLive?: boolean; offset?: number }
const dirArgs = (kind: string, f: DirQuery) => ({ p_q: f.q ?? '', p_province: f.province ?? '', p_kind: kind,
  p_only_sales: !!f.onlySales, p_include_past: !!f.includePast, p_only_past: !!f.onlyPast, p_only_live: !!f.onlyLive, p_limit: 30, p_offset: f.offset ?? 0 });
export const searchRaffles = (f: DirQuery) => rpc<DirRaffle[]>('search_directory', dirArgs('raffles', f));
export const searchCompetitions = (f: DirQuery) => rpc<DirCompetition[]>('search_directory', dirArgs('competitions', f));
export const directorySummary = () => rpc<DirSummary>('get_directory_summary');
export const setRaffleDirectory = (id: string, on: boolean) => rpc<void>('set_raffle_directory', { p_raffle_id: id, p_on: on });
export const setCompetitionDirectory = (id: string, on: boolean) => rpc<void>('set_competition_directory', { p_competition_id: id, p_on: on });

/** Enlace para contactar con el organizador a partir de su texto de contacto. */
export function contactLinks(contact: string, about: string): { whatsapp?: string; phone?: string; email?: string } {
  const out: { whatsapp?: string; phone?: string; email?: string } = {};
  const email = contact.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  if (email) out.email = `mailto:${email[0]}?subject=${encodeURIComponent(about)}`;
  const tel = contact.match(/(\+?\d[\d\s.-]{7,}\d)/);
  if (tel) {
    let d = tel[1].replace(/\D/g, '');
    if (d.length === 9) d = '34' + d;
    out.whatsapp = `https://wa.me/${d}?text=${encodeURIComponent(`Hola, he visto «${about}» en PBL Sorteos y me gustaría participar.`)}`;
    out.phone = `tel:+${d}`;
  }
  return out;
}

// ---- Notificaciones: historial ------------------------------------------------
export type NotifFilter = 'inbox' | 'unread' | 'archived' | 'all';
export type NotifAction = 'read' | 'unread' | 'archive' | 'unarchive' | 'delete' | 'delete_archived' | 'read_all';
export const notificationsPage = (filter: NotifFilter, offset = 0) =>
  rpc<{ items: Notification[]; counts: Record<NotifFilter, number> }>('get_notifications_page', { p_filter: filter, p_limit: 50, p_offset: offset });
export const updateNotifications = (ids: number[] | null, action: NotifAction) =>
  rpc<void>('update_my_notifications', { p_ids: ids, p_action: action });

// ---- Favoritos y «Mis sorteos» ----------------------------------------------
export type MarkType = 'raffle' | 'competition' | 'organization' | 'list_draw' | 'post' | 'group' | 'user';
export const setFavorite = (type: MarkType, id: string, on: boolean) => rpc<void>('set_favorite', { p_type: type, p_id: id, p_on: on });
export const myMarks = (type: MarkType, id: string) => rpc<{ favorite: boolean; follow: boolean }>('get_my_marks', { p_type: type, p_id: id });
export interface ItemCard { name: string; status?: string; date?: string | null; published_at?: string | null; org?: string; image?: string | null;
  prize?: string; sport?: string; slug?: string | null; city?: string; province?: string; deleted?: boolean }
export interface MarkedItem { type: MarkType; id: string; created_at: string; item: ItemCard | null }
export interface MyActivity {
  organizing: { id: string; name: string; status: string; draw_date: string | null; created_at: string; published_at: string | null;
    is_published: boolean; org: string; prize: string; prize_image_path: string | null; participants: number; capacity: number; pending_orders: number }[];
  competitions: { id: string; name: string; status: string; sport: string; org: string; created_at: string; start_date: string | null }[];
  participating: { raffle_id: string; raffle: string; code: string; numbers: number[]; status: string; amount: number; raffle_status: string;
    draw_date: string | null; org: string; prize: string; prize_image_path: string | null; won: number[] | null }[];
  favorites: MarkedItem[]; follows: MarkedItem[];
}
export const myActivity = () => rpc<MyActivity>('get_my_activity');
export const markLink = (type: MarkType, id: string, slug?: string | null) =>
  type === 'raffle' ? `/s/${id}` : type === 'competition' ? `/c/${id}` : type === 'list_draw' ? `/l/${id}` : slug ? `/o/${slug}` : '/buscar';

/** Foto de perfil: se reduce a 512 px y se sube a la carpeta del usuario. */
export async function uploadAvatar(userId: string, file: File, max = 512, prefix = 'avatar'): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Elige una imagen.');
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('No se pudo procesar la imagen'))), 'image/jpeg', 0.85));
  const path = `${userId}/${prefix}-${Date.now()}.jpg`;
  const { supabase, MEDIA_BUCKET } = await import('./supabase');
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}

// ---- Destacados (tablón de anuncios) ----------------------------------------
export interface FeaturedSettings { bizum_phone: string; prices: Record<string, number>; coins_per_day: number; payment_url?: string; iban?: string; holder?: string; android_sales?: boolean }
export interface FeatureRequest { id: string; raffle_id: string; days: number; amount: number; code: string; method: 'bizum' | 'coins';
  status: 'pending' | 'approved' | 'rejected'; created_at: string; decided_at: string | null; raffle?: string; org?: string; email?: string; featured_until?: string | null }
export const featuredBoard = (limit = 10) => rpc<DirRaffle[]>('get_featured_board', { p_limit: limit });
export const featureInfo = (raffleId: string) =>
  rpc<{ settings: FeaturedSettings; featured_until: string | null; coins: number; requests: FeatureRequest[] }>('get_feature_info', { p_raffle_id: raffleId });
export const requestFeatured = (raffleId: string, days: number) =>
  rpc<{ code: string; amount: number; bizum_phone: string; days: number }>('request_featured', { p_raffle_id: raffleId, p_days: days });
export const redeemCoinsFeatured = (raffleId: string, days: number) => rpc<void>('redeem_coins_featured', { p_raffle_id: raffleId, p_days: days });
export const adminFeatureRequests = () => rpc<{ settings: FeaturedSettings; requests: FeatureRequest[] }>('admin_list_feature_requests');
export const adminDecideFeature = (id: string, approve: boolean) => rpc<void>('admin_decide_feature', { p_id: id, p_approve: approve });
export const adminSetSetting = (key: string, value: unknown) => rpc<void>('admin_set_setting', { p_key: key, p_value: value });

// ---- Gamificación -----------------------------------------------------------
export interface Achievement { code: string; icon: string; name: string; desc: string; unlocked_at: string | null; metric?: string; threshold?: number; coins?: number; tier?: number }
export interface Gamification {
  points: number; coins: number; level: number; level_name: string; level_from: number; level_to: number; streak: number;
  checked_in_today: boolean; show_in_rankings: boolean; achievements: Achievement[]; metrics?: Record<string, number>;
  history: { kind: string; points: number; coins: number; note: string; at: string }[];
}
export interface RankRow { rank: number; user_id: string; name: string; avatar_path: string | null; city: string; province: string; score: number; me: boolean; level: number }
export const dailyCheckin = () => rpc<{ new: boolean; streak: number; coins: number; balance: number; day?: number; exp?: number; bonus?: number; saved?: boolean } | null>('daily_checkin');
export const myGamification = () => rpc<Gamification>('get_my_gamification');
export const setShowInRankings = (on: boolean) => rpc<void>('set_show_in_rankings', { p_on: on });
export const rankings = (metric: string, period: string, scope: string, place: string) =>
  rpc<RankRow[]>('get_rankings', { p_metric: metric, p_period: period, p_scope: scope, p_place: place });

// ---- Confianza: marco legal, patrocinio, entrega de premios, denuncias --------
/** El servidor guarda una lista (antes, un solo patrocinador): se normaliza siempre a lista. */
export const sponsorsOf = (s: unknown): Sponsor[] => Array.isArray(s) ? s.filter((x) => x && x.name) : (s && typeof s === 'object' && (s as Sponsor).name ? [s as Sponsor] : []);
export interface Sponsor { name: string; url?: string; message?: string; logo_path?: string | null }
export interface Reputation { raffles_drawn: number; prizes_delivered: number; confirmed_received: number; not_received: number; competitions: number; since: string; verified: boolean }
export interface RaffleTrust { jurisdiction: string; jurisdiction_code: string; legal_authorization: string | null; sales_enabled: boolean;
  commitment_at: string | null; sponsor: Sponsor[] | Sponsor | null; org_province: string; org_city: string; reputation: Reputation }
export const setRaffleLegal = (id: string, p: Record<string, unknown>) => rpc<void>('set_raffle_legal', { p_raffle_id: id, p });
export const raffleTrust = (id: string, token?: string | null) => rpc<RaffleTrust>('get_raffle_trust', { p_raffle_id: id, p_token: token ?? null });
export const confirmPrize = (id: string, code: string, received: boolean, comment = '') =>
  rpc<void>('confirm_prize', { p_raffle_id: id, p_code: code, p_received: received, p_comment: comment });
export const reportRaffle = (id: string, reason: string, contact = '') => rpc<void>('report_raffle', { p_raffle_id: id, p_reason: reason, p_contact: contact });
export const adminReports = () => rpc<{ reports: { id: string; raffle_id: string; raffle: string; org: string; reason: string; contact: string; status: string; created_at: string }[];
  not_received: { raffle_id: string; raffle: string; org: string; comment: string; created_at: string }[] }>('admin_list_reports');
export const adminSetReportStatus = (id: string, status: string) => rpc<void>('admin_set_report_status', { p_id: id, p_status: status });
export const launchPromo = () => rpc<{ remaining: number; months: number }>('get_launch_promo');

// ---- Comunidad ----------------------------------------------------------------
export type PostKind = 'post' | 'looking_team' | 'looking_player' | 'match';
export interface Author { id: string; name: string; avatar_path: string | null; city: string; level: number;
  frame?: { color?: string; anim?: string } | null; title?: string | null; color?: string | null; banner?: string | null; tier?: number; founder?: number | null; badge?: string | null }
export type PostCategory = 'busco' | 'partidos' | 'sorteos' | 'deportes' | 'quedadas' | 'ayuda' | 'charla' | 'grupo';
/** Categorías de la comunidad. «Busco» y «Partidos» se asignan solas según el tipo de publicación. */
export const CATEGORIES: Record<PostCategory, { icon: string; label: string }> = {
  busco: { icon: '🤝', label: 'Busco equipo o jugadores' }, partidos: { icon: '⚽', label: 'Partidos abiertos' },
  sorteos: { icon: '🎟', label: 'Sorteos' }, deportes: { icon: '🏆', label: 'Deportes' },
  quedadas: { icon: '📅', label: 'Quedadas y eventos' }, ayuda: { icon: '❓', label: 'Ayuda y dudas' }, charla: { icon: '🎲', label: 'Charla libre' },
  grupo: { icon: '👥', label: 'Del grupo' } };
/** Categorías que se eligen a mano al abrir un hilo normal. */
export const THREAD_CATEGORIES: PostCategory[] = ['sorteos', 'deportes', 'quedadas', 'ayuda', 'charla'];
export interface Post {
  id: string; kind: PostKind; title?: string; category?: PostCategory; tags?: string[]; last_activity_at?: string; highlighted?: boolean; body: string; sport: string; city: string; province: string; image_path: string | null;
  event_at: string | null; slots: number | null; total_players?: number | null; created_at: string; link_type: string | null; link_id: string | null; link_name: string | null;
  author: Author; mine: boolean; likes: number; liked: boolean; comments: number; joined: number; i_joined: boolean;
  visibility?: 'public' | 'followers'; competition_id?: string | null; pinned?: boolean; can_moderate?: boolean;
  result?: 'A' | 'B' | 'draw' | null; finished_at?: string | null;
  place?: string; group_id?: string | null; group_name?: string | null; active?: boolean; following?: boolean; can_reply?: boolean;
  comment_list?: { id: string; body: string; created_at: string; author: Author; mine: boolean; parent_id?: string | null }[]; participants?: Author[] | null;
}
export interface PublicProfile { id: string; name: string; avatar_path: string | null; city: string; province: string; level: number; level_name: string;
  points: number; since: string; achievements: Achievement[]; followers: number; following: number; i_follow: boolean; i_block: boolean; me: boolean;
  clubs: { name: string; slug: string | null; logo_path: string | null }[]; posts: number;
  is_private?: boolean; can_see?: boolean; bio?: string | null; interests?: string[] | null; hobbies?: string | null; age?: number | null; follows_me?: boolean; stats?: ParticipationStats }
export const getFeed = (f: { scope?: string; kind?: string; sport?: string; province?: string; before?: string | null; user?: string | null }) =>
  rpc<Post[]>('get_feed', { p_scope: f.scope ?? 'all', p_kind: f.kind ?? '', p_sport: f.sport ?? '', p_province: f.province ?? '',
    p_before: f.before ?? null, p_user: f.user ?? null });
export const getPost = (id: string) => rpc<Post>('get_post', { p_id: id });
export interface ThreadQuery { q?: string; category?: string; tag?: string; sort?: 'recent' | 'active' | 'comments' | 'top' | 'soon'; scope?: string; sport?: string; province?: string; kind?: string; offset?: number; group?: string; status?: '' | 'active' | 'past' }
export const searchThreads = (p: ThreadQuery) => rpc<Post[]>('search_threads', { p });
export const topTags = () => rpc<{ tag: string; n: number }[]>('top_tags');
export const createPost = (p: Record<string, unknown>) => rpc<string>('create_post', { p });
export const deletePost = (id: string) => rpc<void>('delete_post', { p_id: id });
export const addComment = (post: string, body: string, parent?: string | null) => rpc<string>('add_comment', { p_post: post, p_body: body, p_parent: parent ?? null });
export const deleteComment = (id: string) => rpc<void>('delete_comment', { p_id: id });
export const toggleLike = (post: string, on: boolean) => rpc<void>('toggle_like', { p_post: post, p_on: on });
export const joinPost = (post: string, on: boolean) => rpc<void>('join_post', { p_post: post, p_on: on });
export const followUser = (user: string, on: boolean) => rpc<void>('follow_user', { p_user: user, p_on: on });
export const blockUser = (user: string, on: boolean) => rpc<void>('block_user', { p_user: user, p_on: on });
export const publicProfile = (user: string) => rpc<PublicProfile>('get_public_profile', { p_user: user });
export const reportContent = (type: 'post' | 'comment' | 'user', id: string, reason: string) =>
  rpc<void>('report_content', { p_type: type, p_id: id, p_reason: reason });
export const adminSocialReports = () => rpc<{ id: string; reason: string; status: string; created_at: string; post_id: string | null;
  comment_id: string | null; user: Author | null; text: string | null; hidden: boolean }[]>('admin_list_social_reports');
export const adminModerate = (report: string, action: 'hide' | 'restore' | 'dismiss') => rpc<void>('admin_moderate', { p_report: report, p_action: action });
export const uploadPostImage = (userId: string, file: File) => uploadAvatar(userId, file, 1080, 'post');

// ---- Correos masivos (administración) ------------------------------------------
export interface EmailAudience { kind?: string; province?: string }
export const adminAudienceCount = (a: EmailAudience) => rpc<number>('admin_email_audience_count', { p_audience: a });
export const adminSendCampaign = (subject: string, body: string, a: EmailAudience, test: boolean) =>
  rpc<{ id: string; total: number }>('admin_send_campaign', { p_subject: subject, p_body: body, p_audience: a, p_test: test });
export const adminCampaigns = () => rpc<{ campaigns: { id: string; subject: string; created_at: string; is_test: boolean; total: number; sent: number; failed: number; last_error: string | null }[];
  sent_today: number; pending: number }>('admin_list_campaigns');
export const emailUnsubscribe = (token: string) => rpc<boolean>('email_unsubscribe', { p_token: token });

// ---- Diagnóstico y utilidades -------------------------------------------------
export const logClientError = (context: string, message: string) =>
  rpc<void>('log_client_error', { p_context: context, p_message: message, p_agent: navigator.userAgent }).catch(() => {});
export const suggestCities = (prefix: string) => rpc<string[]>('suggest_cities', { p_prefix: prefix });

// ---- Perfil social, tablones, chat, estadísticas y antifraude -------------------
export interface SocialProfile { bio: string; interests: string[]; hobbies: string; birth_year: number | null; show_age: boolean; is_private: boolean }
export const mySocialProfile = () => rpc<SocialProfile>('get_my_social_profile');
export const updateSocialProfile = (p: Partial<SocialProfile>) => rpc<void>('update_my_social_profile', { p });
export const pinPost = (id: string, on: boolean) => rpc<void>('pin_post', { p_id: id, p_on: on });
export const getBoard = (competition: string, token: string | null, before?: string | null) =>
  rpc<{ mode: 'open' | 'members' | 'closed' | 'off'; is_admin: boolean; can_post?: boolean; posts: Post[] }>('get_board', { p_competition: competition, p_token: token, p_before: before ?? null });
export const setCompetitionBoard = (competition: string, mode: string | null, registration: string | null) =>
  rpc<void>('set_competition_board', { p_competition: competition, p_mode: mode, p_registration: registration });
export interface ChatMsg { id: number; body: string; at: string; author: Author; mine: boolean; org: boolean }
export const raffleChat = (raffle: string, token: string | null, after = 0) =>
  rpc<{ is_admin: boolean; locked?: boolean; messages: ChatMsg[] }>('get_raffle_chat', { p_raffle: raffle, p_token: token, p_after: after });
export const sendRaffleMessage = (raffle: string, token: string | null, body: string) =>
  rpc<number>('send_raffle_message', { p_raffle: raffle, p_token: token, p_body: body });
export const hideRaffleMessage = (id: number) => rpc<void>('hide_raffle_message', { p_id: id });
export interface MyStats extends Record<string, unknown> {
  tickets: number; wins: number; organized: number; delivered: number; sold: number; competitions: number; checkins: number;
  streak: number; level: number; coins: number; posts: number; likes: number; comments: number; followers: number; following: number;
  matches: number; spent: number; raffles_played: number; orders: number; raised: number; clubs: number; member_since: string;
  monthly: { month: string; points: number; coins: number }[];
}
export const myStats = () => rpc<MyStats>('get_my_stats');
export interface RiskFlag { id: string; kind: string; severity: 'low' | 'medium' | 'high'; details: string; status: string; created_at: string;
  raffle_id: string | null; raffle: string | null; user_id: string | null; user: string | null; email: string | null; suspended_until: string | null }
export const adminListRisk = (status: string) => rpc<RiskFlag[]>('admin_list_risk', { p_status: status });
export const adminSetRiskStatus = (id: string, status: string) => rpc<void>('admin_set_risk_status', { p_id: id, p_status: status });
export const adminSuspendUser = (user: string, days: number, reason: string) => rpc<void>('admin_suspend_user', { p_user: user, p_days: days, p_reason: reason });

// ---- Experiencia, eventos, temporadas, amigo invisible, planes y estadísticas ----
export interface ParticipationStats { joined: number; played: number; late_leave: number; organized: number; completed: number;
  late_cancel: number; teams: number; raffles_played: number; wins: number; event_wins: number; commitment: number | null }
export interface RewardRules { coins_per_player: number; exp_per_player: number; format_factor: Record<string, number>; match_win_share: number;
  organizer_share: number; competition_cap: number; match_cap: number; min_teams: number; min_match_players: number;
  penalty_hours_match: number; penalty_hours_competition: number; penalty_hours_raffle: number; penalty_per_participant: number;
  late_leave_hours: number; late_leave_coins: number }
export const rewardRules = () => rpc<RewardRules>('get_reward_rules');
export const participationStats = (user: string) => rpc<ParticipationStats>('get_participation_stats', { p_user: user });
export const setMatchTeam = (post: string, user: string, team: 'A' | 'B') => rpc<void>('set_match_team', { p_post: post, p_user: user, p_team: team });
export const finishMatch = (post: string, result: 'A' | 'B' | 'draw') => rpc<{ pool: number; exp: number }>('finish_match', { p_post: post, p_result: result });
export interface CompRewards { teams: number; players_per_team: number; factor: number; coins: number; exp: number; eligible: boolean;
  scheme: { mode: string; split: number[] }; paid_at: string | null; organizer_share: number; my_team: { id: string; name: string } | null }
export const competitionRewards = (id: string, token: string | null) => rpc<CompRewards>('get_competition_rewards', { p_comp: id, p_token: token });
export const setRewardScheme = (id: string, scheme: { mode: string; split: number[] }) => rpc<void>('set_reward_scheme', { p_comp: id, p_scheme: scheme });
export const claimTeam = (comp: string, code: string) => rpc<string>('claim_team', { p_comp: comp, p_code: code });
export const addDivision = (comp: string, name: string) => rpc<string>('add_division', { p_comp: comp, p_name: name });
export const newSeason = (comp: string, label: string, move: number) => rpc<{ id: string; division: string }[]>('new_season', { p_comp: comp, p_label: label, p_move: move });
export interface SeriesItem { id: string; name: string; season: string; division: string; rank: number; status: string; current: boolean; champion: string | null }
export const getSeries = (comp: string, token: string | null) => rpc<SeriesItem[]>('get_series', { p_comp: comp, p_token: token });
export interface SantaLink { giver: string; code: string; contact: string; sent_at: string | null; opened_at: string | null }
export const santaSetup = (id: string, contacts: Record<string, string>) => rpc<SantaLink[]>('santa_setup', { p_id: id, p_contacts: contacts });
export const santaMarkSent = (id: string, giver: string) => rpc<void>('santa_mark_sent', { p_id: id, p_giver: giver });
export const santaSendEmails = (id: string, only?: string[]) => rpc<number>('santa_send_emails', { p_id: id, p_base_url: location.origin, p_only: only ?? null });
export const santaOpen = (code: string, device: string) => rpc<{ draw: string; giver: string; receiver: string; opened_before: string | null;
  opened_elsewhere: boolean; revealed_all: boolean; my_santa: string | null }>('santa_open', { p_code: code, p_device: device });
export const santaRevealAll = (id: string) => rpc<void>('santa_reveal_all', { p_id: id });
export const myPlans = () => rpc<Record<string, 'free' | 'pro' | 'plus'>>('get_my_plans');
export const redeemPlanFeatured = (raffle: string, days: number) => rpc<void>('redeem_plan_featured', { p_raffle_id: raffle, p_days: days });
export const adminFullStats = () => rpc<Record<string, unknown>>('admin_full_stats');

// ---- Tienda, ligas semanales, misiones, pase y plataforma -----------------------
export type ShopKind = 'frame' | 'title' | 'color' | 'banner' | 'boost' | 'freeze' | 'repair' | 'highlight' | 'featured' | 'chest' | 'key' | 'pro_days' | 'reroll' | 'shield';
export interface ShopItem { code: string; kind: ShopKind; name: string; desc: string; price: number; min_level: number;
  data: { color?: string; anim?: string; text?: string; hours?: number; mult?: number; coin_mult?: number; days?: number; once?: boolean; bg?: string;
    tier?: string; reward_only?: boolean; how?: string; gives?: string; qty?: number; set?: string; months?: number[] };
  owned: number; equipped: boolean; expires_at: string | null }
export interface ShopOrg { id: string; name: string; plan: 'free' | 'pro' | 'plus'; pro_until: string | null; eligible: boolean }
export const getShop = () => rpc<{ coins: number; level: number; items: ShopItem[]; orgs: ShopOrg[]; first_ad_used: boolean; frozen_until: string | null }>('get_shop');
export const buyItem = (code: string, target?: string | null) => rpc<{ ok: boolean; coins?: number }>('buy_item', { p_code: code, p_target: target ?? null });
export const equipItem = (code: string, on: boolean) => rpc<void>('equip_item', { p_code: code, p_on: on });
export interface LeagueRow extends Author { exp: number; me: boolean }
export interface MyLeague { joined: boolean; tier: number; name: string; week?: string; ends_at?: string; promote?: number; demote?: number;
  rows?: LeagueRow[]; last?: { rank: number; result: 'up' | 'down' | 'stay'; tier: number } | null }
export const myLeague = () => rpc<MyLeague>('get_my_league');
export interface Mission { code: string; name: string; goal: number; icon: string; progress: number; done: boolean; claimed: boolean; coins: number; exp: number }
export const myMissions = () => rpc<{ day: string; missions: Mission[]; chest_claimed: boolean; chest_coins: number; chest_exp: number }>('get_my_missions');
export const claimMission = (code: string) => rpc<Awaited<ReturnType<typeof myMissions>>>('claim_mission', { p_code: code });
export interface SeasonPass { month: string; exp: number; ends_at: string; tiers: { t: number; exp: number; coins: number; reached: boolean; claimed: boolean }[] }
export const seasonPass = () => rpc<SeasonPass>('get_season_pass');
export const claimSeasonTier = (t: number) => rpc<SeasonPass>('claim_season_tier', { p_tier: t });
export const platformFlags = () => rpc<{ android_paid_sales?: boolean; captcha?: string }>('get_platform_flags');
export const adminUnfreezeCoins = (user: string) => rpc<void>('admin_unfreeze_coins', { p_user: user });
export const LEAGUES = ['Bronce', 'Plata', 'Oro', 'Platino', 'Esmeralda', 'Rubí', 'Diamante', 'Leyenda'];
export const LEAGUE_ICON = ['🥉', '🥈', '🥇', '💠', '💚', '❤️‍🔥', '💎', '👑'];

// ---- Cofres, álbum, misiones semanales y catálogo de recompensas ------------------
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export const RARITY: Record<Rarity, { name: string; cls: string }> = {
  common: { name: 'Común', cls: 'border-white/30 bg-white/5' }, rare: { name: 'Raro', cls: 'border-sky-400 bg-sky-900/30' },
  epic: { name: 'Épico', cls: 'border-fuchsia-400 bg-fuchsia-900/30' }, legendary: { name: 'Legendario', cls: 'border-dorado bg-dorado/20' } };
export const CHEST_ICON: Record<string, string> = { common: '📦', rare: '🧰', epic: '💼', legendary: '👑', sport: '⚽', lucky: '🍀', wild: '🦁', world: '🧭', mega: '💥', friend: '🤝', xmas: '🎄', ball: '⚽', adventure: '⛰', leisure: '♟', explorer: '🧭', fauna: '🐙', valentin: '💘', carnaval: '🎭', primavera: '🌷', verano: '🏖', halloween: '🎃' };
export interface Card { code: string; name: string; icon: string; rarity: Rarity; qty?: number; new?: boolean; set?: string }
export interface Backpack { chests: { code: string; name: string; tier: string; qty: number; needs_key: boolean }[]; keys: number; freezes: number; shields?: number; duplicates: number;
  sets: { code: string; name: string; icon: string; coins: number; exp: number; title: string; done: boolean; active?: boolean; season?: string; when?: string; cards: Card[] }[] }
export const getBackpack = () => rpc<Backpack>('get_backpack');
export const openChest = (code: string) => rpc<{ coins: number; exp: number; cards: Card[]; extras: string[]; sets: string[] }>('open_chest', { p_code: code });
export const exchangeDuplicates = () => rpc<Backpack>('exchange_duplicates');
export const myWeekly = () => rpc<{ week: string; ends_at: string; missions: Mission[]; chest_claimed: boolean }>('get_my_weekly');
export const claimWeekly = (code: string) => rpc<Awaited<ReturnType<typeof myWeekly>>>('claim_weekly', { p_code: code });
export interface ChestDef { name: string; key: boolean; coins: [number, number]; exp: [number, number]; cards: number; odds: Record<Rarity, number>; key_chance: number; freeze_chance: number; guaranteed?: string }
export interface RewardsCatalog {
  daily: { coins: number[]; exp: number[]; day7_chest: string };
  streak_milestones: { days: number; coins: number; exp: number }[]; streak_mult: { days: number; mult: number }[];
  missions: { per_day: number; coins: number; exp: number; chest_coins: number; chest_exp: number; chest_item: string; pool: { code: string; name: string; goal: number; icon: string }[] };
  weekly: { per_week: number; coins: number; exp: number; chest_coins: number; chest_exp: number; chest_item: string; keys: number; pool: { code: string; name: string; goal: number; icon: string }[] };
  season: { t: number; exp: number; coins: number; item?: string; bonus_exp?: number }[];
  league: { tiers: string[]; group: number; promote: number; demote: number; prizes: { rank: number | string; coins: number }[]; tier_factor: string; first_exp: number; first_item: string; promo_item: string };
  level_up: { items: string[] }; levels: { from: number; name: string }[];
  chests: Record<string, ChestDef & { sets?: string[] }>; sets: { code: string; name: string; icon: string; coins: number; exp: number; title: string; season?: string; when?: string }[];
  referral: { stages: RefStage[]; prizes: { rank: number | string; coins: number; item: string }[]; monthly_cap: number; ambassador: number };
  founders: { limit: number; discount: number };
  exchange: { duplicates: number; gives: string };
  shop: Omit<ShopItem, 'owned' | 'equipped' | 'expires_at'>[];
  achievements: { code: string; icon: string; name: string; desc: string; coins: number; exp: number }[];
  cards: Card[];
}
export const rewardsCatalog = () => rpc<RewardsCatalog>('get_rewards_catalog');
export const userLook = (id: string) => rpc<Author | null>('get_user_look', { p_user: id });

// ---- Invitaciones y fundadores -------------------------------------------
export interface RefStage { stage: string; name: string; coins: number; exp: number; item?: string; invitee_coins?: number; invitee_item?: string; points: number }
export interface Referral { code: string; founder_no: number | null; founders_left: number; invited_by: Author | null; stages: RefStage[];
  prizes: { rank: number | string; coins: number; item: string }[];
  stats: { joined: number; active: number; players: number; organizers: number; coins: number; month_score: number };
  invitees: (Author & { stages: string[]; since: string })[]; ranking: (Author & { score: number; me: boolean })[] }
export const getReferral = () => rpc<Referral>('get_referral');
export const claimReferral = (code: string) => rpc<{ ok: boolean; reason?: string }>('claim_referral', { p_code: code });
export const founderOffer = () => rpc<{ founder_no: number | null; discount: number; left: number; promo: { remaining: number; months: number } | null }>('get_founder_offer');

/** Saldo de monedas legible (∞ para la cuenta de administración sin límites). */
export const coinsLabel = (n: number | null | undefined) => (n ?? 0) >= 999999999 ? '∞' : (n ?? 0).toLocaleString('es-ES');

// ---- Grupos de la comunidad -------------------------------------------------------
export interface Group { id: string; name: string; description: string; visibility: 'public' | 'private'; category?: GroupCategory; sport: string; city: string; province: string; country: string;
  image_path: string | null; created_at: string; last_activity_at: string; members: number; posts: number;
  my_status: 'active' | 'pending' | null; my_role: 'owner' | 'admin' | 'member' | null; is_admin: boolean;
  member_list?: (Author & { role: string })[] | null; requests?: Author[] | null; can_post?: boolean }
export const saveGroup = (p: Record<string, unknown>) => rpc<string>('save_group', { p });
export const listGroups = (p: { q?: string; category?: string; sort?: 'active' | 'recent' | 'members'; sport?: string; province?: string; country?: string; mine?: '1' | ''; offset?: number }) =>
  rpc<Group[]>('list_groups', { p });
export const getGroup = (id: string) => rpc<Group>('get_group', { p_id: id });
export const joinGroup = (id: string, join: boolean) => rpc<'active' | 'pending' | 'left'>('join_group', { p_id: id, p_join: join });
export const decideGroupMember = (id: string, user: string, action: 'accept' | 'reject' | 'remove' | 'admin' | 'member') =>
  rpc<void>('decide_group_member', { p_id: id, p_user: user, p_action: action });
export const deleteGroup = (id: string) => rpc<void>('delete_group', { p_id: id });
export const adminModerateGroup = (id: string, action: 'warn' | 'delete' | 'restore', reason: string) =>
  rpc<void>('admin_moderate_group', { p_id: id, p_action: action, p_reason: reason });

// ---- Mensajes privados --------------------------------------------------------------
export interface DM { id: number; body: string; at: string; mine: boolean; read: boolean; from_admin: boolean }
export interface Conversation { user: Author; last: string; at: string; mine: boolean; unread: number; from_admin: boolean; archived?: boolean; received?: boolean; sent?: boolean }
export const sendMessage = (to: string, body: string) => rpc<number>('send_message', { p_to: to, p_body: body });
export const getConversations = () => rpc<Conversation[]>('get_conversations');
export const getConversation = (other: string, before?: number | null) =>
  rpc<{ user: Author; can_write: boolean; messages: DM[] }>('get_conversation', { p_with: other, p_before: before ?? null });
export const unreadMessages = () => rpc<number>('unread_messages');
export const hideConversation = (other: string) => rpc<void>('hide_conversation', { p_with: other });
export const archiveConversation = (other: string, on: boolean) => rpc<void>('archive_conversation', { p_with: other, p_on: on });
export const markConversation = (other: string, read: boolean) => rpc<void>('mark_conversation', { p_with: other, p_read: read });

export type GroupCategory = 'deportes' | 'pena' | 'amigos' | 'familia' | 'barrio' | 'trabajo' | 'aficiones' | 'sorteos' | 'otros';
export const GROUP_CATEGORIES: Record<GroupCategory, string> = {
  deportes: '⚽ Deporte y equipos', pena: '🎉 Peñas y clubes', amigos: '🍻 Amigos', familia: '👨‍👩‍👧 Familia', barrio: '🏘 Barrio y pueblo',
  trabajo: '💼 Trabajo', aficiones: '🎨 Aficiones', sorteos: '🎟 Sorteos', otros: '✨ Otros' };

// ---- Presencia y estadísticas por ciudad ----
export const touchPresence = () => rpc<void>('touch_presence');
export type CityMetric = 'users' | 'online' | 'new_30d' | 'organizers' | 'raffles' | 'competitions' | 'posts_30d';
export interface CityRow { city: string; province: string; users: number; online: number; new_30d: number; organizers: number; raffles: number; competitions: number; posts_30d: number }
export const cityStats = (metric: CityMetric, order: 'asc' | 'desc', province = '', limit = 50) =>
  rpc<CityRow[]>('city_stats', { p_metric: metric, p_order: order, p_province: province, p_limit: limit });
export const presenceSummary = () => rpc<{ users: number; online: number; today: number; cities: number }>('presence_summary');

// ---- Buscador ampliado: partidos, equipos y grupos --------------------------------------
export interface DirTeam { id: string; name: string; players: number; competition: { id: string; name: string; sport: string; status: string }; org: { name: string; city: string; province: string } }
export const searchMatches = (q: string, province: string, offset = 0) => rpc<Post[]>('search_more', { p_kind: 'matches', p_q: q, p_province: province, p_offset: offset });
export const searchTeams = (q: string, province: string, offset = 0) => rpc<DirTeam[]>('search_more', { p_kind: 'teams', p_q: q, p_province: province, p_offset: offset });
export const searchGroups = (q: string, province: string, offset = 0) => rpc<Group[]>('search_more', { p_kind: 'groups', p_q: q, p_province: province, p_offset: offset });

// ---- Límites del plan de una organización (para avisar en los propios campos) ----
const limitsCache = new Map<string, Promise<PlanLimits | null>>();
export function orgLimits(orgId: string): Promise<PlanLimits | null> {
  if (!limitsCache.has(orgId)) limitsCache.set(orgId, myOrganizationsFull().then((os) => os.find((o) => o.id === orgId)?.limits ?? null).catch(() => null));
  return limitsCache.get(orgId)!;
}
export const planName = (l: PlanLimits | null) => (l?.plan === 'pro' ? 'Pro' : (l?.plan as string) === 'admin' ? 'Administrador' : 'Gratis');

// ---- Fase 3: competiciones ----
export const setCompetitionExtras = (id: string, p: Record<string, unknown>) => rpc<void>('set_competition_extras', { p_id: id, p });
export const competitionHelperInfo = (id: string) => rpc<{ code: string; helpers: Author[] }>('competition_helper_info', { p_id: id });
export const rotateHelperCode = (id: string) => rpc<string>('rotate_helper_code', { p_id: id });
export const claimHelper = (id: string, code: string) => rpc<void>('claim_helper', { p_id: id, p_code: code });
export const removeHelper = (id: string, user: string) => rpc<void>('remove_helper', { p_id: id, p_user: user });
export const joinTeamAsPlayer = (team: string, code: string, name: string) => rpc<void>('join_team_as_player', { p_team: team, p_code: code, p_name: name });
export interface PlayerStat { player: string; team: string; team_id: string; goals: number; assists: number; own_goals: number; yellow: number; red: number; matches: number; mine: boolean; trend?: 'up' | 'down' | 'same' | null }
export const competitionPlayerStats = (id: string, token: string | null) => rpc<PlayerStat[]>('competition_player_stats', { p_id: id, p_token: token });

// ---- Fase 4: monedas de pago, bienvenida, TV y cierre de inscripción ----
export interface CoinPack { code: string; coins: number; price: number; bonus: string }
export interface CoinOrder { id: string; pack: string; coins: number; amount: number; code: string; status: 'pending' | 'paid' | 'cancelled'; created_at: string }
export interface PayInfo { id: string; code: string; amount: number; coins: number; kind: 'coins' | 'plan'; plan: 'pro' | 'plus' | null; months: number | null;
  pay_url: string | null; bizum_phone: string; payment_url: string; iban?: string; holder?: string }
export const coinShop = () => rpc<{ packs: CoinPack[]; plan_prices: Record<'pro' | 'plus', Record<'1' | '12', number>>; founder: boolean; auto: boolean;
  bizum_phone: string; iban?: string; android_sales?: boolean; payment_url: string; balance: number | null; orders: (CoinOrder & PayInfo & { org: string | null })[] }>('coin_shop');
export const requestPlanOrder = (org: string, plan: 'pro' | 'plus', months: 1 | 12) => rpc<PayInfo>('request_plan_order', { p_org: org, p_plan: plan, p_months: months });
export const adminSetPaymentLinks = (p: Record<string, string>) => rpc<void>('admin_set_payment_links', { p });
export const adminCapacity = () => rpc<Record<string, { used: number; limit: number; label: string }>>('admin_capacity');
/** Enlace de pago automático con el pedido marcado (la pasarela avisa al servidor y se activa solo). */
export const payLink = (p: PayInfo) => (p.pay_url ? `${p.pay_url}${p.pay_url.includes('?') ? '&' : '?'}client_reference_id=${p.id}` : null);
export interface Participation {
  raffles: { id: string; name: string; status: string; at: string | null; published: boolean; prize: string; image: string | null; organizer: boolean; org: string; phase: 'draft' | 'pending' | 'finished' }[];
  lists: { id: string; name: string; kind: ListKind; status: string; at: string | null; competition_id: string | null; phase: 'pending' | 'finished' }[];
  competitions: { id: string; name: string; sport: string; status: string; start_date: string | null; organizer: boolean; org: string; draw_at: string | null; phase: 'upcoming' | 'playing' | 'finished' }[];
  clubs: { id: string; name: string; logo: string | null; role: string; plan: 'free' | 'pro' | 'plus'; until: string | null }[];
}
export const getMyParticipation = () => rpc<Participation>('get_my_participation');
export interface TvFeed {
  moments: { id: string; kind: 'champion' | 'winner'; title: string; subtitle: string; url: string; image: string | null; created_at: string }[];
  ticker: { section: string; text: string; url: string }[];
  videos: { title: string; url: string; org: string; link: string }[];
  streams: { title: string; url: string; link: string }[];
}
export const tvFeed = () => rpc<TvFeed>('tv_feed');
export interface TvProgress { user: Author | null; player: string; team: string; competition: string; url: string; goals: number; assists: number; at: string }
export const tvProgress = () => rpc<TvProgress[]>('tv_progress');
export interface PromoCode { code: string; coins: number; exp: number; items: { code: string; qty: number }[]; pro_days: number; max_uses: number; uses: number; expires_at: string | null; note: string; created_at: string }
export const adminCreatePromo = (p: Partial<PromoCode>) => rpc<string>('admin_create_promo', { p });
export const adminListPromos = () => rpc<PromoCode[]>('admin_list_promos');
export const adminDeletePromo = (code: string) => rpc<void>('admin_delete_promo', { p_code: code });
export const redeemPromoCode = (code: string) => rpc<{ coins: number; exp: number; items: { code: string; qty: number }[]; pro_days: number }>('redeem_promo_code', { p_code: code });
export const adminSetBadge = (user: string | null, badge: string) => rpc<void>('admin_set_badge', { p_user: user, p_badge: badge });
export const setShareProgress = (on: boolean) => rpc<void>('set_share_progress', { p_on: on });
export interface YearSummary { year: number; exp: number; coins: number; days: number; tickets: number; raffles_joined: number; wins: number; organized: number;
  competitions: number; posts: number; achievements: number; cards: number; chests: number; streak: number; level: number; top_sport: string | null; rank_percent: number }
export const yearSummary = () => rpc<YearSummary>('year_summary');
export const requestCoinPack = (pack: string) => rpc<PayInfo>('request_coin_pack', { p_pack: pack });
export const cancelCoinOrder = (id: string) => rpc<void>('cancel_coin_order', { p_id: id });
export const adminCoinOrders = (status: string) => rpc<(CoinOrder & { user: Author; email: string; kind: 'coins' | 'plan'; plan: string | null; months: number | null; org: string | null; auto: boolean })[]>('admin_coin_orders', { p_status: status });
export const adminDecideCoinOrder = (id: string, paid: boolean) => rpc<void>('admin_decide_coin_order', { p_id: id, p_paid: paid });
export const welcomeGiftStatus = () => rpc<{ available: boolean; coins: number; exp: number }>('welcome_gift_status');
export const claimWelcomeGift = () => rpc<{ coins: number; exp: number }>('claim_welcome_gift');
export interface TvItem { kind: 'raffle' | 'competition'; id: string; name: string; prize: string; at: string; image: string | null; org: string; city: string; style?: string }
export const tvSchedule = () => rpc<{ live: TvItem[]; upcoming: TvItem[] }>('tv_schedule');
export const confirmCompetitionClose = (id: string, at: string, style = 'animated') =>
  rpc<void>('confirm_competition_close', { p_id: id, p_draw_at: at, p_style: style });
/** Precio en monedas de un artículo de la tienda (se consulta una vez). */
let shopCache: Promise<Record<string, number>> | null = null;
export function shopPrice(code: string): Promise<number | null> {
  shopCache ??= getShop().then((s) => Object.fromEntries(s.items.map((i) => [i.code, i.price]))).catch(() => ({}));
  return shopCache.then((m) => m[code] ?? null);
}
/** Misiones del día ya cumplidas y sin cobrar (para la barra de estado). */
export const getMyMissionsSafe = () => myMissions().then((m) => m.missions.filter((x) => x.done && !x.claimed).length).catch(() => null);
/** Orden alfabético de etiquetas, sin tener en cuenta emojis ni tildes. */
export const alpha = (a: string, b: string) => a.replace(/^[^\p{L}\p{N}]+/u, '').localeCompare(b.replace(/^[^\p{L}\p{N}]+/u, ''), 'es', { sensitivity: 'base' });

// ---------- Fase 5: clubes ----------
export type ClubRole = 'owner' | 'admin' | 'moderator' | 'referee' | 'treasurer' | 'coach' | 'reception';
export type ClubPerm = 'sorteos' | 'cobros' | 'competiciones' | 'arbitraje' | 'avisos' | 'moderacion' | 'calendario' | 'instalaciones' | 'equipo' | 'ajustes';
export const CLUB_ROLES: Record<ClubRole, { icon: string; name: string; descr: string }> = {
  owner: { icon: '👑', name: 'Propietario', descr: 'Quien creó el club. Puede todo y no se puede quitar.' },
  admin: { icon: '🛡️', name: 'Administrador', descr: 'Gestiona todo el club.' },
  moderator: { icon: '🧹', name: 'Moderador', descr: 'Borra mensajes de los chats de sorteos, publicaciones de las competiciones y avisos del club, y manda avisos. No toca dinero, sorteos, resultados ni el equipo.' },
  referee: { icon: '🎙', name: 'Árbitro o ayudante', descr: 'Apunta resultados, goles y tarjetas.' },
  treasurer: { icon: '💰', name: 'Tesorero', descr: 'Confirma pagos de números e inscripciones.' },
  coach: { icon: '📋', name: 'Entrenador o monitor', descr: 'Organiza clases y entrenamientos y avisa a su gente.' },
  reception: { icon: '🛎', name: 'Recepción', descr: 'Gestiona reservas de pistas y salas, el calendario y los cobros.' },
};
export const CLUB_PERMS: Record<ClubPerm, { icon: string; name: string; descr: string }> = {
  sorteos: { icon: '🎟', name: 'Sorteos y listas', descr: 'Crear, editar y lanzar sorteos y listas.' },
  cobros: { icon: '💶', name: 'Cobros', descr: 'Confirmar pagos de números (también entra en la gestión de los sorteos).' },
  competiciones: { icon: '🏆', name: 'Competiciones', descr: 'Crear y gestionar ligas y torneos.' },
  arbitraje: { icon: '🎙', name: 'Resultados', descr: 'Apuntar resultados y estadísticas de los partidos.' },
  avisos: { icon: '📣', name: 'Avisos', descr: 'Mandar avisos a la gente del club y publicar en su tablón.' },
  moderacion: { icon: '🧹', name: 'Moderación', descr: 'Borrar mensajes de los chats, publicaciones de las competiciones y avisos del club.' },
  calendario: { icon: '📅', name: 'Calendario', descr: 'Eventos, clases y entrenamientos.' },
  instalaciones: { icon: '🏟', name: 'Instalaciones', descr: 'Pistas, salas y sus reservas.' },
  equipo: { icon: '👥', name: 'Equipo', descr: 'Invitar, quitar y cambiar roles y permisos.' },
  ajustes: { icon: '⚙️', name: 'Ajustes', descr: 'Nombre, logo, página pública y normas.' },
};
export const setMemberRole = (org: string, user: string, role: ClubRole) => rpc<void>('set_member_role', { p_org: org, p_user: user, p_role: role });
export const setRolePerms = (org: string, p: Partial<Record<ClubRole, ClubPerm[]>>) => rpc<void>('set_role_perms', { p_org: org, p });
export const inviteUserToOrg = (org: string, user: string, role: ClubRole) => rpc<string>('invite_user_to_org', { p_org: org, p_user: user, p_role: role });
export const searchPeople = (q: string) => rpc<Author[]>('search_people', { p_q: q, p_limit: 20 });
export const setClubRules = (org: string, rules: string) => rpc<void>('set_club_rules', { p_org: org, p_rules: rules });
export const clubBroadcast = (org: string, title: string, body: string, url = '') => rpc<number>('club_broadcast', { p_org: org, p_title: title, p_body: body, p_url: url });
export const deleteClubNews = (id: number) => rpc<void>('delete_club_news', { p_id: id });
export interface ClubEvent { id: string; kind: 'evento' | 'clase' | 'entrenamiento' | 'partido' | 'reunion'; title: string; descr: string; place: string; coach: string; at: string; day: string;
  minutes: number; weekly: boolean; until_day: string | null; capacity: number | null; starts_at: string; facility_id: string | null; signed: number; mine: boolean }
export const EVENT_KINDS: Record<ClubEvent['kind'], string> = { clase: '🧘 Clase', entrenamiento: '🏃 Entrenamiento', evento: '🎉 Evento', partido: '⚽ Partido', reunion: '🗣 Reunión' };
export const saveClubEvent = (org: string, p: Record<string, unknown>) => rpc<string>('save_club_event', { p_org: org, p });
export const deleteClubEvent = (id: string) => rpc<void>('delete_club_event', { p_id: id });
export const clubCalendar = (org: string, days = 14) => rpc<ClubEvent[]>('club_calendar', { p_org: org, p_from: null, p_days: days });
export const joinClubEvent = (id: string, day: string, join = true) => rpc<void>('join_club_event', { p_id: id, p_day: day, p_join: join });
export const clubEventPeople = (id: string, day: string) => rpc<Author[]>('club_event_people', { p_id: id, p_day: day });
export interface Facility { id: string; name: string; kind: string; sport: string; slot_minutes: number; open_time: string; close_time: string; days: number[]; price: string; notes: string; max_per_user: number; active: boolean }
export interface Slot { at: string; time: string; past: boolean; taken: boolean; mine: boolean; booking: string | null; who: Author | null }
export const saveFacility = (org: string, p: Partial<Facility>) => rpc<string>('save_facility', { p_org: org, p });
export const deleteFacility = (id: string) => rpc<void>('delete_facility', { p_id: id });
export const facilitySlots = (id: string, day: string) => rpc<Slot[]>('facility_slots', { p_id: id, p_day: day });
export const bookFacility = (id: string, at: string) => rpc<string>('book_facility', { p_id: id, p_at: at });
export const cancelBooking = (id: string) => rpc<void>('cancel_booking', { p_id: id });
export const myBookings = () => rpc<{ id: string; at: string; ends_at: string; facility: string; org: string; slug: string | null; org_id: string }[]>('my_bookings');
export interface ClubExtras { rules: string; club: boolean; news: { id: number; title: string; body: string; url: string; created_at: string }[]; facilities: Facility[]; can: ClubPerm[] }
export const getClubExtras = (org: string) => rpc<ClubExtras>('get_club_extras', { p_org: org });
export type MyStaff = { role: string; owner: boolean; perms: string[] };
export const myStaff = () => rpc<MyStaff | null>('my_staff');
export type Privilege = { code: string; name: string; descr: string };
export const staffPrivileges = () => rpc<Privilege[]>('staff_privileges');
export type TraceEntry = { id: number; at: string; tx: number; actor: Author; actor_kind: string; scope: string; fn: string | null; entity: string; op: string;
  target: Author | null; org: string | null; grp: string | null; summary: string | null; changes: Record<string, [string | null, string | null] | string>; flag: 'propio' | 'repetido' | null; auto?: boolean; entity_id?: string | null; org_slug?: string | null };
export const ownerTrace = (days: number, actor: string | null, onlyAlerts: boolean) => rpc<TraceEntry[]>('owner_trace', { p_days: days, p_actor: actor, p_only_alerts: onlyAlerts });
export type StaffReport = { user: Author; kind: string; role: string | null; perms: string[]; actions: number; calls: number; platform: number; club: number; grp: number;
  alerts: number; people: number; top_target: { who: Author; n: number } | null; last: string | null };
export const ownerStaffReport = () => rpc<StaffReport[]>('owner_staff_report');
export const adminSetStaff = (user: string, role: string, perms: string[]) => rpc<void>('admin_set_staff', { p_user: user, p_role: role, p_perms: perms });
export const adminListStaff = () => rpc<{ user: Author; role: string; perms: string[]; since: string }[]>('admin_list_staff');

export const adminUserRoles = () => rpc<Record<string, { badge: string | null; auto: string | null; staff: string | null }>>('admin_user_roles');
export interface Charge { kind: 'booking' | 'event'; code: string; concept: string; at: string; amount: number; status: 'pending' | 'declared' | 'paid'; org?: string; who?: Author;
  pay?: { bizum?: string; paypal?: string; iban?: string; holder?: string; card_url?: string; other?: string } }
export const setClubPrice = (kind: 'facility' | 'event', id: string, price: number) => rpc<void>('set_club_price', { p_kind: kind, p_id: id, p_price: price });
export const clubPrices = (org: string) => rpc<Record<string, number>>('get_club_prices', { p_org: org });
export const setClubPay = (org: string, p: Charge['pay']) => rpc<void>('set_club_pay', { p_org: org, p });
export const getClubPay = (org: string) => rpc<NonNullable<Charge['pay']>>('get_club_pay', { p_org: org });
export const myCharges = () => rpc<Charge[]>('my_charges');
export const declareChargePaid = (code: string) => rpc<void>('declare_charge_paid', { p_code: code });
export const clubCharges = (org: string) => rpc<Charge[]>('club_charges', { p_org: org });
export const setChargePaid = (org: string, code: string, paid: boolean) => rpc<void>('set_charge_paid', { p_org: org, p_code: code, p_paid: paid });
export const clubRanking = (org: string, period: 'month' | 'all') => rpc<{ top: { user: Author; points: number }[]; mine: number }>('club_ranking', { p_org: org, p_period: period });
export interface ClubRewards { rewards: { id: string; name: string; descr: string; cost: number }[]; balance: number; pending: { id: string; name: string; who: Author }[] }
export const clubRewards = (org: string) => rpc<ClubRewards>('get_club_rewards', { p_org: org });
export const saveClubReward = (org: string, p: { name: string; descr: string; cost: number }) => rpc<void>('save_club_reward', { p_org: org, p });
export const deleteClubReward = (id: string) => rpc<void>('delete_club_reward', { p_id: id });
export const claimClubReward = (id: string) => rpc<void>('claim_club_reward', { p_id: id });
export const decideClubClaim = (id: string, ok: boolean) => rpc<void>('decide_club_claim', { p_id: id, p_ok: ok });

export const BADGES: [string, string][] = [['auto', 'Automática (según su plan)'], ['🛡️ Equipo PBL Sorteos', '🛡️ Equipo PBL Sorteos'], ['💎 Club+', '💎 Club+'], ['⭐ Pro', '⭐ Pro'],
  ['🏅 Fundador', '🏅 Fundador'], ['🤝 Colaborador', '🤝 Colaborador'], ['🧹 Moderación', '🧹 Moderación'], ['🎙 Árbitro', '🎙 Árbitro'], ['🧪 Tester', '🧪 Tester'],
  ['🎤 Embajador', '🎤 Embajador'], ['🏆 Campeón', '🏆 Campeón']];

export type TestDataStatus = { users: number; by_kind: Record<string, number>; clubs: number; raffles: number; posts: number; competitions: number; running: boolean;
  last: { users: number; clubs: number; ok: number; failed: number; by_action: Record<string, number>; errors: string[] } | null;
  people: (Author & { kind: 'normal' | 'problematico' | 'fraude' })[] };
export const ownerTestDataStatus = () => rpc<TestDataStatus>('owner_test_data_status');
export const ownerSeedTestData = (n: number) => rpc<TestDataStatus>('owner_seed_test_data', { p_n: n });
export const ownerDeleteTestData = () => rpc<{ deleted: number }>('owner_delete_test_data');
export const adminTestUserIds = () => rpc<Record<string, string>>('admin_test_user_ids');

export type Department = { code: string; name: string; descr: string; pending: number | null;
  members: (Author & { done30: number; coins30: number })[] };
export const staffDepartments = () => rpc<Department[]>('staff_departments');
export const ownerRewardRules = () => rpc<{ fn: string; label: string; coins: number }[]>('owner_reward_rules');
export const ownerSetReward = (fn: string, coins: number) => rpc<void>('owner_set_reward', { p_fn: fn, p_coins: coins });
export type Lead = { id: string; name: string; kind: string; city: string; province: string; contact: string; phone: string; email: string; web: string;
  status: string; next_action_at: string | null; next_action: string; notes: string; assigned: Author | null; updated_at: string;
  events: { at: string; body: string; status: string | null; who: Author | null }[] };
export const crmList = () => rpc<Lead[]>('crm_list');
export const crmSave = (p: Partial<Lead> & Record<string, unknown>) => rpc<string>('crm_save', { p });
export const crmAddNote = (id: string, body: string, status: string | null, next: string | null, nextAction: string | null) =>
  rpc<void>('crm_add_note', { p_id: id, p_body: body, p_status: status, p_next: next, p_next_action: nextAction });
export const crmDelete = (id: string) => rpc<void>('crm_delete', { p_id: id });
export const crmImportPlaces = (city: string) => rpc<number>('crm_import_places', { p_city: city });

export type Ad = { id: string; advertiser: string; title: string; body: string; image_url: string; link_url: string };
export const getAd = (placement: 'portada' | 'comunidad' | 'tv', city = '', province = '') => rpc<Ad | null>('get_ad', { p_placement: placement, p_city: city, p_province: province });
export const adClick = (id: string) => rpc<string | null>('ad_click', { p_id: id });
export const adRequestSubmit = (p: Record<string, unknown>) => rpc<void>('ad_request_submit', { p });
export type AdRequest = { id: string; company: string; contact: string; email: string; phone: string; web: string; sector: string; scope: string; city: string;
  province: string; spaces: string[]; budget: string; message: string; status: string; notes: string; created_at: string; ref_code?: string; is_test?: boolean };
export type AdCampaign = { id: string; request_id: string | null; advertiser: string; title: string; body: string; image_url: string; link_url: string;
  placement: string; province: string; city: string; starts_at: string; ends_at: string; active: boolean; impressions: number; clicks: number; amount_eur?: number; is_test?: boolean };
export const adsAdmin = () => rpc<{ requests: AdRequest[]; campaigns: AdCampaign[] }>('ads_admin');
export const adsSetRequest = (id: string, status: string, notes: string) => rpc<void>('ads_set_request', { p_id: id, p_status: status, p_notes: notes });
export const adsSaveCampaign = (p: Partial<AdCampaign>) => rpc<string>('ads_save_campaign', { p });
export const adsDeleteCampaign = (id: string) => rpc<void>('ads_delete_campaign', { p_id: id });

// ── Tarifas de publicidad, anuncios de prueba y borrado masivo (solo propietarias) ──
export type AdRate = { id: string; sort: number; name: string; descr: string; price: number; unit: 'mes' | 'sorteo' | 'temporada' | 'unico'; notes: string; active: boolean; space?: string };
export const ownerAdRates = () => rpc<AdRate[]>('owner_ad_rates');
export const ownerSaveAdRate = (p: Partial<AdRate>) => rpc<string>('owner_save_ad_rate', { p });
export const ownerDeleteAdRate = (id: string) => rpc<void>('owner_delete_ad_rate', { p_id: id });
export const ownerSeedDemoAds = () => rpc<number>('owner_seed_demo_ads');
export const ownerDeleteDemoAds = () => rpc<number>('owner_delete_demo_ads');
export type BulkKind = 'mensajes' | 'publicaciones' | 'comentarios' | 'notificaciones';
export type BulkItem = { id: string; text: string; who: string; at: string; test: boolean };
export const ownerBulkList = (kind: BulkKind, limit: number, onlyTest: boolean) => rpc<{ total: number; items: BulkItem[] }>('owner_bulk_list', { p_kind: kind, p_limit: limit, p_only_test: onlyTest });
export const ownerBulkDelete = (kind: BulkKind, ids: string[], all: boolean, onlyTest: boolean, confirm: string) =>
  rpc<number>('owner_bulk_delete', { p_kind: kind, p_ids: ids, p_all: all, p_only_test: onlyTest, p_confirm: confirm });
export const adPublicPrices = () => rpc<Record<string, number>>('ad_public_prices');

// ── 055: promociones, TV, calendario, comisiones, lanzamiento ──
export type PromoKind = 'match' | 'competition' | 'event' | 'raffle';
export type CoinPrices = { lista: Record<PromoKind, number>; tv: Record<PromoKind, number>; tv_ad: number };
export const coinPrices = () => rpc<CoinPrices>('coin_prices');
export const promoteItem = (kind: PromoKind, id: string, days: number, where: 'lista' | 'tv') =>
  rpc<{ cost: number; until: string }>('promote_item', { p_kind: kind, p_id: id, p_days: days, p_where: where });
export type PromotedItem = { kind: PromoKind; id: string; title: string; at: string | null; city: string; province: string; extra: string; url: string; slots: number | null; taken: number | null; image: string | null };
export type TvAd = { id: string; title: string; body: string; image: string | null; link: string; org: string; org_id: string; logo: string | null };
export const promoted = (where: 'lista' | 'tv', province = '') => rpc<{ items: PromotedItem[]; ads: TvAd[] }>('promoted', { p_where: where, p_province: province });
export const tvAdCreate = (org: string, p: { title: string; body: string; image_path?: string | null; link?: string }, days: number) =>
  rpc<string>('tv_ad_create', { p_org: org, p, p_days: days });
export type CalItem = { kind: 'match' | 'event' | 'competition' | 'raffle' | 'booking' | 'session' | 'list'; id: string; title: string; at: string; minutes: number;
  place?: string; sport?: string; capacity?: number | null; taken?: number | null; role?: string; org?: string; url?: string };
export const myCalendar = (from: string, days: number) => rpc<CalItem[]>('my_calendar', { p_from: from, p_days: days });
export const orgCalendar = (org: string, from: string, days: number) => rpc<CalItem[]>('org_calendar', { p_org: org, p_from: from, p_days: days });
export type Affiliate = { code: string; rates: { plan: number; coins: number; ads: number; months: number; min_payout: number }; referred: number; pending: number; paid: number;
  items: { source: string; note: string; amount: number; status: string; at: string }[] };
export const myAffiliate = () => rpc<Affiliate>('my_affiliate');
export const ownerAffiliates = () => rpc<{ user: Author; email: string; pending: number | null; paid: number | null; n: number }[]>('owner_affiliates');
export const ownerPayAffiliate = (user: string) => rpc<number>('owner_pay_affiliate', { p_user: user });
export const ownerLaunchCleanup = (confirm: string) => rpc<{ users: number; notifications: number; ads: number; flags: number }>('owner_launch_cleanup', { p_confirm: confirm });
export const trainersDirectory = (sport: string, province: string) => rpc<{ id: string; slug: string | null; name: string; logo: string | null; city: string; province: string;
  specialties: string[]; credentials: string; description: string; classes: number }[]>('trainers_directory', { p_sport: sport, p_province: province });
export const setOrgProfileType = (org: string, type: 'club' | 'entrenador', specialties: string[], credentials: string) =>
  rpc<void>('set_org_profile_type', { p_org: org, p_type: type, p_specialties: specialties, p_credentials: credentials });
export const orgProfileType = (org: string) => rpc<{ type: 'club' | 'entrenador'; specialties: string[]; credentials: string }>('org_profile_type', { p_org: org });

// ── 056: entrenadores personales ──
export type TrainerSettings = { show_availability: boolean; session_minutes: number; session_price: number; welcome: string };
export type TrainerClientRow = { id: string; name: string; email: string; phone: string; goal: string; status: 'activo' | 'pausado' | 'baja'; linked: boolean; user: Author | null;
  join_code: string; last_checkin: string | null; checkins_7d: number; owed: number; notified: boolean; sessions_left: number; next_session: string | null; badges: number };
export type TrainerDash = { limit: number | null; settings: TrainerSettings; slots: { id: string; weekday: number; starts: string; ends: string }[];
  pay: Record<string, string>; clients: TrainerClientRow[]; requests: number; to_confirm: number; owed: number; month_income: number };
export type TPlan = { id: string; kind: 'entreno' | 'alimentacion' | 'habitos' | 'reto' | 'otro'; title: string; content: string; starts_on: string; ends_on: string | null;
  daily: boolean; active: boolean; done_today: boolean; done_30: number };
export type TCharge = { id: string; concept: string; amount: number; sessions: number; due_on: string | null; status: 'pendiente' | 'avisado' | 'pagado' | 'anulado'; method: string; code: string; at: string; paid_at: string | null };
export type TSession = { id: string; title: string; starts_at: string; minutes: number; place: string; status: 'solicitada' | 'confirmada' | 'hecha' | 'cancelada' | 'bloqueo'; note: string;
  by_client: boolean; client_id?: string | null; client?: string | null; phone?: string | null };
export type ClientBundle = {
  client: { id: string; name: string; email: string; phone: string; goal: string; status: string; join_code?: string; private_notes?: string; user: Author | null; created_at: string };
  trainer: { id: string; name: string; logo: string | null; slug: string | null; settings: TrainerSettings; phone?: string | null };
  pay?: Record<string, string> | null;
  notes: { id: string; body: string; shared: boolean; at: string }[];
  metrics: { id: string; day: string; metric: string; value: number; unit: string; by_client: boolean }[];
  plans: TPlan[];
  checkins: { day: string; plan_id: string | null; done: boolean; energy: number | null; sleep: number | null; mood: number | null; note: string }[];
  badges: { icon: string; name: string; reason: string; at: string }[];
  charges: TCharge[]; sessions: TSession[]; sessions_left: number };
export const createTrainerProfile = (name: string, specialties: string[], city: string, province: string) =>
  rpc<string>('create_trainer_profile', { p_name: name, p_specialties: specialties, p_city: city, p_province: province });
export const trainerDashboard = (org: string) => rpc<TrainerDash>('trainer_dashboard', { p_org: org });
export const trainerSaveClient = (org: string, p: Record<string, unknown>) => rpc<string>('trainer_save_client', { p_org: org, p });
export const trainerClientDetail = (client: string) => rpc<ClientBundle>('trainer_client_detail', { p_client: client });
export const trainerAddNote = (client: string, body: string, shared: boolean) => rpc<void>('trainer_add_note', { p_client: client, p_body: body, p_shared: shared });
export const trainerDeleteItem = (table: 'trainer_notes' | 'trainer_metrics' | 'trainer_plans' | 'trainer_badges', id: string) => rpc<void>('trainer_delete_item', { p_table: table, p_id: id });
export const trainerAddMetric = (client: string, day: string, metric: string, value: number, unit: string) =>
  rpc<void>('trainer_add_metric', { p_client: client, p_day: day, p_metric: metric, p_value: value, p_unit: unit });
export const trainerSavePlan = (client: string, p: Partial<TPlan>) => rpc<string>('trainer_save_plan', { p_client: client, p });
export const trainerGiveBadge = (client: string, icon: string, name: string, reason: string) => rpc<void>('trainer_give_badge', { p_client: client, p_icon: icon, p_name: name, p_reason: reason });
export const trainerSaveCharge = (client: string, p: Record<string, unknown>) => rpc<string>('trainer_save_charge', { p_client: client, p });
export const trainerSetCharge = (id: string, status: 'pendiente' | 'pagado' | 'anulado', method = '') => rpc<void>('trainer_set_charge', { p_id: id, p_status: status, p_method: method });
export const trainerSaveSession = (org: string, p: Record<string, unknown>) => rpc<string>('trainer_save_session', { p_org: org, p });
export const trainerSessionsRange = (org: string, from: string, days: number) => rpc<TSession[]>('trainer_sessions_range', { p_org: org, p_from: from, p_days: days });
export const trainerSaveSettings = (org: string, p: TrainerSettings, slots: { weekday: number; starts: string; ends: string }[]) =>
  rpc<void>('trainer_save_settings', { p_org: org, p, p_slots: slots });
export const trainerEmail = (client: string, subject: string, body: string) => rpc<void>('trainer_email', { p_client: client, p_subject: subject, p_body: body });
export const clientJoin = (code: string) => rpc<string>('client_join', { p_code: code });
export const myTrainers = () => rpc<ClientBundle[]>('my_trainers');
export const clientCheckin = (client: string, p: Record<string, unknown>) => rpc<void>('client_checkin', { p_client: client, p });
export const clientAddMetric = (client: string, metric: string, value: number, unit: string) => rpc<void>('client_add_metric', { p_client: client, p_metric: metric, p_value: value, p_unit: unit });
export const clientMarkPaid = (charge: string, method: string) => rpc<void>('client_mark_paid', { p_charge: charge, p_method: method });
export const trainerAvailability = (org: string, from: string, days: number) => rpc<{ at: string }[]>('trainer_availability', { p_org: org, p_from: from, p_days: days });
export const clientRequestSession = (client: string, at: string, note: string) => rpc<string>('client_request_session', { p_client: client, p_at: at, p_note: note });
export const clientCancelSession = (id: string) => rpc<void>('client_cancel_session', { p_id: id });

// ---- 059: control, suspensiones, directorio, opiniones, contactos y gráficos ----
export interface MyStatus { suspended: boolean; until: string | null; forever: boolean; reason: string | null; coins_frozen: boolean }
export const myStatus = () => rpc<MyStatus | null>('my_status');
export interface SuspendedUser { user: Author | null; email: string | null; until: string | null; forever: boolean; reason: string; test: boolean }
export const adminSuspendedUsers = () => rpc<SuspendedUser[]>('admin_suspended_users');
export const createTrainerSpace = (p: { name: string; specialties: string[]; city: string; province: string; radius_km: number; lat?: number | null; lon?: number | null; credentials?: string; description?: string }) =>
  rpc<string>('create_trainer_space', { p });
export const setOrgArea = (org: string, p: { radius_km?: number; lat?: number | null; lon?: number | null; specialties?: string[] }) => rpc<void>('set_org_area', { p_org: org, p });
export interface DirClub { id: string; slug: string; name: string; logo: string | null; type: 'club' | 'entrenador'; city: string; province: string; specialties: string[];
  description: string; radius_km: number; followers: number; classes: number; facilities: number; dist: number | null }
export const orgDirectory = (p: { type?: string; q?: string; province?: string; sport?: string; lat?: number | null; lon?: number | null }) => rpc<DirClub[]>('org_directory', { p });
export const trainerJoinCode = (org: string, renew = false) => rpc<string>('trainer_join_code', { p_org: org, p_new: renew });
export const hideClubCharge = (org: string, code: string) => rpc<void>('hide_club_charge', { p_org: org, p_code: code });
export type FeedbackKind = 'opinion' | 'idea' | 'error' | 'otro';
export interface Feedback { id: string; kind: FeedbackKind; rating: number | null; body: string; page?: string; status: 'nuevo' | 'leido' | 'hecho' | 'descartado'; reply: string; created_at: string; user?: Author | null }
export const submitFeedback = (p: { kind: FeedbackKind; rating?: number | null; body: string; page?: string }) => rpc<void>('submit_feedback', { p });
export const myFeedback = () => rpc<Feedback[]>('my_feedback');
export const ownerFeedback = () => rpc<Feedback[]>('owner_feedback');
export const ownerSetFeedback = (id: string, status: string, reply: string | null = null) => rpc<void>('owner_set_feedback', { p_id: id, p_status: status, p_reply: reply });
export interface TimeSeries { from: string; days: number; series: Record<string, number[]>; totals: Record<string, number>;
  provinces: { k: string; n: number }[]; sports: { k: string; n: number }[] }
export const ownerTimeseries = (days: number) => rpc<TimeSeries>('owner_timeseries', { p_days: days });
export const claimCoinOrder = (id: string) => rpc<void>('claim_coin_order', { p_id: id });
/** Coordenadas de una localidad española (OpenStreetMap). Si no se encuentra, null. */
export async function geocodeCity(city: string, province: string): Promise<{ lat: number; lon: number } | null> {
  if (!city.trim()) return null;
  try {
    const u = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=es&city=${encodeURIComponent(city)}&state=${encodeURIComponent(province)}`;
    const r = await fetch(u, { headers: { 'Accept-Language': 'es' } });
    const j = (await r.json()) as { lat: string; lon: string }[];
    return j[0] ? { lat: Number(j[0].lat), lon: Number(j[0].lon) } : null;
  } catch { return null; }
}
