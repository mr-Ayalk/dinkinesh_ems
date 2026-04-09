// Real API service adapter for backend integration
import type {
  User,
  Event,
  EventDetailResponse,
  Category,
  TicketReservation,
  DigitalTicket,
  EventReview,
  SavedEvent,
  OrganizerDashboard,
  StaffMember,
  EventStats,
  FeaturedBanner,
  TicketType,
  EventSchedule,
  EventVenue,
  OrganizerProfile,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('authToken');
}

async function handleResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: any;

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const errorMessage = data?.error || data?.message || response.statusText;
    throw new Error(errorMessage || 'API request failed');
  }

  return data as T;
}

async function request<T>(path: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  const token = auth ? getAuthToken() : null;
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  return handleResponse<T>(response);
}

async function apiGet<T>(path: string, auth = false): Promise<T> {
  return request<T>(path, { method: 'GET' }, auth);
}

async function apiPost<T>(path: string, body: any, auth = false): Promise<T> {
  return request<T>(path, { method: 'POST', body: JSON.stringify(body) }, auth);
}

async function apiPatch<T>(path: string, body: any, auth = false): Promise<T> {
  return request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }, auth);
}

async function apiDelete<T>(path: string, auth = false): Promise<T> {
  return request<T>(path, { method: 'DELETE' }, auth);
}

function saveAuthToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('authToken', token);
  }
}

function clearAuthToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('authToken');
  }
}

export const mockCategories: Category[] = [
  { id: '1', name: 'Technology', slug: 'technology', is_active: true },
  { id: '2', name: 'Music', slug: 'music', is_active: true },
  { id: '3', name: 'Art & Culture', slug: 'art-culture', is_active: true },
  { id: '4', name: 'Sports', slug: 'sports', is_active: true },
  { id: '5', name: 'Education', slug: 'education', is_active: true },
  { id: '6', name: 'Business', slug: 'business', is_active: true },
];

class MockAPI {
  async register(data: { email: string; password: string; first_name: string; last_name: string; phone_number?: string; otp_code?: string }) {
    const { otp_code, ...payload } = data;
    const registerResponse = await apiPost<{ message: string }>('/api/auth/register', payload, false);

    if (otp_code) {
      const verifyResponse = await apiPost<{ token: string; user: User }>('/api/auth/verify-otp', {
        email: data.email,
        code: otp_code,
        purpose: 'signup',
      }, false);

      saveAuthToken(verifyResponse.token);
      const user = await this.getMe();
      return { token: verifyResponse.token, user };
    }

    return registerResponse;
  }

  async login(email: string, password: string) {
    const response = await apiPost<{ token: string; user: User }>('/api/auth/login', { email, password }, false);
    saveAuthToken(response.token);
    return response;
  }

  async logout() {
    await apiPost('/api/auth/logout', {}, true);
    clearAuthToken();
  }

  async getMe() {
    return apiGet<User>('/api/auth/me', true);
  }

  async getFeaturedEvents() {
    return apiGet<Event[]>('/api/events/featured');
  }

  async getTrendingEvents() {
    return apiGet<Event[]>('/api/events/trending');
  }

  async getEvents() {
    const data = await apiGet<{ events: Event[] }>('/api/events');
    return data.events || (data as unknown as Event[]);
  }

  async getEventById(eventId: string): Promise<EventDetailResponse> {
    return apiGet<EventDetailResponse>(`/api/events/${eventId}`);
  }

  async getCategories() {
    return apiGet<Category[]>('/api/categories');
  }

  async saveTicket(eventId: string, ticketTypeId: string, quantity: number): Promise<TicketReservation> {
    return apiPost<TicketReservation>('/api/tickets/reservations', { event_id: eventId, ticket_type_id: ticketTypeId, quantity }, true);
  }

  async getSavedTickets(): Promise<TicketReservation[]> {
    return apiGet<TicketReservation[]>('/api/tickets/reservations/list', true);
  }

  async updateSavedTicket(id: string, quantity: number) {
    return apiPatch<{ success: boolean }>(`/api/tickets/reservations/${id}`, { quantity }, true);
  }

  async deleteSavedTicket(id: string) {
    return apiDelete<{ success: boolean }>(`/api/tickets/reservations/${id}`, true);
  }

  async createCheckout(reservationIds: string[]) {
    const response = await apiPost<{ checkout_url: string; order_id: string; tx_ref: string }>('/api/orders/checkout', { reservation_ids: reservationIds }, true);
    return { checkout_id: response.tx_ref, checkout_url: response.checkout_url, order_id: response.order_id, tx_ref: response.tx_ref };
  }

