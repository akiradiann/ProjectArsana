const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  color: string;
  resourceId: number;
  eventType: 'INVITATION' | 'ACTION';
  extendedProps?: Record<string, unknown>;
}

class CalendarService {
  private baseUrl = `${API_BASE_URL}/api/calendar`;

  async getEvents(start: Date, end: Date): Promise<CalendarEvent[]> {
    const params = new URLSearchParams({
      start: start.toISOString(),
      end: end.toISOString(),
    });
    
    const response = await fetch(`${this.baseUrl}/events?${params}`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to fetch calendar events');
    }

    const data = await response.json();
    return data.data;
  }
}

export const calendarService = new CalendarService();
