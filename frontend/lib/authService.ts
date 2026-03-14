const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface User {
  id: number;
  username: string;
  name: string;
  role: 'ADMIN' | 'SEKRE' | 'STAF';
  createdAt: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data?: {
    user: User;
  };
}

export interface CheckAuthResponse {
  success: boolean;
  data: {
    authenticated: boolean;
    user?: User;
  };
}

class AuthService {
  private baseUrl = `${API_BASE_URL}/api/auth`;

  /**
   * Login user
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await fetch(`${this.baseUrl}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Important: send cookies
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Login failed');
    }

    return response.json();
  }

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    const response = await fetch(`${this.baseUrl}/logout`, {
      method: 'POST',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Logout failed');
    }
  }

  /**
   * Get current user
   */
  async getCurrentUser(): Promise<User> {
    const response = await fetch(`${this.baseUrl}/me`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to get current user');
    }

    const data: AuthResponse = await response.json();
    if (!data.data?.user) {
      throw new Error('User not found');
    }

    return data.data.user;
  }

  /**
   * Check if user is authenticated
   */
  async checkAuth(): Promise<CheckAuthResponse> {
    const response = await fetch(`${this.baseUrl}/check`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to check authentication');
    }

    return response.json();
  }
}

export const authService = new AuthService();
