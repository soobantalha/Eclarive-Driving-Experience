export const ALLOWED_ANALYTICS_EVENTS = [
  'visitor_started_game',
  'gameplay_started',
  'gameplay_ended',
  'game_paused',
  'game_resumed',
  'vehicle_selected',
  'vehicle_changed',
  'game_mode_selected',
  'mission_started',
  'mission_completed',
  'scenic_location_discovered',
  'achievement_unlocked',
  'new_record_achieved',
  'region_entered',
  'destination_reached',
] as const;

export type AnalyticsEventName = (typeof ALLOWED_ANALYTICS_EVENTS)[number];

export type AnalyticsOperation =
  | 'visitor_upsert'
  | 'session_start'
  | 'session_update'
  | 'session_end'
  | 'event_batch'
  | 'delete_visitor';

export interface AnalyticsEventItem {
  event_id: string;
  visitor_id: string;
  session_id: string;
  event_timestamp_utc: string;
  event_name: AnalyticsEventName;
  game_mode: string;
  vehicle: string;
  environment: string;
  distance_km: number;
  active_seconds: number;
  event_metadata: string;
}

export interface AnalyticsPayload {
  operation: AnalyticsOperation;
  visitor_id: string;
  display_name?: string;
  session_id?: string;
  timestamp_utc?: string;
  session_started_utc?: string;
  session_ended_utc?: string;
  last_played_utc?: string;
  active_site_seconds?: number;
  active_game_seconds?: number;
  distance_km?: number;
  score?: number;
  game_mode?: string;
  vehicle?: string;
  favourite_vehicle?: string;
  cars_vs_motorcycles?: string;
  environment?: string;
  last_activity?: string;
  levels_completed?: number;
  missions_completed?: number;
  achievements_earned?: number;
  session_status?: 'active' | 'completed' | 'ended';
  consent_version?: string;
  events?: AnalyticsEventItem[];
}
