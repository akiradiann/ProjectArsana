const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface Attachment {
  id: number;
  originalName: string;
  mimeType: string;
  size: number;
  previewPath?: string;
}

export interface Invitation {
  id: number;
  eventDate: string;
  eventTime?: string;
  location: string;
  notes?: string;
}

export interface ActionItem {
  id: number;
  dueDate: string;
  isCompleted?: boolean;
}

export interface Letter {
  id: number;
  type: 'masuk' | 'keluar';
  no: string;
  letterNumber: string;
  letterDate: string;
  dateReceived?: string;
  dateCreated?: string;
  nature: string;
  summary: string;
  from: string;
  to: string;
  handler: string;
  note?: string;
  disposition?: string;
  securityClass?: string;
  classificationCode?: string;
  serialNumber?: string;
  
  invitation?: Invitation;
  actionItem?: ActionItem;
  attachments?: Attachment[];
  
  createdAt: string;
  updatedAt: string;
}

export interface CreateLetterDTO {
  type: 'masuk' | 'keluar';
  letterNumber: string;
  letterDate: string; // ISO date string
  dateReceived?: string;
  dateCreated?: string;
  nature: string;
  summary: string;
  from: string;
  to: string;
  handler: string;
  note?: string;
  disposition?: string;
  securityClass?: string;
  classificationCode?: string;
  serialNumber?: string;
  
  isInvitation?: boolean;
  isActionItem?: boolean;
}

export interface CreateInvitationDTO {
  eventDate: string;
  eventTime?: string;
  location: string;
  notes?: string;
}

export interface CreateActionItemDTO {
  dueDate: string;
}

export interface LettersResponse {
  success: boolean;
  data: {
    letters: Letter[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
}

export interface LetterDetailResponse {
  success: boolean;
  data: {
    letter: Letter;
  };
}

export interface LetterQueryParams {
  type?: 'masuk' | 'keluar';
  page?: number;
  limit?: number;
  search?: string;
  nature?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface DashboardStats {
  counts: {
    incoming: number;
    incomingToday: number;
    outgoing: number;
    outgoingToday: number;
    pendingActions: number;
  };
  recentLetters: Letter[];
  upcomingAgenda: {
    id: number;
    eventDate: string;
    eventTime?: string;
    location: string;
    notes?: string;
    letter: {
      id: number;
      letterNumber: string;
      summary: string;
    };
  }[];
}

export interface DashboardStatsResponse {
  success: boolean;
  data: DashboardStats;
}

class LetterService {
  private baseUrl = `${API_BASE_URL}/api/letters`;

  /**
   * Get dashboard statistics
   */
  async getDashboardStats(): Promise<DashboardStatsResponse> {
    const response = await fetch(`${this.baseUrl}/dashboard/stats`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to fetch dashboard stats');
    }

    return response.json();
  }

  /**
   * Get monthly statistics
   */
  async getMonthlyStats(year?: number): Promise<{ success: boolean; data: { month: string; masuk: number; undangan: number; keluar: number }[] }> {
    const url = year ? `${this.baseUrl}/stats/monthly?year=${year}` : `${this.baseUrl}/stats/monthly`;
    const response = await fetch(url, {
      credentials: 'include',
    });

    if (!response.ok) {
        throw new Error('Failed to fetch monthly stats');
    }

    return response.json();
  }

  /**
   * Create new letter with optional relations and attachments
   */
  async createLetter(
    letter: CreateLetterDTO,
    invitation?: CreateInvitationDTO,
    actionItem?: CreateActionItemDTO,
    files?: File[]
  ): Promise<LetterDetailResponse> {
    const formData = new FormData();
    
    formData.append('letter', JSON.stringify(letter));
    if (invitation) formData.append('invitation', JSON.stringify(invitation));
    if (actionItem) formData.append('actionItem', JSON.stringify(actionItem));
    
    if (files) {
      files.forEach(file => {
        formData.append('files', file);
      });
    }

    const response = await fetch(this.baseUrl, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create letter');
    }

    return response.json();
  }

  /**
   * Get letters with pagination and filtering
   */
  async getLetters(params?: LetterQueryParams): Promise<LettersResponse> {
    const searchParams = new URLSearchParams();
    if (params) {
      if (params.type) searchParams.append('type', params.type);
      if (params.page) searchParams.append('page', params.page.toString());
      if (params.limit) searchParams.append('limit', params.limit.toString());
      if (params.search) searchParams.append('search', params.search);
      if (params.nature) searchParams.append('nature', params.nature);
      if (params.dateFrom) searchParams.append('dateFrom', params.dateFrom);
      if (params.dateTo) searchParams.append('dateTo', params.dateTo);
    }

    const response = await fetch(`${this.baseUrl}?${searchParams.toString()}`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to fetch letters');
    }

    return response.json();
  }

  /**
   * Get filtered letters (alias for convenience)
   */
  async getFilteredLetters(type: 'masuk' | 'keluar', params?: Omit<LetterQueryParams, 'type'>): Promise<LettersResponse> {
    return this.getLetters({ ...params, type });
  }

  /**
   * Get single letter details
   */
  async getLetterById(id: number): Promise<LetterDetailResponse> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to fetch letter details');
    }

    return response.json();
  }

  /**
   * Update letter
   */
  async updateLetter(
    id: number,
    letter: Partial<CreateLetterDTO>,
    invitation?: CreateInvitationDTO,
    actionItem?: CreateActionItemDTO,
    files?: File[]
  ): Promise<LetterDetailResponse> {
    const formData = new FormData();
    
    formData.append('letter', JSON.stringify(letter));
    if (invitation) formData.append('invitation', JSON.stringify(invitation));
    if (actionItem) formData.append('actionItem', JSON.stringify(actionItem));
    
    if (files) {
      files.forEach(file => {
        formData.append('files', file);
      });
    }

    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: 'PUT',
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update letter');
    }

    return response.json();
  }

  /**
   * Delete letter
   */
  async deleteLetter(id: number): Promise<void> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to delete letter');
    }
  }

  /**
  * Mark action item as completed
  */
  async completeActionItem(id: number): Promise<void> {
    const response = await fetch(`${this.baseUrl}/${id}/complete-action`, {
      method: 'POST',
      credentials: 'include',
    });

    if (!response.ok) {
        throw new Error('Failed to complete action item');
    }
  }

  /**
   * Get download URL for attachment
   */
  getAttachmentDownloadUrl(letterId: number, attachmentId: number): string {
    return `${this.baseUrl}/${letterId}/download/${attachmentId}`;
  }
}

export const letterService = new LetterService();