  async confirmPayment(checkoutId: string) {
    return apiPost('/api/orders/verify', { tx_ref: checkoutId }, true);
  }

  async getTickets(): Promise<DigitalTicket[]> {
    return apiGet<DigitalTicket[]>('/api/tickets', true);
  }

  async getTicketById(ticketId: string) {
    return apiGet<DigitalTicket>(`/api/tickets/${ticketId}`, true);
  }

  async getEventReviews(eventId: string): Promise<EventReview[]> {
    return apiGet<EventReview[]>(`/api/events/${eventId}/reviews`);
  }

  async createEventReview(eventId: string, rating: number, review_text: string) {
    return apiPost(`/api/events/${eventId}/reviews`, { rating, review_text }, true);
  }

  async getOrganizerDashboard(): Promise<OrganizerDashboard> {
    return apiGet<OrganizerDashboard>('/api/organizer/dashboard', true);
  }

  async getOrganizerEvents() {
    return apiGet<Event[]>('/api/organizer/events', true);
  }

  async createEvent(eventData: any) {
    return apiPost('/api/events', eventData, true);
  }

  async updateEvent(eventId: string, eventData: any) {
    return apiPatch(`/api/events/${eventId}`, eventData, true);
  }

  async getEventStats(eventId: string): Promise<EventStats> {
    return apiGet<EventStats>(`/api/events/${eventId}/stats`, true);
  }

  async getRevenue() {
    return apiGet('/api/organizer/revenue', true);
  }

  async getStaff(): Promise<StaffMember[]> {
    return apiGet<StaffMember[]>('/api/staff', true);
  }

  async createStaff(staffData: any) {
    const staff = await apiPost<StaffMember>('/api/staff', staffData, true);
    return { success: true, staff };
  }

  async updateStaff(staffId: string, staffData: any) {
    return apiPatch<StaffMember>(`/api/staff/${staffId}`, staffData, true);
  }

  async deleteStaff(staffId: string) {
    return apiDelete<{ success: boolean }>(`/api/staff/${staffId}`, true);
  }

  async scanTicket(qr_code: string) {
    return apiPost('/api/scanner/scan', { qr_code, event_id: '1' }, true);
  }

  async getEventStatsForSecurity(eventId: string) {
    return apiGet(`/api/scanner/event/${eventId}/stats`, true);
  }

  async updateProfile(data: any) {
    const user = await apiPatch<User>('/api/profile', data, true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user));
    }
    return user;
  }

  async updateTheme(theme: string) {
    return this.updateProfile({ theme_preference: theme });
  }

  async updateLanguage(language: string) {
    return this.updateProfile({ default_language: language });
  }

  async getSavedEvents(): Promise<SavedEvent[]> {
    return apiGet<SavedEvent[]>('/api/profile/saved-events', true);
  }

  async saveEvent(eventId: string): Promise<SavedEvent> {
    return apiPost<SavedEvent>(`/api/profile/saved-events/${eventId}`, {}, true);
  }

  async unsaveEvent(eventId: string) {
    return apiDelete<{ success: boolean }>(`/api/profile/saved-events/${eventId}`, true);
  }

  async getNotifications() {
    return apiGet('/api/profile/notifications', true);
  }

  async registerOrganizer(data: any) {
    const response = await apiPost<{ user: User; organizer_profile: OrganizerProfile; token: string }>('/api/organizer/register', data, false);
    saveAuthToken(response.token);
    return response;
  }

  async getAdminStats() {
    return apiGet('/api/admin/stats', true);
  }

  async getPendingOrganizers() {
    return apiGet('/api/admin/organizers/pending', true);
  }

  async approveOrganizer(organizerId: string) {
    return apiPatch(`/api/admin/organizers/${organizerId}/approve`, { status: 'approved' }, true);
  }

  async rejectOrganizer(organizerId: string, reason?: string) {
    return apiPatch(`/api/admin/organizers/${organizerId}/approve`, { status: 'rejected' }, true);
  }

  async getRecentEvents(limit: number = 10) {
    const data = await apiGet<{ events: Event[] }>('/api/admin/events?page=1&limit=' + limit, true);
    return data.events || [];
  }

  async getAllUsers(page: number = 1, limit: number = 20) {
    return apiGet<{ users: User[] }>(`/api/admin/users?page=${page}&limit=${limit}`, true);
  }
}

export const mockApi = new MockAPI();
