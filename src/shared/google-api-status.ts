type RawGoogleApiStatusResponse = {
  status: string;
  error_message?: string;
};

const SUCCESSFUL_STATUSES = new Set(['OK', 'ZERO_RESULTS']);

export class GoogleApiStatus {
  public static assertSuccessful(apiName: string, response: RawGoogleApiStatusResponse): void {
    if (SUCCESSFUL_STATUSES.has(response.status)) {
      return;
    }
    const details = response.error_message === undefined ? '' : `: ${response.error_message}`;
    throw new Error(`Google ${apiName} API returned status ${response.status}${details}`);
  }
}
