import { InlineNotice } from "@/components/ui/InlineNotice";
import { Switch } from "@/components/ui/Switch";
import { PUSH_STATUS_HINT } from "@/config/notifications";
import { usePushDevice } from "@/hooks/usePushDevice";

/** Push alerts for this browser only, with why it's off when it can't be on. */
export function PushDeviceSwitch() {
  const { status, isLoading, toggle, isSaving } = usePushDevice();
  const hint = status && PUSH_STATUS_HINT[status];

  return (
    <div className="space-y-2">
      <Switch
        checked={status === "on"}
        onCheckedChange={toggle}
        loading={isLoading || isSaving}
        disabled={!status || Boolean(hint)}
        label="Push notifications on this device"
        description="Get alerts even when the dashboard is closed. Turn this on separately on each phone or computer."
      />
      {hint && <InlineNotice variant={status === "blocked" ? "warn" : "info"}>{hint}</InlineNotice>}
    </div>
  );
}
