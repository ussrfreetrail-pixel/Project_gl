/**
 * Async, side-effect-only logger.
 * Accepts a fixed event name only — never user input, emails, phones, tokens or passwords.
 */
export function logEvent(eventName: string): void {
  void Promise.resolve().then(() => {
    if (__DEV__) {
      console.log('[CampusGuide]', eventName);
    }
  });
}
