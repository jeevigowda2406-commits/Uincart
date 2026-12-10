export function getAuthErrorMessage(error, fallbackMessage) {
  const response = error?.response;

  if (!response) {
    return 'Unable to reach UniCart. Check that the backend is running and try again.';
  }

  if (response.status >= 500) {
    return 'UniCart is temporarily unavailable. Please try again later.';
  }

  return response.data?.message || fallbackMessage;
}
