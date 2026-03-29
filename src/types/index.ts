// ─── Domain types matching the Supabase schema ──────────────

export type DonationStatus =
  | 'available'
  | 'partially_allocated'
  | 'fully_allocated'
  | 'distributed'
  | 'expired'
  | 'wasted';

export type DemandStatus =
  | 'open'
  | 'partially_fulfilled'
  | 'fulfilled'
  | 'cancelled';

export type DeliveryStatus = 'pending' | 'in_transit' | 'delivered' | 'failed';
export type DistributionStatus = 'draft' | 'running' | 'completed' | 'cancelled';

export interface ItemCategory {
  id: string;
  name: string;
  unit: string;
  default_perishability_days: number;
  icon: string;
}

export interface Donor {
  id: string;
  name: string;
  contact_email: string | null;
  donor_type: 'individual' | 'business' | 'organization';
}

export interface Donation {
  id: string;
  donor_id: string | null;
  category_id: string | null;
  item_name: string;
  quantity: number;
  unit: string;
  estimated_value_usd: number;
  perishability_days: number;
  received_at: string;
  expires_at: string;
  pickup_address: string | null;
  pickup_lat: number | null;
  pickup_lng: number | null;
  status: DonationStatus;
  quantity_allocated: number;
  quantity_remaining: number;
  notes: string | null;
  created_at: string;
  // joined
  donors?: Donor | null;
  item_categories?: ItemCategory | null;
}

export interface Recipient {
  id: string;
  name: string;
  contact_name: string | null;
  contact_phone: string | null;
  address: string;
  location_lat: number | null;
  location_lng: number | null;
  neighborhood: string | null;
  household_size: number;
  has_children: boolean;
  has_elderly: boolean;
  has_medical_needs: boolean;
  dietary_restrictions: string[];
  vulnerability_score: number;
  is_active: boolean;
  last_served_at: string | null;
  total_distributions: number;
  notes: string | null;
}

export interface DemandRequest {
  id: string;
  recipient_id: string;
  category_id: string | null;
  item_name: string;
  quantity_needed: number;
  unit: string;
  urgency: 1 | 2 | 3 | 4 | 5;
  urgency_reason: string | null;
  status: DemandStatus;
  quantity_fulfilled: number;
  quantity_remaining: number;
  requested_at: string;
  needed_by: string | null;
  notes: string | null;
  // joined
  recipients?: Recipient | null;
  item_categories?: ItemCategory | null;
}

export interface Allocation {
  id: string;
  distribution_event_id: string;
  donation_id: string;
  demand_request_id: string;
  allocated_quantity: number;
  unit: string;
  score_total: number;
  score_urgency: number;
  score_perishability: number;
  score_distance: number;
  score_demand_gap: number;
  score_vulnerability: number;
  estimated_distance_km: number;
  delivery_status: DeliveryStatus;
  delivered_at: string | null;
  created_at: string;
  // joined
  donations?: Pick<Donation, 'item_name' | 'unit' | 'expires_at' | 'perishability_days'> | null;
  demand_requests?: {
    item_name: string;
    urgency: number;
    urgency_reason: string | null;
    recipients?: Pick<Recipient, 'name' | 'address' | 'household_size' | 'neighborhood'> | null;
  } | null;
  distribution_events?: Pick<DistributionEvent, 'name' | 'run_at' | 'efficiency_score'> | null;
}

export interface DistributionEvent {
  id: string;
  name: string;
  total_items_distributed: number;
  total_allocations: number;
  unique_recipients_served: number;
  estimated_people_served: number;
  estimated_value_usd: number;
  waste_prevented_lbs: number;
  efficiency_score: number;
  status: DistributionStatus;
  run_at: string | null;
  completed_at: string | null;
  algorithm_version: string;
  notes: string | null;
  created_at: string;
}

export interface AnalyticsSummary {
  total_donations_received: number;
  total_items_received: number;
  total_value_received_usd: number;
  total_items_distributed: number;
  total_people_served: number;
  total_distributions_run: number;
  total_waste_prevented_units: number;
  average_efficiency_score: number;
  average_match_score: number;
  waste_rate_percent: number;
  total_allocations: number;
}

export interface TimelinePoint {
  date: string;
  items_distributed: number;
  people_served: number;
  efficiency_score: number;
}

export interface NeighborhoodPoint {
  name: string;
  people: number;
}
