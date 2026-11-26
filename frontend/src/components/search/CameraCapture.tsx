import { useEffect, useState } from 'react';
import { Camera, RefreshCw, SwitchCamera } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useCamera } from '@/hooks/useCamera';
import { Button, type ButtonProps } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { ApiError } from '@/api/errors';

export interface CameraCaptureProps {
  onCapture: (file: File) => void;
  disabled?: boolean;
  className?: string;
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  label?: string;
}

/**
 * Capture caméra. Lorsque `getUserMedia` est indisponible, le bouton est
 * désactivé et un message explicatif est affiché (aucune exception levée).
 */
export function CameraCapture({
  onCapture,
  disabled = false,
  className,
  variant = 'outline',
  size = 'md',
  label = 'Prendre une photo',
}: CameraCaptureProps) {
  const [open, setOpen] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const camera = useCamera('environment');

  useEffect(() => {
    if (open) {
      void camera.start();
    } else {
      camera.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleCapture = async () => {
    setIsCapturing(true);
    try {
      const blob = await camera.capture();
      if (blob) {
        const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
        onCapture(file);
        setOpen(false);
      }
    } finally {
      setIsCapturing(false);
    }
  };

  if (!camera.isSupported) {
    return (
      <div className={cn('flex flex-col gap-1', className)}>
        <Button
          variant={variant}
          size={size}
          disabled
          leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}
          title="Capture caméra non disponible sur cet appareil"
        >
          {label}
        </Button>
        <p className="text-xs text-ink-400 dark:text-ink-500">
          La capture caméra n'est pas disponible : cet appareil ou ce navigateur ne l'expose pas.
        </p>
      </div>
    );
  }

  return (
    <>
      <Button
        variant={variant}
        size={size}
        disabled={disabled}
        onClick={() => setOpen(true)}
        leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}
        className={className}
      >
        {label}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Prendre une photo"
        description="Cadrez l'article dans l'image, puis déclenchez la capture."
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={isCapturing}>
              Annuler
            </Button>
            <Button
              onClick={handleCapture}
              isLoading={isCapturing}
              disabled={camera.status !== 'ready'}
              leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}
            >
              Capturer
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-xl bg-ink-900">
            <video
              ref={camera.videoRef}
              playsInline
              muted
              autoPlay
              aria-label="Flux vidéo de la caméra"
              className="aspect-video w-full object-cover"
            />

            {camera.status === 'requesting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink-900/70 text-white">
                <Spinner className="text-white" />
                <span className="text-sm">Activation de la caméra…</span>
              </div>
            )}

            {camera.status === 'error' && (
              <div className="absolute inset-0 flex items-center justify-center bg-ink-900/80 p-4">
                <ErrorState
                  error={new ApiError({ code: 'CAMERA_ERROR', message: camera.error ?? 'Erreur caméra.' })}
                  title="Caméra indisponible"
                  className="w-full"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={camera.switchFacingMode}
              leftIcon={<SwitchCamera className="h-4 w-4" aria-hidden="true" />}
            >
              {camera.facingMode === 'environment' ? 'Caméra avant' : 'Caméra arrière'}
            </Button>
            {camera.status === 'error' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void camera.start()}
                leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
              >
                Réessayer
              </Button>
            )}
          </div>

          <p className="text-xs text-ink-500 dark:text-ink-400">
            Les images capturées ne quittent votre appareil que pour être analysées par le moteur de
            recherche.
          </p>
        </div>
      </Modal>
    </>
  );
}
