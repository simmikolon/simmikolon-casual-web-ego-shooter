// Vollbild an und aus: Taste F, die Zeile in den Einstellungen, der Knopf der Touch-Steuerung.

/** Bis dahin (performance.now) gilt ein Wunsch, den der Browser abgelehnt hat, noch */
let until = 0;

/**
 * Schaltet um. Der Browser erlaubt es nur aus einer Geste heraus, und die Menüs lesen den Finger, ehe er sich hebt: later merkt
 * sich einen abgelehnten Wunsch für die nächste Geste (retryFullscreen). turn: das Bild dabei quer festhalten, wo das geht.
 */
export function toggleFullscreen({ later = false, turn = false } = {}): void {
  if (document.fullscreenElement) {
    void document.exitFullscreen().catch(() => undefined);
    return;
  }
  void document.documentElement
    .requestFullscreen?.({ navigationUI: 'hide' })
    .then(() => {
      until = 0;
      if (!turn) return undefined;
      const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
      return o?.lock?.('landscape');
    })
    .catch(() => {
      if (later) until = performance.now() + 1200;
    });
}

/** Aus der nächsten Geste heraus: holt nach, was eben abgelehnt wurde */
export function retryFullscreen(turn: boolean): void {
  if (!until || performance.now() > until) return;
  until = 0;
  if (!document.fullscreenElement) toggleFullscreen({ turn });
}
