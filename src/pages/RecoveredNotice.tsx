import { useStore } from '@/state/store';
import { Sheet, Button } from '@/components/ui';

/** Shown once if saved data could not be read and an older copy (or defaults) was loaded. */
export function RecoveredNotice() {
  const { recovered, dismissRecovered } = useStore();
  return (
    <Sheet open={recovered} onClose={dismissRecovered} title="Some saved data couldn't be read">
      <p className="text-[0.95rem] text-muted">
        The app restored the most recent copy it could read, so a few of your latest changes may be missing. The unreadable copy has been kept on this device. If you have a backup file,
        you can restore it from Settings.
      </p>
      <Button className="mt-5 w-full" onClick={dismissRecovered}>
        Okay
      </Button>
    </Sheet>
  );
}
