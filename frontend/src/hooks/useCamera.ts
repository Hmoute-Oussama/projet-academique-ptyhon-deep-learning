import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

export type CameraStatus = 'idle' | 'requesting' | 'ready' | 'error' | 'unsupported';
export type FacingMode = 'environment' | 'user';

export interface UseCameraResult {
  status: CameraStatus;
  error: string | null;
  isSupported: boolean;
  facingMode: FacingMode;
  videoRef: RefObject<HTMLVideoElement>;
  start: () => Promise<void>;
  stop: () => void;
  capture: () => Promise<Blob | null>;
  switchFacingMode: () => void;
}

function isUserMediaSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices !== 'undefined' &&
    typeof navigator.mediaDevices.getUserMedia === 'function'
  );
}

/**
 * Capture caméra via `navigator.mediaDevices.getUserMedia`.
 *
 * Repli explicite : si l'API est indisponible ou si l'utilisateur refuse
 * l'accès, on renseigne `status`/`error` sans jamais lever d'exception.
 * La capture dessine l'image courante du flux sur un `<canvas>` puis
 * l'exporte en Blob JPEG.
 */
export function useCamera(initialFacingMode: FacingMode = 'environment'): UseCameraResult {
  const isSupported = isUserMediaSupported();
  const [status, setStatus] = useState<CameraStatus>(isSupported ? 'idle' : 'unsupported');
  const [error, setError] = useState<string | null>(
    isSupported ? null : "La capture caméra n'est pas supportée par ce navigateur.",
  );
  const [facingMode, setFacingMode] = useState<FacingMode>(initialFacingMode);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stop = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStatus((current) => (current === 'error' ? current : 'idle'));
  }, []);

  const start = useCallback(async () => {
    if (!isUserMediaSupported()) {
      setStatus('unsupported');
      setError("La capture caméra n'est pas supportée par ce navigateur.");
      return;
    }
    setStatus('requesting');
    setError(null);

    // Libère un flux précédent avant d'en demander un nouveau.
    streamRef.current?.getTracks().forEach((track) => track.stop());

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setStatus('ready');
    } catch (err) {
      const message =
        err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError')
          ? "L'accès à la caméra a été refusé. Autorisez-la dans les réglages du navigateur."
          : err instanceof DOMException && err.name === 'NotFoundError'
            ? 'Aucune caméra détectée sur cet appareil.'
            : "Impossible d'accéder à la caméra.";
      setError(message);
      setStatus('error');
    }
  }, [facingMode]);

  const capture = useCallback(async (): Promise<Blob | null> => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9);
    });
  }, []);

  const switchFacingMode = useCallback(() => {
    setFacingMode((current) => (current === 'environment' ? 'user' : 'environment'));
  }, []);

  // Redémarre le flux lorsque l'on change de caméra (si actif).
  useEffect(() => {
    if (status === 'ready' || status === 'requesting') {
      void start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode]);

  // Arrêt du flux au démontage.
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  return { status, error, isSupported, facingMode, videoRef, start, stop, capture, switchFacingMode };
}
