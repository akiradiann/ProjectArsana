'use client';

import useSWR from 'swr';
import { letterService, LetterQueryParams } from './letterService';

// Fetcher wrapper that uses letterService instead of raw fetch
const fetcher = async (url: string) => {
    // This is a bit of a hack since letterService methods are typed specifically
    // We map keys to service calls
    return null;
}

export function useLetters(params: LetterQueryParams) {
  const queryFn = () => letterService.getLetters(params);
  const { data, error, isLoading, mutate } = useSWR(
    ['/api/letters', JSON.stringify(params)], 
    queryFn
  );

  return {
    letters: data?.data.letters || [],
    pagination: data?.data.pagination,
    isLoading,
    isError: error,
    mutate
  };
}

export function useLetter(id: number) {
  const queryFn = () => letterService.getLetterById(id);
  const { data, error, isLoading, mutate } = useSWR(
    id ? `/api/letters/${id}` : null,
    queryFn
  );

  return {
    letter: data?.data.letter,
    isLoading,
    isError: error,
    mutate
  };
}

export function useDashboardStats() {
  const queryFn = () => letterService.getDashboardStats();
  const { data, error, isLoading, mutate } = useSWR(
    '/api/letters/dashboard/stats',
    queryFn
  );

  return {
    stats: data?.data,
    isLoading,
    isError: error,
    mutate
  };
}

export function useMonthlyStats(year: number) {
  const queryFn = () => letterService.getMonthlyStats(year);
  const { data, error, isLoading, mutate } = useSWR(
    `/api/letters/stats/monthly?year=${year}`,
    queryFn
  );

  return {
    data: data?.data || [],
    isLoading,
    isError: error,
    mutate
  };
}
